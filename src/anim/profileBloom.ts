import { centre, reduced } from './motion'

// Each pose has the same Bézier segments, so the browser can interpolate the
// wave without sampling layout (or rebuilding a path) on animation frames.
function wave(x: number, y: number, radius: number, phase: number) {
  const count = 24
  const points = Array.from({ length: count }, (_, i) => {
    const a = i * Math.PI * 2 / count
    const r = radius * (1 + .09 * Math.sin(5 * a + phase) + .055 * Math.cos(8 * a - phase))
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
  const at = (i: number) => points[(i + count) % count]
  const handle = (i: number, sign: number) =>
    at(i).map((v, j) => v + sign * (at(i + 1)[j] - at(i - 1)[j]) / 6)
  const segments = points.map((_, i) => `C${handle(i, 1)} ${handle(i + 1, -1)} ${at(i + 1)}`)
  return `path("M${points[0]}${segments.join('')}Z")`
}

export type Bloom = { reverse: () => void; cancel: () => void }

export function profileBloom(shell: HTMLElement, opening: boolean, settled: () => void): Bloom | null {
  const sheet = shell.querySelector<HTMLElement>('.profile-sheet')
  const button = shell.querySelector<HTMLElement>('.corner-blob')
  const corner = button?.querySelector('svg')
  const portrait = sheet?.querySelector<SVGSVGElement>('.player-card-art svg')
  const stage = portrait?.closest('.player-card-stage')
  const core = portrait?.querySelector(':scope > g > circle')
  if (!sheet || !button || !corner || !portrait || !stage || !(core instanceof SVGCircleElement) || !shell.animate || reduced() || document.hidden) return null

  const bounds = shell.getBoundingClientRect()
  const zoom = bounds.width / shell.offsetWidth
  const w = bounds.width / zoom, h = bounds.height / zoom
  const from = corner.getBoundingClientRect()
  const to = portrait.getBoundingClientRect()
  const crop = stage.getBoundingClientRect()
  const x = (centre(from).x - bounds.left) / zoom, y = (centre(from).y - bounds.top) / zoom
  const tx = (centre(to).x - bounds.left) / zoom, ty = (centre(to).y - bounds.top) / zoom
  const start = from.width / zoom * core.r.baseVal.value / corner.viewBox.baseVal.width
  const size = parseFloat(getComputedStyle(portrait).width)
  const end = size * core.r.baseVal.value / portrait.viewBox.baseVal.width
  const angle = parseFloat(getComputedStyle(portrait).rotate) || 0
  const reach = Math.hypot(w, h)
  const peak = Math.min(w * .39, h * .32)

  const layer = document.createElement('div')
  layer.className = 'profile-bloom'
  layer.setAttribute('aria-hidden', 'true')
  const tide = document.createElement('div')
  // Reference the live pose, so blinks, glasses and breathing stay in sync
  // even as the face travels beyond the bounds of the card.
  const traveller = portrait.cloneNode(false) as SVGSVGElement
  const poseRef = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  poseRef.setAttribute('href', '#' + core.parentElement!.id)
  traveller.append(poseRef)
  traveller.style.width = `${size}px`
  layer.append(tide, traveller)
  shell.append(layer)

  const animations: Animation[] = []
  function run(el: Element, frames: Keyframe[]) {
    const animation = el.animate(frames, { duration: 920, fill: 'both', direction: opening ? 'normal' : 'reverse' })
    animations.push(animation)
    return animation
  }
  const ease = 'cubic-bezier(.25,.72,.28,1)'
  const flow = 'cubic-bezier(.42,0,.23,1)'
  const front = (offset: number, cx: number, cy: number, r: number, phase: number) =>
    ({ offset, clipPath: wave(cx, cy, r, phase) })
  const clock = run(tide, [
    front(0, x, y, 0, 0),
    front(.12, x, y, start * .65, 0),
    front(.2, x - w * .04, y - h * .05, start * 2.5, .6),
    front(.31, w * .78, h * .73, reach * .37, 1.6),
    front(.43, w * .53, h * .5, reach * .66, 2.4),
    front(.51, w * .5, h * .5, reach * .64, 3.2),
    front(.64, (w * .5 + tx) / 2, (h * .5 + ty) / 2, reach * .34, 4.3),
    front(.76, tx, ty, end * 1.22, 5.6),
    front(.83, tx, ty, end * .7, 6.3),
    front(1, tx, ty, 0, 7),
  ])
  run(sheet, [{ opacity: 0, easing: 'steps(1, end)' }, { opacity: 1, offset: .47 }, { opacity: 1 }])
  run(button, [
    { opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0, offset: .2 },
    { opacity: 0, offset: .76, easing: ease }, { opacity: 1 },
  ])
  run(corner, [
    { transform: 'none', easing: ease },
    { transform: 'translateY(6%) scale(1.09,.84)', offset: .105 },
    { transform: 'translate(-12%,-18%) scale(1.9,2.12)', offset: .2 },
    { transform: 'scale(.78)', offset: .76, easing: ease },
    { transform: 'none' },
  ])
  const pose = (cx: number, cy: number, r: number, tilt: number) =>
    `translate(${cx}px,${cy}px) translate(-50%,-50%) rotate(${tilt}deg) scale(${r / end})`
  run(traveller, [
    { offset: 0, transform: pose(x, y, start, 0), opacity: 0 },
    { offset: .12, transform: pose(x, y, start, 0), opacity: 0 },
    { offset: .165, transform: pose(x - w * .019, y - h * .025, start * 1.58, -2), opacity: 1 },
    { offset: .2, transform: pose(x - w * .04, y - h * .05, start * 2.15, -3), opacity: 1, easing: flow },
    { offset: .47, transform: pose(w * .5, h * .5, peak, 3), easing: flow },
    { offset: .85, transform: pose(tx, ty, end, angle), opacity: 1, easing: 'steps(1, end)' },
    { offset: .86, transform: pose(tx, ty, end, angle), opacity: 0 },
    { transform: pose(tx, ty, end, angle), opacity: 0 },
  ])
  const inset = [crop.top - bounds.top, bounds.right - crop.right, bounds.bottom - crop.bottom, crop.left - bounds.left]
  const mask = stage.closest('.tier-special') ? 'inset(0px)' : `inset(${inset.map(v => v / zoom + 'px').join(' ')} round 22px 22px 0 0)`
  run(layer, [
    { clipPath: 'inset(-15% round 0px)', offset: .68, easing: flow },
    { clipPath: mask, offset: .84 },
    { clipPath: mask },
  ])
  run(portrait, [
    { opacity: 0, easing: 'steps(1, end)' },
    { opacity: 1, offset: .86 }, { opacity: 1 },
  ])

  const media = matchMedia('(prefers-reduced-motion: reduce)')
  function cancel() {
    clock.onfinish = clock.oncancel = null
    animations.forEach(a => a.cancel())
    layer.remove()
    document.removeEventListener('visibilitychange', finish)
    window.removeEventListener('resize', finish)
    media.removeEventListener('change', finish)
  }
  function finish() {
    cancel()
    settled()
  }
  document.addEventListener('visibilitychange', finish)
  window.addEventListener('resize', finish)
  media.addEventListener('change', finish)
  clock.onfinish = clock.oncancel = finish
  return {
    cancel,
    reverse() {
      // Reversing a timeline at zero would seek to the opposite end.
      if (clock.currentTime === 0 && clock.playbackRate > 0) finish()
      else animations.forEach(a => a.reverse())
    },
  }
}
