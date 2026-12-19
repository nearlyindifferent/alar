import { liquidArm, smooth } from './Gooey'
import { radius, restReach } from './liquidGeometry'
import { move, still } from './startMotion'
import { scribble, silencePencil } from '../lib/sound'
import { mergeDuration } from './thought'

export type PencilOrigin = {
  layer: HTMLElement
  blob: SVGSVGElement
  paper: boolean
  arrival: number
  x: number
  y: number
}

type Point = { x: number; y: number }
export type Contact = { down: number; up: number }
type Stroke = { at: (p: number) => DOMPoint; animation: Animation; delay: number; lift: number }
const ns = 'http://www.w3.org/2000/svg'
const spring = 'cubic-bezier(0.2, 1.15, 0.3, 1)'
const pull = 240, glide = 145, pop = 105, spell = 180, back = 245, merge = 210
const grip = 16, reach = 74, angle = 32
const radians = (degrees: number) => degrees * Math.PI / 180

// The grip is the pivot for the pop and the spell. During writing the entire
// assembly rotates about the graphite point, including the hand.
function pencilArt() {
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', '1')
  svg.setAttribute('height', '1')
  svg.classList.add('board-pen')
  svg.innerHTML = `<g transform="translate(${grip} 0)">
    <g class="board-pencil">
      <path d="M-16 0L-7 -5H29Q32 -5 32 -2V2Q32 5 29 5H-7Z" fill="#ffd052" stroke="#202137" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-15 0L-7 -4.2V4.2Z" fill="#ffe3b6"/>
      <path d="M-16 0L-12 -2.2V2.2Z" fill="#202137"/>
      <path d="M23 -4.25H29Q31.25 -4.25 31.25 -2V2Q31.25 4.25 29 4.25H23Z" fill="#ff8580"/>
      <path d="M19 -4H23V4H19Z" fill="white" stroke="#202137" stroke-width="1.5"/>
    </g>
    <circle r="8" />
    <g class="board-grip" stroke="#202137" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-7 -1Q-11 7 -3 9Q5 11 8 5Q10 0 7 -5Q5 -9 1 -7Q-3 -10 -6 -6Z"/>
      <path d="M-7 2C-10 -5 -6 -10 -2 -7Q1 -10 4 -7C9 -9 11 -1 7 2Q4 4 3 1Q0 4 -2 1Q-5 4 -7 2Z"/>
      <path d="M-2 -7Q-3 -5 -2 1M4 -7Q3 -5 3 1" fill="none"/>
      <path d="M-7 6C-11 2 -8 -2 -5 -1L0 1C4 3 1 7 -2 6L-4 5"/>
    </g>
    <g class="board-sparks"></g>
  </g>`
  return svg
}

// Use the real character's hands, behind the face and outfit. A slow answer
// may already have sent the hands into orbit when the export arrives.
function stretch(blob: SVGSVGElement, release: number, join: number) {
  const body = blob.firstElementChild!
  const hands = body.querySelector(':scope > circle + g')!
  const [left, right] = hands.children
  const size = blob.clientWidth / blob.viewBox.baseVal.width
  const scale = Math.min(.46, size)
  const tucked = { transform: `scale(${scale / size})` }
  const poses = [
    [restReach, 8.6, 1, 0], [47, 9, 1, 6], [59, 10, .9, 21],
    [69, 11, .55, 29], [reach, 12, .02, angle],
  ].map(([x, r, pinch, degrees]) => {
    const d = liquidArm(radius, x, r, .36 * pinch, .56 * pinch, 5.6 * pinch)
    return { d: `path("${d.replace(/\s+/g, ' ')}")`, transform: `rotate(${degrees}deg)` }
  })
  const end = join + merge
  const hold = (el: Element, pose: Keyframe) => el.animate([pose, pose], end)
  const animations = [
    hold(body.firstElementChild!, { opacity: 0 }),
    hold(hands, { display: 'inline' }),
    hold(left, { ...poses[0], transform: 'scale(-1,1)' }),
    body.animate([{ easing: spring }, { ...tucked, offset: 150 / end }, tucked], end),
    right.animate(poses, { delay: release - pull, duration: pull, fill: 'backwards' }),
    right.animate({ opacity: [0, 0] }, { delay: release, duration: join - release }),
    right.animate(poses.toReversed(), { delay: join, duration: merge }),
  ]
  // LiquidBlob changes from thinking to idle only after write() resolves.
  // Don't let its orbit flash back while the real hands are growing in.
  function settle() {
    const duration = mergeDuration * 1000 + 80
    move(body, [tucked, {}], duration)
    move(body.firstElementChild!, [{ opacity: 0 }, { opacity: 0 }], duration)
    move(hands, [{ display: 'inline' }, { display: 'inline' }], duration)
    for (const hand of [left, right]) {
      const pose = { ...poses[0], transform: hand === left ? 'scale(-1,1)' : 'none' }
      move(hand, [pose, pose], duration)
    }
  }
  return { scale, animations, settle }
}

