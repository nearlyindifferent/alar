import { soundOn } from '../lib/sound'
import { getState } from '../lib/store'

const ns = 'http://www.w3.org/2000/svg'
let serial = 0
let audio: AudioContext | undefined

// The typeface supplies the ink. Trace a narrow, slanted up/down stroke
// through it, so even half-written letters keep their original outlines.
function handwriting(line: SVGTextElement) {
  const { x, y, width, height } = line.getBBox()
  const step = Math.max(2, height * .14)
  let d = `M${x - step} ${y}`
  for (let i = 0; i * step < width + 3 * step; i++) {
    d += `L${x + i * step} ${i % 2 ? y : y + height}`
  }
  return { d, thickness: step * 2.4, weight: 42 + width }
}

// RoughJS alternates two passes over each edge. Join the edges of the
// first pass into a continuous guide, revealing both passes (or dots) together.
function outline(path: SVGPathElement) {
  const d = path.getAttribute('d') ?? ''
  const parts = d.split('M').slice(1)
  // Dotted outlines only have one pass, including all four corner arcs.
  const doubled = !path.hasAttribute('stroke-dasharray') && parts.length % 2 === 0
  const guide = parts.length ? 'M' + parts.filter((_, i) => !doubled || i % 2 === 0).join(' L') : d
  return { d: guide, thickness: 14, weight: 42 + Math.min(480, path.getTotalLength() * .24) }
}

function trace(el: SVGTextElement | SVGPathElement) {
  const { d, thickness, weight } = el instanceof SVGTextElement ? handwriting(el) : outline(el)
  const mask = document.createElementNS(ns, 'mask')
  mask.id = 'board-stroke-' + ++serial
  mask.setAttribute('maskUnits', 'userSpaceOnUse')
  const { x, y, width, height } = el.getBBox()
  for (const [name, value] of Object.entries({ x: x - 10, y: y - 10, width: width + 20, height: height + 20 })) {
    mask.setAttribute(name, String(value))
  }
  const stroke = document.createElementNS(ns, 'path')
  stroke.setAttribute('d', d)
  stroke.setAttribute('fill', 'none')
  stroke.setAttribute('stroke', 'white')
  stroke.setAttribute('stroke-width', String(thickness))
  stroke.setAttribute('stroke-linecap', 'round')
  stroke.setAttribute('stroke-linejoin', 'round')
  mask.append(stroke)
  el.before(mask)
  el.setAttribute('mask', `url(#${mask.id})`)
  const length = stroke.getTotalLength() + thickness
  stroke.setAttribute('stroke-dasharray', String(length))
  return { weight, draw: (timing: KeyframeAnimationOptions) =>
    stroke.animate({ strokeDashoffset: [length, 0] }, timing) }
}

function strokes(svg: SVGSVGElement) {
  return Array.from(svg.querySelectorAll<SVGTextElement | SVGPathElement>('g text, g path'))
    .filter(el => !el.closest('defs, mask, clipPath') && (el instanceof SVGTextElement ? el.textContent?.trim() : el.getAttribute('d')))
    .map(el => {
      // Solid fills have no outline to follow. Lay them down just before the edge.
      if (el instanceof SVGPathElement && el.getAttribute('stroke') === 'none') {
        return { weight: 55, draw: (timing: KeyframeAnimationOptions) => el.animate({ opacity: [0, 1] }, timing) }
      }
      return trace(el)
    })
}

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

export function writeInk(svg: SVGSVGElement) {
  const ink = strokes(svg)
  if (!ink.length) return { animations: [], stop: undefined }
  const total = ink.reduce((sum, s) => sum + s.weight, 0)
  const pace = Math.min(2950, 830 + total * .56) / total
  let delay = 0
  const times = ink.map(({ weight }) => {
    const duration = weight * pace
    const timing = { delay, duration }
    delay += duration
    return timing
  })
  const animations = ink.map((s, i) => s.draw({ ...times[i], easing: 'cubic-bezier(.25,.16,.75,.87)', fill: 'backwards' }))
  const stop = paper(times)
  return { animations, stop }
}
