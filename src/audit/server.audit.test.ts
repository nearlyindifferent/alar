/// <reference types="node" />
import { spawn, type ChildProcess } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const BRAIN = path.join(ROOT, 'server/brain.mjs')
const PRELOAD = pathToFileURL(path.join(ROOT, 'src/audit/_mock-fetch.mjs')).href

const children: ChildProcess[] = []

afterEach(() => {
  while (children.length) {
    const c = children.pop()
    try { c?.kill('SIGKILL') } catch { /* ignore */ }
  }
})

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = net.createServer()
    s.listen(0, '127.0.0.1', () => {
      const addr = s.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      s.close(() => resolve(port))
    })
    s.on('error', reject)
  })
}

async function startBrain(extraEnv: Record<string, string> = {}) {
  const port = await freePort()
  let stderr = ''
  let stdout = ''
  let exited: number | null = null

  const child = spawn(process.execPath, ['--import', PRELOAD, BRAIN], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      ALAR_OPENROUTER: '0',
      ALAR_ELEVEN: '0',
      ALAR_CODEX: '0',
      ALAR_CODEX_QUIZ: '0',
      ALAR_IMAGE_CLI: '0',
      AUDIT_FETCH_MODE: 'block',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  children.push(child)
  child.stdout?.on('data', (d) => { stdout += String(d) })
  child.stderr?.on('data', (d) => { stderr += String(d) })
  const exitPromise = new Promise<number | null>((res) => child.on('exit', (code) => { exited = code; res(code) }))

  // Wait until listening line appears
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`brain did not start: ${stderr}`)), 5000)
    const onData = (d: Buffer) => {
      if (String(d).includes('Alar brain on')) {
        clearTimeout(timer)
        child.stdout?.off('data', onData)
        resolve()
      }
    }
    child.stdout?.on('data', onData)
    child.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`brain exited early (${code}): ${stderr}`))
    })
  })

  return {
    port,
    getStderr: () => stderr,
    getStdout: () => stdout,
    getExited: () => exited,
    waitExit: (ms = 1500) => Promise.race([exitPromise, new Promise<null>((r) => setTimeout(() => r(null), ms))]),
  }
}