export function pencilHand(origin: PencilOrigin, writing: number) {
  const { layer, blob, paper } = origin
  const release = Math.max(pull, origin.arrival)
  const start = release + glide + pop
  const end = start + writing
  const join = end + spell + back
  const pen = pencilArt()
  const pencil = pen.querySelector('.board-pencil')!
  const drop = pen.querySelector('circle')!
  const fingers = pen.querySelector('.board-grip')!
  const sparks = pen.querySelector('.board-sparks')!
  const { scale, animations, settle } = stretch(blob, release, join)
  layer.append(pen)
  const clock = pen.animate({ opacity: [1, 1] }, { delay: release, duration: join - release })
  const round = { transform: 'scale(1)' }
  const fly = [{ transform: `scale(${12 * scale / 8})` }, { transform: 'scale(1.25,.73)' }, round]
  animations.push(clock,
    drop.animate(fly, { delay: release, duration: glide }),
    drop.animate(fly.toReversed(), { delay: end + spell, duration: back }),
    pencil.animate([{ transform: 'scale(0)' }, round], { delay: start - pop, duration: pop, easing: spring, fill: 'backwards' }),
    pencil.animate([round, { transform: 'scale(1.1,.85)' }, { transform: 'scale(0)' }], { delay: end, duration: 105, fill: 'forwards' }),
    move(fingers, [{ transform: 'scale(0)' }, round], pop, start - pop, spring),
    move(fingers, [round, { transform: 'scale(1.08)' }, { transform: 'scale(0)' }], pop, end, 'ease-in', 'forwards'),
    drop.animate([round, { transform: 'scale(1.3)' }, round], { delay: end, duration: spell }),
  )
  for (const [turn, distance] of [[0, 32], [68, 24], [142, 28], [213, 24], [290, 27]]) {
    const spark = document.createElementNS(ns, 'path')
    spark.setAttribute('d', 'M-5 0Q3 -5 3 0Q3 5 -5 0')
    if (distance > 25) spark.setAttribute('fill', '#ffd052')
    sparks.append(spark)
    const ray = (x: number, s: number) => ({ transform: `rotate(${turn}deg) translateX(${x}px) scale(${s})` })
    animations.push(spark.animate([ray(6, 0), ray(distance * .68, 1.2), ray(distance, 0)],
      { duration: 170, delay: end + 40, fill: 'both', easing: 'ease-out' }))
  }

  const strokes: Stroke[] = []
  const contacts: Contact[] = []
  let index = 0
  let next = 0, scheduled = 0
  clock.addEventListener('cancel', () => silencePencil(clock))
  function lift(next: DOMPoint, span: number) {
    const prev = strokes.at(-1)?.at(1)
    if (!prev) return 0
    const distance = Math.hypot(next.x - prev.x, next.y - prev.y)
    return Math.min(46, span * .18, Math.max(9, distance * .6))
  }
  function follow(at: Stroke['at'], animation: Animation, delay: number, lift: number, touches: Contact[]) {
    strokes.push({ at, animation, delay, lift })
    for (const { down, up } of touches) contacts.push({ down: delay + lift + down, up: delay + lift + up })
  }

  // Screen-space sibling of the filtered page. Only the point is multiplied by
  // zoom, so the barrel stays sharp, yellow and 48px long even in dark mode.
  function paint(centre: Point, bodyScale: number, x: number, y: number, zoom: number, width: number) {
    const t = Number(clock.currentTime)
    if (t < release || t >= join) return
    while (index + 1 < strokes.length && t >= strokes[index + 1].delay) index++
    while (index && t < strokes[index].delay) index--
    const stroke = strokes[index]
    const elapsed = t - stroke.delay
    const p = stroke.animation.effect!.getComputedTiming().progress ?? (elapsed < 0 ? 0 : 1)
    const point = stroke.at(p)
    // Queue just ahead of the next paint so even a tick shorter than one
    // frame can sound. Late frames never replay contacts that already ended.
    if (!still() && clock.playState === 'running') {
      while (scheduled < contacts.length && contacts[scheduled].down <= t + 80) {
        const { down, up } = contacts[scheduled++]
        if (up > t) scribble(clock, down, up)
      }
    }
    while (next < contacts.length && contacts[next].up <= t) next++
    let lift = 0
    if (elapsed < stroke.lift && index) {
      const u = smooth(elapsed / stroke.lift)
      const prev = strokes[index - 1].at(1)
      point.x += (prev.x - point.x) * (1 - u)
      point.y += (prev.y - point.y) * (1 - u)
      lift = 9 * Math.sin(Math.PI * u)
    } else if (next && next < contacts.length && t < contacts[next].down) {
      const up = contacts[next - 1].up, gap = contacts[next].down - up
      lift = Math.min(3, gap * .11) * Math.sin(Math.PI * (t - up) / gap)
    }
    let tx = x + (point.x - origin.x) * zoom
    let ty = y + (point.y - origin.y) * zoom - lift
    // Turn the wrist up as the tip reaches the right edge on a narrow board.
    const edge = smooth((tx + 68 - width) / 65)
    const lean = (paper ? -44 : -55) + (paper ? 4 : 2) * Math.sin((t - start) / 29) + lift
    const tilt = lean + (-100 - lean) * edge
    if (t < release + glide || t > end + spell) {
      const out = t < start
      const u = smooth(out ? (t - release) / glide : (join - t) / back)
      const arm = reach * scale * bodyScale
      const ax = centre.x + arm * Math.cos(radians(angle)) - grip * Math.cos(radians(tilt))
      const ay = centre.y + arm * Math.sin(radians(angle)) - grip * Math.sin(radians(tilt))
      tx = ax + (tx - ax) * u
      ty = ay + (ty - ay) * u - (out ? 12 : 36) * Math.sin(Math.PI * u)
    }
    pen.style.transform = `translate(${tx}px, ${ty}px) rotate(${tilt}deg)`
  }
  return { start, animations, lift, follow, paint, settle }
}
