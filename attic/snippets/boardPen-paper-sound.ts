// The soft pencil-on-paper sound while Blob writes (A22). Removed: the student preferred silence.
let audio: AudioContext | undefined
function audible() {
  return !document.hidden && getState().settings.voice && soundOn()
}

// Schedule quiet, band-limited noise against the very same intervals as
// the ink. Short envelopes leave gaps for lifting between words and lines.
function paper(times: { delay: number; duration: number }[]) {
  if (!audible() || typeof AudioContext === 'undefined') return
  try {
    audio ??= new AudioContext()
    const ctx = audio
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .34), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1150
    filter.Q.value = .85
    const level = ctx.createGain()
    const gain = level.gain
    gain.value = 0
    source.connect(filter).connect(level).connect(ctx.destination)
    const start = ctx.currentTime
    for (const { delay, duration } of times) {
      const n = Math.ceil(duration / 95)
      const span = duration / n / 1000
      for (let i = 0; i < n; i++) {
        const t = start + delay / 1000 + i * span
        filter.frequency.linearRampToValueAtTime(850 + Math.random() * 650, t + span * .4)
        gain.setValueAtTime(0, t)
        gain.linearRampToValueAtTime(.018 + Math.random() * .014, t + span * .25)
        gain.linearRampToValueAtTime(0, t + span * .92)
      }
    }
    const last = times[times.length - 1]
    source.start(start)
    source.stop(start + (last.delay + last.duration) / 1000)
    let stopped = false
    const stop = () => {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(check)
      source.stop()
      level.disconnect()
    }
    let check = requestAnimationFrame(function listen() {
      if (!audible()) stop()
      else check = requestAnimationFrame(listen)
    })
    return stop
  } catch { /* Audio is optional on unsupported or restricted devices. */ }
}
