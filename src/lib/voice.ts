/** Blob's voice: ElevenLabs through the local brain, or the browser's own voice when that is off or down.
 * onLine gets the sentence being spoken, for captions. Returns a stop function. */
export function say(text: string, onLine: (line: string) => void, onEnd: () => void): () => void {
  const lines = text.split(/(?<=[.!?])\s+/).filter(Boolean)
  let stopped = false
  let stop = () => { stopped = true }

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

  fetch('/api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
    .then(async (r) => {
      if (stopped) return
      if (!r.ok) return browser()
      const audio = new Audio(URL.createObjectURL(await r.blob()))
      // Captions follow the audio: each sentence gets time in proportion to its length.
      const total = text.length
      const starts = lines.reduce<number[]>((acc, _l, i) => [...acc, i ? acc[i - 1] + lines[i - 1].length / total : 0], [])
      let shown = -1
      audio.ontimeupdate = () => {
        const p = audio.currentTime / (audio.duration || 1)
        const i = starts.findLastIndex((st) => p >= st)
        if (i !== shown) { shown = i; onLine(lines[i]) }
      }
      audio.onended = () => onEnd()
      stop = () => { stopped = true; audio.pause() }
      if (!stopped) await audio.play()
    })
    .catch(() => !stopped && browser())
  return () => stop()
}
