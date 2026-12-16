// Alar brain bridge. On the laptop: `npm run brain` (port 8791, Vite proxies /api to it).
// Hosted: `npm run build && npm start` with PORT set; it then also serves the built app from dist/.
// Order: OpenRouter (fast, needs OPENROUTER_API_KEY in .env) -> Codex CLI (slow, local login) -> 503 (client uses rules mode).
// The key never reaches the browser.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
function loadEnv() {
  const env = {}
  for (const f of ['.env', '.env.local']) {
    try {
      for (const line of fs.readFileSync(path.join(ROOT, f), 'utf8').split(/\r?\n/)) {
        const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
        if (m) env[m[1]] = m[2].trim()
      }
    } catch { /* optional */ }
  }
  return { ...env, ...process.env }
}
const ENV = loadEnv()
// ALAR_OPENROUTER=0 while building: no paid calls (Areeb: test live AI once, at the end)
const OR_KEY = ENV.ALAR_OPENROUTER === '0' ? '' : ENV.OPENROUTER_API_KEY || ''
const OR_MODEL = ENV.ALAR_MODEL || 'deepseek/deepseek-v4.1-flash-1214'
// Fallback chain across models (not across accounts): if one is down or rate-limited, try the next.
const TEXT_MODELS = [OR_MODEL, 'google/gemma-4-31b-it:free']
// Light jobs (the parent chat only reads a short list of facts): free models first, paid only if both are busy.
const FREE_MODELS = ['google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free', OR_MODEL]
// Drawings and scanned pages: cheap vision models, free Gemma first.
const VISION_MODELS = (ENV.ALAR_VISION_MODELS || `${OR_MODEL},google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free,google/gemma-3-12b-it`).split(',')
// Blob's voice. ElevenLabs is paid per character, so it only voices the short lines of the Learn game (kind 'game').
// Board answers use OpenRouter's speech models, free one first. Both off: the app uses the browser's own voice.
const TTS_MODELS = [['fish-audio/s3-pro:free', undefined], ['hexgrad/kokoro-82m', 'af_heart']]
const EL_KEY = ENV.ALAR_ELEVEN === '0' ? '' : ENV.ELEVENLABS_API_KEY || ''
const EL_VOICE = ENV.ALAR_VOICE_ID || 'cgSgspJ2msm6clMCkdW9' // Jessica (premade: free-plan API keys cannot use library voices)
const MAX_SPEAK = 1200 // characters per request, keeps each explanation cheap
const MAX_TOKENS = 900 // ponytail: per-answer cap; set an OpenRouter key credit limit too
const HOSTED = !!ENV.PORT // a public host sets PORT; the laptop does not
// Pictures never go through OpenRouter: Nano Banana there was about 91% of all spend (Areeb, 16 Dec).
// They come from the gemini-api CLI on the laptop, signed in with its own Gemini key. Not signed in, or hosted: pictures are off.
const IMAGE_MODEL = ENV.ALAR_IMAGE_MODEL || 'gemini-3.1-flash-lite-image'
const IMAGE_CLI = ENV.ALAR_IMAGE_CLI ? ENV.ALAR_IMAGE_CLI !== '0' : !HOSTED
const GEMINI_CLI = ENV.ALAR_GEMINI_CLI || path.join(ENV.LOCALAPPDATA || '', 'Programs', 'gemini-api', 'gemini-api.exe')
const PICTURES_PER_DAY = +(ENV.ALAR_PICTURES_PER_DAY || 20) // ponytail: in-memory count, resets if the brain restarts
const pictures = { day: '', made: 0 }
// Codex is a local login on the laptop, never on a server.
const USE_CODEX = ENV.ALAR_CODEX ? ENV.ALAR_CODEX !== '0' : !HOSTED
// Quizzes are hard to write well, so they go to the Codex CLI first (Areeb's plan, no per-call cost), then OpenRouter.
const CODEX_QUIZ = ENV.ALAR_CODEX_QUIZ ? ENV.ALAR_CODEX_QUIZ !== '0' : !HOSTED
// The keys pay for every call, so on a public URL each visitor gets a fair share and the whole app a daily ceiling.
// ponytail: in-memory counts, reset on restart; the OpenRouter key's own credit limit is the real backstop.
const PER_IP_HOUR = +(ENV.ALAR_CALLS_PER_HOUR || 150)
const PER_DAY = +(ENV.ALAR_CALLS_PER_DAY || 4000)
const calls = { day: '', total: 0, ips: new Map() }
function overLimit(req) {
  const now = Date.now(), today = new Date().toDateString()
  if (calls.day !== today) Object.assign(calls, { day: today, total: 0, ips: new Map() })
  const ip = (HOSTED && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress
  const recent = (calls.ips.get(ip) || []).filter((t) => now - t < 3_600_000)
  if (recent.length >= PER_IP_HOUR || calls.total >= PER_DAY) return true
  recent.push(now); calls.ips.set(ip, recent); calls.total++
  return false
}

async function viaOpenRouter({ system, messages, json, image }, model) {
  if (image) {
    const last = messages[messages.length - 1]
    messages = [...messages.slice(0, -1), { role: 'user', content: [{ type: 'text', text: last.content }, { type: 'image_url', image_url: { url: image } }] }]
  }
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OR_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Alar' },
    body: JSON.stringify({
      model,
      // Board replies can carry a drawing, and DeepSeek thinks first: leave room for both. A board answer costs about $0.0002.
      max_tokens: json ? 8000 : MAX_TOKENS, // an SVG drawing is long
      reasoning: { effort: 'low' },
      messages: [{ role: 'system', content: system }, ...messages],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(json ? 45_000 : 30_000),
  })
  const j = await r.json()
  if (!r.ok || !j.choices) {
    const msg = j.error?.message || `HTTP ${r.status}`
    throw Object.assign(new Error(msg), { limit: r.status === 402 || r.status === 429 })
  }
  const text = j.choices[0].message.content
  if (j.choices[0].finish_reason === 'length') console.error('cut off', model, JSON.stringify(j.usage))
  if (!text) throw new Error(`empty reply (${j.choices[0].finish_reason})`) // all thinking, no answer: try the next model
  return text
}

function viaCodex({ system, messages, json, image }, effort = 'low', limitMs = 90_000) {
  const prompt = [
    'You are answering inside a study app. Do NOT run commands or read files. Reply with the answer text only.',
    json ? 'Reply with ONLY a valid JSON object, no code fences.' : '',
    '--- SYSTEM ---', system,
    '--- CONVERSATION ---',
    ...messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`),
    'ASSISTANT:',
  ].join('\n')
  const out = path.join(os.tmpdir(), `alar-codex-${process.pid}-${Date.now()}.txt`)
  const img = image && path.join(os.tmpdir(), `alar-img-${process.pid}-${Date.now()}.png`)
  if (img) fs.writeFileSync(img, Buffer.from(image.split(',')[1], 'base64'))
  return new Promise((resolve, reject) => {
    const p = spawn('codex', ['exec', ...(img ? ['-i', img] : []), '--skip-git-repo-check', '--ephemeral', '-s', 'read-only', '-c', `model_reasoning_effort=${effort}`, '-o', out, '-'], {
      cwd: os.tmpdir(), shell: process.platform === 'win32', stdio: ['pipe', 'ignore', 'pipe'],
    })
    let err = ''
    p.on('error', (e) => reject(e)) // codex not installed: fall through, do not crash the server
    p.stderr.on('data', (d) => (err += d))
    const kill = setTimeout(() => p.kill(), limitMs)
    p.on('close', (code) => {
      clearTimeout(kill)
      if (img) fs.rmSync(img, { force: true })
      try {
        const text = fs.readFileSync(out, 'utf8').trim()
        fs.rmSync(out, { force: true })
        if (text) return resolve(text)
      } catch { /* no output */ }
      const limit = /usage limit|rate limit|quota/i.test(err)
      reject(Object.assign(new Error(limit ? 'Codex usage limit reached' : `Codex exited ${code}`), { limit }))
    })
    p.stdin.end(prompt)
  })
}

// The prompt goes in on stdin, never on the command line, so nothing in it can act as a command.
function viaGeminiCli(prompt) {
  const out = path.join(os.tmpdir(), `alar-pic-${process.pid}-${Date.now()}.jpg`)
  return new Promise((resolve, reject) => {
    const p = spawn(GEMINI_CLI, ['image', '--stdin', '-m', IMAGE_MODEL, '--aspect-ratio', '4:3', '--image-size', '1K', '--output-mime-type', 'image/jpeg', '--out', out], { stdio: ['pipe', 'ignore', 'pipe'] })
    let err = ''
    p.on('error', reject)
    p.stderr.on('data', (d) => (err += d))
    const kill = setTimeout(() => p.kill(), 60_000)
    p.on('close', (code) => {
      clearTimeout(kill)
      try {
        const jpg = fs.readFileSync(out)
        fs.rmSync(out, { force: true })
        return resolve(`data:image/jpeg;base64,${jpg.toString('base64')}`)
      } catch { reject(new Error(`gemini-api exited ${code}: ${err}`)) }
    })
    p.stdin.end(prompt)
  })
}

async function think(body) {
  const tried = []
  const models = body.image ? VISION_MODELS : body.free ? FREE_MODELS : TEXT_MODELS
  if (body.quiz && CODEX_QUIZ) {
    try { return { text: await viaCodex(body, 'medium', 180_000), brain: 'codex' } } catch (e) { tried.push(e) }
  }
  const openRouter = async () => {
    for (const model of models) {
      try { return { text: await viaOpenRouter(body, model), brain: 'openrouter', model } } catch (e) { tried.push(e) }
    }
  }
  if (OR_KEY && !body.slow) { const r = await openRouter(); if (r) return r }
  if (USE_CODEX) {
    try { return { text: await viaCodex(body), brain: 'codex' } } catch (e) { tried.push(e) }
  }
  if (OR_KEY && body.slow) { const r = await openRouter(); if (r) return r }
  const err = new Error(tried.map((e) => e.message).join('; ') || 'no brain configured')
  console.error('brain failed:', err.message.slice(0, 300))
  err.limit = tried.some((e) => e.limit)
  throw err
}

const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(obj))
}

// The built app, for hosting. Hashed files under /assets never change, so browsers may keep them.
const DIST = path.join(ROOT, 'dist')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.wasm': 'application/wasm' }
function serveApp(req, res) {
  const url = decodeURIComponent(req.url.split('?')[0])
  let file = path.join(DIST, path.normalize(url).replace(/^([/\\\\]|\.\.)+/, ''))
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
  const type = TYPES[path.extname(file)] || 'application/octet-stream'
  const gzip = /^(text|application\/(json|wasm))|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) })
  const body = fs.createReadStream(file)
  ;(gzip ? body.pipe(zlib.createGzip()) : body).pipe(res)
}

http.createServer(async (req, res) => {
  if (req.method === 'GET' && !req.url.startsWith('/api/') && fs.existsSync(DIST)) return serveApp(req, res)
  if (req.method === 'POST' && overLimit(req)) return send(res, 429, { error: 'Blob is resting: too many questions for now', limit: true })
  if (req.method === 'GET' && req.url === '/api/brain') return send(res, 200, { openrouter: !!OR_KEY, codex: USE_CODEX, model: OR_MODEL, voice: !!(EL_KEY || OR_KEY), gameVoice: !!EL_KEY })
  if (req.method === 'POST' && req.url === '/api/speak') {
    let raw = ''
    for await (const c of req) { raw += c; if (raw.length > 8000) return send(res, 413, { error: 'too large' }) }
    let text, kind
    try { const b = JSON.parse(raw); text = String(b.text || '').slice(0, MAX_SPEAK).trim(); kind = b.kind } catch { return send(res, 400, { error: 'bad json' }) }
    if (!text) return send(res, 400, { error: 'no text' })
    if (kind !== 'game' || !EL_KEY) {
      for (const [model, voice] of OR_KEY ? TTS_MODELS : []) {
        try {
          const r = await fetch('https://openrouter.ai/api/v1/audio/speech', {
            method: 'POST',
            headers: { Authorization: `Bearer ${OR_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Alar' },
            body: JSON.stringify({ model, input: text, response_format: 'mp3', ...(voice ? { voice } : {}) }),
            signal: AbortSignal.timeout(30_000),
          })
          if (!r.ok) { console.error('speech', model, r.status, (await r.text()).slice(0, 200)); continue }
          res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
          return res.end(Buffer.from(await r.arrayBuffer()))
        } catch (e) { console.error('speech', model, e.message) }
      }
      return send(res, 503, { error: 'voice off' })
    }
    text = text.slice(0, 200) // ponytail: game lines only; caps what one ElevenLabs call can cost
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${EL_VOICE}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': EL_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5' }),
        signal: AbortSignal.timeout(30_000),
      })
      if (!r.ok) return send(res, 503, { error: `voice HTTP ${r.status}`, limit: r.status === 401 || r.status === 429 })
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
      return res.end(Buffer.from(await r.arrayBuffer()))
    } catch (e) { return send(res, 503, { error: e.message }) }
  }
  // Pictures for explanations: Blob asks for one when a real image helps. About 4 cents each, so capped per day.
  if (req.method === 'POST' && req.url === '/api/image') {
    if (!IMAGE_CLI || !fs.existsSync(GEMINI_CLI)) return send(res, 503, { error: 'pictures off' })
    const today = new Date().toDateString()
    if (pictures.day !== today) Object.assign(pictures, { day: today, made: 0 })
    if (pictures.made >= PICTURES_PER_DAY) return send(res, 429, { error: 'daily picture limit', limit: true })
    let raw = ''
    for await (const c of req) { raw += c; if (raw.length > 4000) return send(res, 413, { error: 'too large' }) }
    let prompt
    try { prompt = String(JSON.parse(raw).prompt || '').slice(0, 600).trim() } catch { return send(res, 400, { error: 'bad json' }) }
    if (!prompt) return send(res, 400, { error: 'no prompt' })
    pictures.made++ // counted when asked, so failures cannot be retried past the cap
    try {
      const image = await viaGeminiCli(`A clean, flat educational illustration for a 13 to 16 year old student, on a plain white background, like a good textbook figure. Few, short, correctly spelled English labels with thin leader lines. No title, no border, no watermark. Subject: ${prompt}`)
      return send(res, 200, { image, left: PICTURES_PER_DAY - pictures.made })
    } catch (e) { console.error('picture', e.message.slice(0, 200)); return send(res, 503, { error: 'no picture' }) }
  }
  if (req.method !== 'POST' || req.url !== '/api/blob') return send(res, 404, { error: 'not found' })
  let raw = ''
  for await (const c of req) { raw += c; if (raw.length > 4_000_000) return send(res, 413, { error: 'too large' }) }
  let body
  try { body = JSON.parse(raw) } catch { return send(res, 400, { error: 'bad json' }) }
  if (typeof body.system !== 'string' || !Array.isArray(body.messages)) return send(res, 400, { error: 'need system + messages' })
  if (body.system.length > 60_000) return send(res, 413, { error: 'too large' })
  if (body.image != null && !/^data:image\/(png|jpeg|webp);base64,/.test(body.image)) return send(res, 400, { error: 'bad image' })
  body.messages = body.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 20_000) }))
  body.free = body.free === true
  try {
    send(res, 200, await think(body))
  } catch (e) {
    send(res, 503, { error: e.message, limit: !!e.limit })
  }
}).listen(+(ENV.PORT || 8791), HOSTED ? '0.0.0.0' : '127.0.0.1', () => console.log(`Alar brain on :${ENV.PORT || 8791} (openrouter=${!!OR_KEY}, codex=${USE_CODEX}, hosted=${HOSTED})`))
