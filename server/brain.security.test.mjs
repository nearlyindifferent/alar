import { Readable } from 'node:stream'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

let handler, upstream
const pitch = 'local-fixture'

beforeEach(async () => {
  vi.resetModules()
  for (const [name, value] of Object.entries({
    VERCEL: '1', ALAR_PARENT_STORE: import.meta.filename + '.unused', ALAR_PITCH_CODE: pitch, ALAR_LIVE_PUBLIC: '0',
    ALAR_OPENROUTER: '1', ALAR_ELEVEN: '1', ALAR_GEMINI: '1', ALAR_NVIDIA: '0',
    OPENROUTER_API_KEY: 'fixture-or', ELEVENLABS_API_KEY: 'fixture-el', GEMINI_API_KEY: 'fixture-gm',
    ALAR_CODEX: '0', ALAR_CODEX_QUIZ: '0', ALAR_IMAGE_CLI: '0',
    ALAR_LIVE_PER_DAY: '1', ALAR_PITCH_SECONDS: '900', ALAR_CALLS_PER_HOUR: '1', ALAR_CALLS_PER_DAY: '8',
  })) vi.stubEnv(name, value)
  upstream = vi.fn(() => { throw new Error('unexpected provider call') })
  vi.stubGlobal('fetch', upstream)
  ;({ handler } = await import('./brain.mjs'))
})

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

async function post(route, body, headers = {}) {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    url: '/api/' + route, method: 'POST', socket: { remoteAddress: '127.0.0.1' },
    headers: { 'content-type': 'application/json', ...headers },
  })
  const res = {
    writeHead(status, fields) { this.status = status; this.headers = fields },
    end(data) { this.data = data },
  }
  await handler(req, res)
  return res
}

test('both hosted voices require an exact pitch string before provider work', async () => {
  for (const route of ['live', 'speak']) {
    for (const code of [undefined, null, {}, [pitch], pitch.toUpperCase()]) {
      expect((await post(route, { code, text: 'Mass' })).status).toBe(403)
    }
  }
  expect(upstream).not.toHaveBeenCalled()
  upstream.mockResolvedValue(new Response('audio fixture'))
  expect((await post('speak', { code: pitch, kind: 'game', text: 'Mass' })).status).toBe(200)
  expect(upstream).toHaveBeenCalledOnce()
})

test('a live grant reserves quota before minting and returns only a constrained credential', async () => {
  let finish
  const deferred = new Promise(resolve => { finish = resolve })
  upstream.mockImplementation(() => deferred)
  const first = post('live', { code: pitch, board: true })
  const second = post('live', { code: pitch })
  await vi.waitFor(() => expect(upstream).toHaveBeenCalledTimes(2))
  expect((await post('live', { code: pitch })).status).toBe(429)
  const mint = JSON.parse(upstream.mock.calls[0][1].body)
  expect(mint.uses).toBe(1)
  expect(Date.parse(mint.newSessionExpireTime) - Date.now()).toBeGreaterThan(0)
  expect(Date.parse(mint.newSessionExpireTime)).toBeLessThanOrEqual(Date.now() + 60_000)
  expect(Date.parse(mint.expireTime)).toBeLessThanOrEqual(Date.now() + 920_000)
  expect(mint.bidiGenerateContentSetup.generationConfig.responseModalities).toEqual(['AUDIO'])
  expect(mint.bidiGenerateContentSetup.model).toMatch(/^models\//)
  expect(mint.bidiGenerateContentSetup.tools[0].functionDeclarations[0].name).toBe('draw_on_board')
  finish({ ok: true, json: async () => ({ name: 'auth_tokens/test' }) })
  for (const response of await Promise.all([first, second])) {
    expect(response.headers['Cache-Control']).toBe('no-store')
    expect(JSON.parse(response.data)).toEqual({ token: 'auth_tokens/test', model: mint.bidiGenerateContentSetup.model.slice(7), seconds: 900, pitch: true })
  }
})

test('enforces JSON media types, hides upstream diagnostics and uses the trusted connection identity', async () => {
  const body = { system: 'Study', messages: [{ role: 'user', content: 'Mass?' }] }
  expect((await post('blob', body, { 'content-type': 'text/plain' })).status).toBe(415)
  expect(upstream).not.toHaveBeenCalled()
  upstream.mockImplementation(() => Response.json({ error: { message: 'private provider diagnostic' } }, { status: 429 }))
  const failed = await post('blob', body)
  expect(failed.status).toBe(503)
  expect(JSON.parse(failed.data)).toEqual({ error: 'study service unavailable', limit: true })
  expect((await post('blob', body, { 'x-forwarded-for': '192.0.2.2' })).status).toBe(429)
})
