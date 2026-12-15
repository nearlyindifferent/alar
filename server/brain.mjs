// Alar brain bridge. Runs on the laptop: `npm run brain` (port 8791).
// Order: OpenRouter (fast, needs OPENROUTER_API_KEY in .env) -> Codex CLI (slow, local login) -> 503 (client uses rules mode).
// The key never reaches the browser.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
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
const MAX_TOKENS = 900 // ponytail: per-answer cap; set an OpenRouter key credit limit too
const USE_CODEX = ENV.ALAR_CODEX !== '0'

async function viaOpenRouter({ system, messages, json }) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OR_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Alar' },
    body: JSON.stringify({
      model: OR_MODEL,
      max_tokens: MAX_TOKENS,
      messages: [{ role: 'system', content: system }, ...messages],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
  })
  const j = await r.json()
  if (!r.ok || !j.choices) {
    const msg = j.error?.message || `HTTP ${r.status}`
    throw Object.assign(new Error(msg), { limit: r.status === 402 || r.status === 429 })
  }
  return j.choices[0].message.content
}

function viaCodex({ system, messages, json }) {
  const prompt = [
    'You are answering inside a study app. Do NOT run commands or read files. Reply with the answer text only.',
    json ? 'Reply with ONLY a valid JSON object, no code fences.' : '',
    '--- SYSTEM ---', system,
    '--- CONVERSATION ---',
    ...messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`),
    'ASSISTANT:',
  ].join('\n')
  const out = path.join(os.tmpdir(), `alar-codex-${process.pid}-${Date.now()}.txt`)
  return new Promise((resolve, reject) => {
    const p = spawn('codex', ['exec', '--skip-git-repo-check', '--ephemeral', '-s', 'read-only', '-c', 'model_reasoning_effort=low', '-o', out, '-'], {
      cwd: os.tmpdir(), shell: process.platform === 'win32', stdio: ['pipe', 'ignore', 'pipe'],
    })
    let err = ''
    p.stderr.on('data', (d) => (err += d))
    const kill = setTimeout(() => p.kill(), 90_000)
    p.on('close', (code) => {
      clearTimeout(kill)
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

async function think(body) {
  const tried = []
  if (OR_KEY && !body.slow) {
    try { return { text: await viaOpenRouter(body), brain: 'openrouter', model: OR_MODEL } } catch (e) { tried.push(e) }
  }
  if (USE_CODEX) {
    try { return { text: await viaCodex(body), brain: 'codex' } } catch (e) { tried.push(e) }
  }
  if (OR_KEY && body.slow) {
    try { return { text: await viaOpenRouter(body), brain: 'openrouter', model: OR_MODEL } } catch (e) { tried.push(e) }
  }
  const err = new Error(tried.map((e) => e.message).join('; ') || 'no brain configured')
  err.limit = tried.some((e) => e.limit)
  throw err
}

const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(obj))
}

http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/brain') return send(res, 200, { openrouter: !!OR_KEY, codex: USE_CODEX, model: OR_MODEL })
  if (req.method !== 'POST' || req.url !== '/api/blob') return send(res, 404, { error: 'not found' })
  let raw = ''
  for await (const c of req) { raw += c; if (raw.length > 400_000) return send(res, 413, { error: 'too large' }) }
  let body
  try { body = JSON.parse(raw) } catch { return send(res, 400, { error: 'bad json' }) }
  if (typeof body.system !== 'string' || !Array.isArray(body.messages)) return send(res, 400, { error: 'need system + messages' })
  body.messages = body.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
  try {
    send(res, 200, await think(body))
  } catch (e) {
    send(res, 503, { error: e.message, limit: !!e.limit })
  }
}).listen(8791, '127.0.0.1', () => console.log(`Alar brain on :8791 (openrouter=${!!OR_KEY}, codex=${USE_CODEX})`))