function rawHttp(
  port: number,
  method: string,
  urlPath: string,
  chunks: Buffer[],
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string } | { error: string }> {
  return new Promise((resolve) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: urlPath, headers, timeout: 1500 }, (res) => {
      const bufs: Buffer[] = []
      res.on('data', (c) => bufs.push(Buffer.from(c)))
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(bufs).toString('utf8') }))
    })
    req.on('error', (e) => resolve({ error: e.message }))
    req.on('timeout', () => { req.destroy(); resolve({ error: 'timeout' }) })
    ;(async () => {
      for (const ch of chunks) {
        req.write(ch)
        await new Promise((r) => setTimeout(r, 4))
      }
      req.end()
    })()
  })
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('server/brain.mjs audit reproductions', () => {
  it('BUG-01: POST /api/blob with JSON null or [null] message returns 400 without crashing the server', async () => {
    const srv = await startBrain()
    const res = await rawHttp(srv.port, 'POST', '/api/blob', [Buffer.from('null')], { 'Content-Type': 'application/json' })
    await srv.waitExit(800)

    expect(srv.getExited(), `server crashed on JSON null body; stderr:\n${srv.getStderr()}`).toBeNull()
    expect('status' in res ? res.status : res.error).toBe(400)
  })

  it('BUG-01b: POST /api/blob with messages:[null] returns 400/503 cleanly without crashing the server', async () => {
    const srv = await startBrain()
    const res = await rawHttp(
      srv.port,
      'POST',
      '/api/blob',
      [Buffer.from(JSON.stringify({ system: 'hi', messages: [null] }))],
      { 'Content-Type': 'application/json' },
    )
    await srv.waitExit(800)

    expect(srv.getExited(), `server crashed on messages:[null]; stderr:\n${srv.getStderr()}`).toBeNull()
    expect('status' in res ? res.status : res.error).toBe(503)
  })

  it('BUG-02: POST /api/speak handles upstream audio stream error without ERR_HTTP_HEADERS_SENT crash', async () => {
    const srv = await startBrain({
      ALAR_OPENROUTER: '1',
      OPENROUTER_API_KEY: 'audit-fake-key-never-sent',
      AUDIT_FETCH_MODE: 'speak-stream-abort',
    })
    const res = await rawHttp(
      srv.port,
      'POST',
      '/api/speak',
      [Buffer.from(JSON.stringify({ text: 'Hello student', kind: 'board' }))],
      { 'Content-Type': 'application/json' },
    )
    await srv.waitExit(800)

    expect(srv.getStderr()).not.toContain('ERR_HTTP_HEADERS_SENT')
    expect(srv.getExited(), `server crashed on audio stream error; stderr:\n${srv.getStderr()}`).toBeNull()
    expect('status' in res ? res.status : res.error).toBe(503)
  })

  it('BUG-03: request body reader preserves multi-byte UTF-8 maths symbols split across TCP chunks (100 seeded payloads)', async () => {
    const srv = await startBrain({
      ALAR_OPENROUTER: '1',
      OPENROUTER_API_KEY: 'audit-fake-key-never-sent',
      ALAR_CALLS_PER_HOUR: '1000',
      AUDIT_FETCH_MODE: 'openrouter-echo-body',
    })

    const rand = mulberry32(20261216)
    const symbols = ['×', '÷', '−', '²', '√', 'π', '±', '≤', '≥', '—']
    const total = 100
    let failed = 0
    let minimal: { input: string; echoed: string } | null = null

    for (let i = 0; i < total; i++) {
      const sym = symbols[Math.floor(rand() * symbols.length)]
      const a = Math.floor(rand() * 20) + 1
      const b = Math.floor(rand() * 20) + 1
      const expr = `${a} ${sym} ${b}`
      const payload = Buffer.from(JSON.stringify({ system: 's', messages: [{ role: 'user', content: expr }] }), 'utf8')
      const symBytes = Buffer.from(sym, 'utf8')
      const splitAt = payload.indexOf(symBytes) + 1 // split right inside the multi-byte UTF-8 character
      const res = await rawHttp(srv.port, 'POST', '/api/blob', [payload.subarray(0, splitAt), payload.subarray(splitAt)], {
        'Content-Type': 'application/json',
      })
      const echoed = 'body' in res ? JSON.parse(JSON.parse(res.body).text).echoed : 'ERROR'
      if (echoed !== expr) {
        failed++
        if (!minimal) minimal = { input: expr, echoed }
      }
    }

    expect(failed, `${failed}/${total} split UTF-8 payloads corrupted; minimal failing: ${JSON.stringify(minimal)}`).toBe(0)
  }, 15000)

  it('BUG-04: viaOpenRouter preserves HTTP 429 limit flag on non-JSON gateway pages and handles empty choices/messages', async () => {
    const srv429 = await startBrain({
      ALAR_OPENROUTER: '1',
      OPENROUTER_API_KEY: 'audit-fake-key-never-sent',
      AUDIT_FETCH_MODE: 'openrouter-html-429',
    })
    const res429 = await rawHttp(
      srv429.port,
      'POST',
      '/api/blob',
      [Buffer.from(JSON.stringify({ system: 's', messages: [{ role: 'user', content: 'hi' }] }))],
      { 'Content-Type': 'application/json' },
    )
    expect('body' in res429).toBe(true)
    const body429 = JSON.parse(('body' in res429 ? res429.body : '{}'))
    expect(body429.limit, `expected limit:true on HTTP 429 HTML gateway response, got: ${JSON.stringify(body429)}`).toBe(true)
  })

  it('BUG-05: failed /api/speak (voice off 503) must not burn hourly student quota and lock out /api/blob', async () => {
    const srv = await startBrain({ ALAR_CALLS_PER_HOUR: '3' })
    for (let i = 0; i < 3; i++) {
      const r = await rawHttp(
        srv.port,
        'POST',
        '/api/speak',
        [Buffer.from(JSON.stringify({ text: `line ${i}`, kind: 'board' }))],
        { 'Content-Type': 'application/json' },
      )
      expect('status' in r ? r.status : 0).toBe(503)
    }
    const blobRes = await rawHttp(
      srv.port,
      'POST',
      '/api/blob',
      [Buffer.from(JSON.stringify({ system: 's', messages: [{ role: 'user', content: 'hi' }] }))],
      { 'Content-Type': 'application/json' },
    )
    // Should reach /api/blob (503 no brain configured), NOT 429 rate-limited!
    expect('status' in blobRes ? blobRes.status : blobRes.error).not.toBe(429)
  })

  it('BUG-06a: serveApp does not cache missing /assets/* fallback HTML as 1-year immutable', async () => {
    const srv = await startBrain()
    const missingAsset = await rawHttp(srv.port, 'GET', '/assets/does-not-exist-audit.js', [])
    expect('status' in missingAsset).toBe(true)
    if ('status' in missingAsset) {
      expect(
        missingAsset.headers['cache-control'],
        `missing /assets/*.js got status ${missingAsset.status} with Content-Type=${missingAsset.headers['content-type']} and Cache-Control=${missingAsset.headers['cache-control']}`,
      ).not.toContain('immutable')
    }
  })

  it('BUG-06b: serveApp handles malformed percent-encoded URLs without crashing the server', async () => {
    const srv = await startBrain()
    const badUrl = await rawHttp(srv.port, 'GET', '/%E0%A4%A', [])
    await srv.waitExit(800)
    expect(srv.getExited(), `server crashed on malformed percent URL; stderr:\n${srv.getStderr()}`).toBeNull()
    expect('status' in badUrl ? badUrl.status : badUrl.error).toBe(400)
  })
})
