// The same line twice (a game cheer, a re-read answer) is played from memory, not paid for again.
const cache = new Map<string, Promise<Blob | null>>()
const fetchVoice = (text: string, kind: 'board' | 'game') => {
  const key = kind + '|' + text
  if (!cache.has(key)) {
    const got = fetch('/api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, kind }) })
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
export function say(text: string, onLine: (line: string) => void, onEnd: () => void, kind: 'board' | 'game' = 'board'): () => void {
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
    setTimeout(() => { if (!started && !stopped) { speechSynthesis.cancel(); silent() } }, 1500) // some browsers never start speaking
    lines.forEach((l, i) => {
      const u = new SpeechSynthesisUtterance(l)
      u.rate = 1.02
      u.onstart = () => { started = true; onLine(l) }
      if (i === lines.length - 1) u.onend = () => onEnd()
      speechSynthesis.speak(u)
    })
    stop = () => { stopped = true; speechSynthesis.cancel() }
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

type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void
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
