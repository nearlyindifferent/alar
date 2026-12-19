import { pitchCode } from './live'

// The same line twice (a game cheer, a re-read answer) is played from memory, not paid for again.
const cache = new Map<string, Promise<Blob | null>>()
const fetchVoice = (text: string, kind: 'board' | 'game') => {
  const key = kind + '|' + text
  if (!cache.has(key)) {
    const got = fetch('/api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, kind, code: pitchCode() }) })
      .then((r) => (r.ok ? r.blob() : null)).catch(() => null)
    got.then((b) => { if (!b) cache.delete(key) }) // failures are retried next time
    cache.set(key, got)
  }
  return cache.get(key)!
}

/** Blob's voice through the local brain: OpenRouter voices for board answers, ElevenLabs for the short game lines
 * (kind 'game'), or the browser's own voice when those are off or down.
 * onLine gets the sentence being spoken, for captions. Returns a stop function. */
let speaking: (() => void) | null = null // one voice at a time: a new answer stops the last one
export function say(text: string, onLine: (line: string) => void, onEnd: () => void, kind: 'board' | 'game' | 'local' = 'board'): () => void {
  speaking?.()
  const lines = text.split(/(?<=[.!?])\s+/).filter(Boolean)
  let stopped = false
  let stop = () => { stopped = true }
  speaking = () => stop()

  // No voice at all: captions only, at reading pace.
  const silent = () => { lines.forEach((l, i) => setTimeout(() => !stopped && onLine(l), i * 3500)); setTimeout(() => !stopped && onEnd(), lines.length * 3500) }
  const browser = () => {
    if (!('speechSynthesis' in window)) return silent()
    speechSynthesis.cancel()
    let started = false
    stop = () => { stopped = true; speechSynthesis.cancel() }
    // Chrome drops a speak() made right after cancel(), and its online voices can take seconds to start:
    // wait a beat, prefer a voice on this device, and only give up on sound after 5 seconds of silence.
    setTimeout(() => {
      if (stopped) return
      const voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang))
      const voice = voices.find(v => v.localService && /GB/i.test(v.lang)) ?? voices.find(v => v.localService) ?? voices[0]
      setTimeout(() => { if (!started && !stopped) { speechSynthesis.cancel(); silent() } }, 5000)
      lines.forEach((l, i) => {
        const u = new SpeechSynthesisUtterance(l)
        if (voice) u.voice = voice
        u.rate = 1.02
        u.onstart = () => { started = true; onLine(l) }
        if (i === lines.length - 1) u.onend = () => onEnd()
        speechSynthesis.speak(u)
      })
    }, 120)
  }

  if (kind === 'local') {
    browser()
    return () => stop()
  }
  fetchVoice(text, kind)
    .then(async (b) => {
      if (stopped) return
      if (!b) return browser()
      const url = URL.createObjectURL(b)
      const audio = new Audio(url)
      // Captions follow the audio: each sentence gets time in proportion to its length.
      const total = text.length
      const starts = lines.reduce<number[]>((acc, _l, i) => [...acc, i ? acc[i - 1] + lines[i - 1].length / total : 0], [])
      let shown = -1
      audio.ontimeupdate = () => {
        const p = audio.currentTime / (audio.duration || 1)
        const i = starts.findLastIndex((st) => p >= st)
        if (i !== shown) { shown = i; onLine(lines[i]) }
      }
      audio.onended = () => { URL.revokeObjectURL(url); onEnd() }
      stop = () => { stopped = true; audio.pause(); URL.revokeObjectURL(url) }
      if (!stopped) await audio.play()
    })
    .catch(() => !stopped && browser())
  return () => stop()
}

type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }
const Speech = (globalThis as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition })
const Rec = typeof window === 'undefined' ? undefined : Speech.SpeechRecognition ?? Speech.webkitSpeechRecognition

/** True when this browser can turn speech into text (Chrome, Edge, Safari). */
export const canListen = !!Rec

/** Talk to Blob: the browser turns speech into text. onText gets the words so far; onDone gets the final words
 * (empty if nothing was heard or the mic was refused). Returns a stop function. */
export function listen(onText: (t: string) => void, onDone: (t: string, error?: string) => void): () => void {
  if (!Rec) { onDone('', 'not-supported'); return () => {} }
  const r = new Rec()
  r.lang = navigator.language || 'en-GB'
  r.interimResults = true
  r.continuous = false
  let heard = ''
  let error: string | undefined
  r.onresult = (e) => { heard = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim(); onText(heard) }
  r.onerror = (e) => { error = e.error }
  r.onend = () => onDone(heard, error)
  r.start()
  return () => r.stop()
}

export interface Dictation { finish: () => void; cancel: () => void }
/**
 * Dictation, like a chat app's mic: it keeps listening through pauses until the student stops it, so a breath never
 * sends half a sentence. onText gets all the words so far; onLevel the mic loudness (0 to 1) for the waveform;
 * onEnd runs once when it stops (with the error if the mic was refused).
 */
export function dictate(onText: (t: string) => void, onLevel: (v: number) => void, onEnd: (error?: string) => void): Dictation {
  if (!Rec) { onEnd('not-supported'); return { finish() {}, cancel() {} } }
  const r = new Rec()
  r.lang = navigator.language || 'en-GB'
  r.interimResults = true
  r.continuous = true
  let kept = '', stopped = false, ended = false, frame = 0
  let audio: { ctx: AudioContext; stream: MediaStream } | null = null
  const end = (error?: string) => {
    if (ended) return
    ended = true; stopped = true
    cancelAnimationFrame(frame)
    audio?.stream.getTracks().forEach((x) => x.stop()); void audio?.ctx.close().catch(() => {})
    onEnd(error)
  }
  // Each restart of the browser's listener is a new results list: kept holds the words from the runs before.
  let lastFinal = ''
  const join = (...p: string[]) => p.join(' ').replace(/\s+/g, ' ').trim()
  r.onresult = (e) => {
    const all = Array.from(e.results)
    lastFinal = join(...all.filter((x) => x.isFinal).map((x) => x[0].transcript))
    onText(join(kept, ...all.map((x) => x[0].transcript)))
  }
  r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { stopped = true; end(e.error) } }
  r.onend = () => {
    if (stopped) return end()
    kept = join(kept, lastFinal); lastFinal = ''
    try { r.start() } catch { end() } // the browser stops after a silence: carry on listening
  }
  r.start()
  navigator.mediaDevices?.getUserMedia({ audio: true }).then((stream) => {
    if (stopped) { stream.getTracks().forEach((x) => x.stop()); return }
    const ctx = new AudioContext(), an = ctx.createAnalyser()
    an.fftSize = 512
    ctx.createMediaStreamSource(stream).connect(an)
    audio = { ctx, stream }
    const buf = new Uint8Array(an.fftSize)
    const tick = () => {
      an.getByteTimeDomainData(buf)
      let sum = 0
      for (const v of buf) sum += ((v - 128) / 128) ** 2
      onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4))
      frame = requestAnimationFrame(tick)
    }
    tick()
  }).catch(() => {})
  return {
    finish: () => { if (!stopped) { stopped = true; r.stop() } },
    cancel: () => { if (!stopped) { stopped = true; r.abort() } },
  }
}
