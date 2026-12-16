// Local-only fetch interceptor used exclusively by server.audit.test.ts child processes.
// Ensures ZERO external network or paid API calls can ever occur during audit tests.
const mode = process.env.AUDIT_FETCH_MODE || 'block'

globalThis.fetch = async (url, init) => {
  const target = String(url)
  // Allow localhost requests if ever made internally, block all external hosts.
  if (target.startsWith('http://127.0.0.1') || target.startsWith('http://localhost')) {
    throw new Error('unexpected internal fetch')
  }

  if (mode === 'speak-stream-abort') {
    return {
      ok: true,
      status: 200,
      async arrayBuffer() {
        throw new Error('simulated upstream audio reset')
      },
      async text() {
        return ''
      },
    }
  }

  if (mode === 'openrouter-html-429') {
    return new Response('<html><body>429 Too Many Requests</body></html>', {
      status: 429,
      headers: { 'Content-Type': 'text/html' },
    })
  }

  if (mode === 'openrouter-empty-choices') {
    return new Response(JSON.stringify({ choices: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (mode === 'openrouter-echo-body') {
    const parsed = JSON.parse(String(init?.body || '{}'))
    const userMsg = parsed.messages?.[1]?.content ?? ''
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ echoed: userMsg }) }, finish_reason: 'stop' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  }

  return new Response(JSON.stringify({ error: { message: 'blocked by audit test' } }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  })
}
