// Talking with Blob out loud (Gemini Live). Our server hands out a one-use token for one short session; the key
// never reaches the browser. Mic audio goes up as 16 kHz PCM, Blob's voice comes back as 24 kHz PCM.
import { getState } from './store'
import { learnerSummary } from './understanding'

export type LiveEvent =
  | { kind: 'state'; state: 'connecting' | 'listening' | 'speaking' | 'ended'; reason?: string }
  | { kind: 'you' | 'blob'; text: string }
  | { kind: 'time'; left: number }

const PITCH = 'alar.pitch'
export const pitchCode = () => sessionStorage.getItem(PITCH) ?? ''
/** "/pitch <code>" in an ask box: long sessions in this tab (the server checks the code). "/pitch off" ends it. */
export function pitchCommand(text: string): string | null {
  const m = text.trim().match(/^\/pitch(?:\s+(.+))?$/i)
  if (!m) return null
  if (!m[1] || /^off$/i.test(m[1])) { sessionStorage.removeItem(PITCH); return 'Pitch mode off.' }
  sessionStorage.setItem(PITCH, m[1].trim())
  return 'Pitch mode on for this tab: longer voice conversations.'
}

/** What Blob should know before talking: the subject, what the student finds shaky, and the start of their notes. */
export function liveContext(subjectId?: string): string {
  const s = getState()
  const sub = s.subjects.find((x) => x.id === subjectId)
  const notes = s.sources.filter((x) => x.subjectId === subjectId)
  const known = learnerSummary(s, subjectId)
  return [
    `The student is ${s.settings.studentName || 'a student'}${sub ? `, studying ${sub.name}` : ''}.`,
    known && `What you know about them:\n${known}`,
    notes.length && `Their notes: ${notes.map((n) => n.title).join(', ')}.\n${notes.map((n) => n.text).join('\n').replace(/\s+/g, ' ').slice(0, 2500)}`,
  ].filter(Boolean).join('\n')
}

const b64 = (bytes: Uint8Array) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s) }
/** Float samples at `rate` to 16 kHz 16-bit PCM (linear resampling; fine for speech). */
export function toPcm16k(f: Float32Array, rate: number): Int16Array {
  const n = Math.floor(f.length * 16000 / rate), out = new Int16Array(n)
  for (let i = 0; i < n; i++) {
    const p = i * rate / 16000, j = Math.floor(p), t = p - j
    const v = (f[j] ?? 0) * (1 - t) + (f[j + 1] ?? f[j] ?? 0) * t
    out[i] = Math.max(-1, Math.min(1, v)) * 0x7fff
  }
  return out
}

const WORKLET = `class M extends AudioWorkletProcessor{constructor(){super();this.b=[];this.n=0}process(i){const c=i[0][0];if(c){this.b.push(new Float32Array(c));this.n+=c.length;if(this.n>=2048){const o=new Float32Array(this.n);let k=0;for(const x of this.b){o.set(x,k);k+=x.length}this.port.postMessage(o,[o.buffer]);this.b=[];this.n=0}}return true}}registerProcessor('alar-mic',M)`

export interface LiveCall {
  stop: () => void
  send: (text: string) => void
  mute: (off: boolean) => void
  level: (mic?: boolean) => number
}

// Read the actual playback clock, not the (often much earlier) arrival of
// a PCM packet. Both outputs use the same speech RMS scale.
function speechLevel(samples: Float32Array) {
  let power = 0
  for (const sample of samples) power += sample * sample
  return Math.min(1, Math.sqrt(power / samples.length) * 6)
}
/** Blob asked to draw on the board; returns what to tell Blob (drawing now, or busy). */
export type DrawHandler = (request: string) => string

/** Start a conversation on the board. Throws with a plain message if Blob cannot talk now. */
export async function startLive(context: string, on: (e: LiveEvent) => void, onDraw?: DrawHandler): Promise<LiveCall> {
  on({ kind: 'state', state: 'connecting' })
  const r = await fetch('/api/live', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ context, code: pitchCode(), board: !!onDraw }) }).catch(() => null)
  const j = await r?.json().catch(() => ({})) as { token?: string; model?: string; seconds?: number; error?: string } | undefined
  if (!r?.ok || !j?.token) throw new Error(j?.error && (r?.status === 429 || r?.status === 403) ? j.error : 'Blob cannot talk right now. Try again in a moment.')
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    .catch(() => { throw new Error('Allow the microphone to talk with Blob.') })

  const ws = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(j.token)}`)
  const inCtx = new AudioContext(), outCtx = new AudioContext({ sampleRate: 24000 })
  const playing = new Set<AudioBufferSourceNode>()
  const meter = outCtx.createAnalyser()
  meter.fftSize = 1024
  const samples = new Float32Array(meter.fftSize)
  let micLevel = 0
  let nextAt = 0, done = false, timer = 0, left = j.seconds ?? 120, muted = false

  const stop = (reason?: string) => {
    if (done) return
    done = true
    clearInterval(timer)
    mic.getTracks().forEach((t) => t.stop())
    playing.forEach((s) => { try { s.stop() } catch { /* already ended */ } })
    void inCtx.close().catch(() => {}); void outCtx.close().catch(() => {})
    if (ws.readyState <= 1) ws.close()
    on({ kind: 'state', state: 'ended', reason })
  }
  const flush = () => { playing.forEach((s) => { try { s.stop() } catch { /* ended */ } }); playing.clear(); nextAt = 0 }
  const play = (data: string) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1)
    const buf = outCtx.createBuffer(1, pcm.length, 24000)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 0x8000
    const src = outCtx.createBufferSource()
    src.buffer = buf
    src.connect(outCtx.destination)
    src.connect(meter)
    nextAt = Math.max(nextAt, outCtx.currentTime + 0.04)
    src.start(nextAt)
    nextAt += buf.duration
    playing.add(src)
    src.onended = () => { playing.delete(src); if (!playing.size && !done) on({ kind: 'state', state: 'listening' }) }
    on({ kind: 'state', state: 'speaking' })
  }

  const startMic = async () => {
    await inCtx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })))
    const node = new AudioWorkletNode(inCtx, 'alar-mic')
    const mute = inCtx.createGain(); mute.gain.value = 0
    inCtx.createMediaStreamSource(mic).connect(node).connect(mute).connect(inCtx.destination)
    node.port.onmessage = (e) => {
      if (done || ws.readyState !== 1) return
      const pcm = toPcm16k(e.data as Float32Array, inCtx.sampleRate)
      micLevel = muted ? 0 : speechLevel(e.data as Float32Array)
      if (muted) pcm.fill(0) // silence keeps the session open while the mic is off
      ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64(new Uint8Array(pcm.buffer)), mimeType: 'audio/pcm;rate=16000' } } }))
    }
    on({ kind: 'state', state: 'listening' })
    on({ kind: 'time', left })
    timer = window.setInterval(() => { left--; on({ kind: 'time', left }); if (left <= 0) stop('time') }, 1000)
  }

  ws.onopen = () => ws.send(JSON.stringify({ setup: { model: `models/${j.model}` } }))
  ws.onmessage = async (e) => {
    const msg = JSON.parse(typeof e.data === 'string' ? e.data : await (e.data as Blob).text())
    if (msg.setupComplete) return void startMic().catch(() => stop('mic'))
    // Reply to the whole batch before closing the socket or leaving this board.
    if (msg.toolCall) {
      const { runTool } = await import('./agent')
      if (done || !Array.isArray(msg.toolCall.functionCalls)) return
      const board = (onDraw as (DrawHandler & { agent?: import('./agent').AgentContext }) | undefined)?.agent
      let ending = false, navigate: (() => void) | undefined
      const endCall = (after?: () => void) => { ending = true; if (after) navigate = after }
      const calls: { id: string; name: string; args?: unknown }[] = msg.toolCall.functionCalls
      const functionResponses = calls.map(fc => ({
        id: fc.id, name: fc.name,
        response: { result: runTool(fc.name, fc.args === undefined ? {} : fc.args, { ...board, onDraw, endCall }) },
      }))
      if (ws.readyState === 1) ws.send(JSON.stringify({ toolResponse: { functionResponses } }))
      if (ending) { stop('goodbye'); navigate?.() }
      return
    }
    const sc = msg.serverContent
    if (sc?.interrupted) flush()
    for (const p of sc?.modelTurn?.parts ?? []) if (p.inlineData?.data) play(p.inlineData.data)
    if (sc?.inputTranscription?.text) on({ kind: 'you', text: sc.inputTranscription.text })
    if (sc?.outputTranscription?.text) on({ kind: 'blob', text: sc.outputTranscription.text })
    if (msg.goAway) stop('time')
  }
  ws.onerror = () => stop('error')
  ws.onclose = () => stop(left <= 1 ? 'time' : 'closed')
  return {
    stop: () => stop(),
    level: (mic = false) => {
      if (done) return 0
      if (mic) return muted ? 0 : micLevel
      meter.getFloatTimeDomainData(samples)
      return speechLevel(samples)
    },
    send: (text) => {
      if (done || ws.readyState !== 1 || !text.trim()) return
      on({ kind: 'you', text: text.trim() })
      ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: text.trim() }] }], turnComplete: true } }))
    },
    mute: (off) => { muted = off },
  }
}
