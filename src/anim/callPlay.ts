import type { RefObject } from 'react'
import { centre } from './motion'
import { cue } from './onboardingSound'
import { move, still } from './startMotion'

type Point = { x: number; y: number }
type Sample = Point & { t: number }
export type PlayMood = 'happy' | 'laughing' | 'dizzy' | 'tickled'
export const bounce = 'cubic-bezier(0.2, 1.15, 0.3, 1)'
const length = (v: Point) => Math.hypot(v.x, v.y)
const minus = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y })
const shift = ({ x, y }: Point) => `translate(${x}px,${y}px)`
const sample = (e: PointerEvent): Sample => ({ x: e.clientX, y: e.clientY, t: e.timeStamp })

// The transparent seat takes pointer capture. The artwork stays in the title
// strip so the board pen and the return flight both see the real character.
export function callPlay(panel: HTMLElement, blob: HTMLElement, board: HTMLElement,
  drop: RefObject<Point | null>, react: (mood?: PlayMood) => void) {
  const seat = panel.querySelector<HTMLElement>('.call-seat')!
  const low = panel.classList.contains('is-low')
  const bar = board.querySelector<HTMLElement>('.board-ask')!
  const events = new AbortController()
  const opts = { signal: events.signal }
  let origin: Point, at: Point, anchor: Point, base: string, units: number
  let left: number, right: number, top: number, bottom: number, flip: number
  let animation: Animation | undefined, returning: Animation | undefined, frame = 0
  let tap: Sample | undefined, down: Sample | undefined, pointer = -1
  let trail: Sample[] = [], start: Point, turn: Sample, direction: Point
  let turns = 0, quick = 0, distance = 0, angle = 0, stretch = 0

  function bound(p: Point) {
    return { x: Math.max(left, Math.min(right, p.x)), y: Math.max(top, Math.min(bottom, p.y)) }
  }
  function layout() {
    stop()
    panel.style.transform = ''
    const rect = board.getBoundingClientRect()
    const home = seat.getBoundingClientRect()
    const stage = panel.getBoundingClientRect()
    const centreSeat = centre(home)
    origin = minus(centreSeat, rect)
    const status = panel.lastElementChild!.getBoundingClientRect()
    left = Math.max(home.width * .45, low ? 0 : status.width / 2 + 6)
    right = rect.width - left
    flip = rect.width - home.width / 2 - status.width - 4
    top = home.width * .43
    bottom = bar.getBoundingClientRect().top - rect.top - Math.max(home.width * .36, stage.bottom - centreSeat.y + 6)
    anchor = at = drop.current ? bound(drop.current) : origin
    panel.toggleAttribute('data-flip', low && at.x > flip)
    panel.style.transform = shift(minus(at, origin))
  }
  function placed(transform: string, scale: number) {
    base = transform
    units = scale
  }
  function pose(tilt = 0, pull = 0) {
    const d = minus(at, anchor)
    const squeeze = pull ? `rotate(${tilt}deg) scale(${1 + pull},${1 - .6 * pull}) rotate(${-tilt}deg)` : ''
    return { transform: `${shift({ x: d.x * units, y: d.y * units })} ${base} ${squeeze}` }
  }
  function place(point: Point, tilt = 0, pull = 0) {
    drop.current = at = bound(point)
    panel.toggleAttribute('data-flip', low && at.x > flip)
    panel.style.transform = shift(minus(at, origin))
    blob.style.transform = pose(tilt, pull).transform
  }
  function stop() {
    cancelAnimationFrame(frame)
    animation?.cancel()
    returning?.cancel()
  }
  function wobble(tilt: number, pull: number) {
    blob.style.transform = pose().transform
    if (still()) return
    animation = move(blob, [pose(tilt, pull), pose(tilt, -.105), pose(tilt, .055), pose()], 510, 0, bounce)
  }
  function reset() {
    const from = pose()
    const previous = panel.style.transform
    place(origin)
    drop.current = null
    react()
    if (still()) return
    cue('back')
    animation = move(blob, [from, pose()], 510, 0, bounce)
    returning = move(panel, [{ transform: previous }, { transform: panel.style.transform }], 510, 0, bounce)
  }
  function fling(v: Point) {
    const speed = length(v)
    const dx = v.x / speed, dy = v.y / speed
    const run = Math.min(dx ? ((dx > 0 ? right : left) - at.x) / dx : Infinity,
      dy ? ((dy > 0 ? bottom : top) - at.y) / dy : Infinity)
    const from = at
    const edge = bound({ x: from.x + run * dx, y: from.y + run * dy })
    const wall = Math.abs(edge.x - left) < 1 || Math.abs(edge.x - right) < 1 ? 0 : 90
    const back = Math.min(120, 48 + speed * 24, wall ? (bottom - top) * .4 : (right - left) * .4)
    const duration = Math.min(510, Math.max(90, run / Math.max(1.5, speed)))
    const begin = performance.now()
    let hit = false
    function fly(now: number) {
      if (still()) { place(at); return }
      const elapsed = now - begin
      if (elapsed < duration) {
        const u = elapsed / duration
        place({ x: from.x + run * dx * u, y: from.y + run * dy * u }, angle, .14 * (1 - u ** 5))
      } else {
        if (!hit) { cue('drop-2'); hit = true }
        const u = Math.max(0, Math.min(1, (elapsed - duration - 48) / 420))
        const recoil = back * (1 - (1 - u) ** 3)
        place({ x: edge.x - (wall ? 0 : Math.sign(dx) * recoil), y: edge.y - (wall ? Math.sign(dy) * recoil : 0) },
          wall, -.24 * Math.cos(13 * u) * Math.exp(-5 * u))
        if (u === 1) { place(at); return }
      }
      frame = requestAnimationFrame(fly)
    }
    frame = requestAnimationFrame(fly)
  }

  seat.addEventListener('pointerdown', e => {
    if (down || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    stop()
    blob.getAnimations().filter(a => a.id === 'call-flight').forEach(a => a.finish())
    seat.setPointerCapture(pointer = e.pointerId)
    down = turn = sample(e)
    direction = { x: 0, y: 0 }
    start = at
    trail = [down]
    turns = quick = distance = stretch = 0
    seat.dataset.grabbed = ''
  }, opts)

  seat.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== pointer) return
    const p = sample(e)
    const delta = minus(p, down)
    const last = trail.at(-1)!
    trail = trail.filter(s => p.t - s.t < 110)
    trail.push(p)
    distance = Math.max(distance, length(delta))
    if (distance < 6) return
    const step = minus(p, last)
    const speed = length(step) / Math.max(8, p.t - last.t)
    if (length(step)) angle = Math.atan2(step.y, step.x) * 180 / Math.PI
    stretch = still() ? 0 : Math.min(.19, .035 + speed * .09)
    place({ x: start.x + delta.x, y: start.y + delta.y }, angle, stretch)

    // Ignore hand tremor. Count real reversals in either axis, separating
    // short gentle rubs from rapid shakes by the speed of each pass.
    const pass = minus(p, turn)
    if (length(pass) < 13) return
    if (pass.x * direction.x + pass.y * direction.y < 0) {
      turns++
      if (length(pass) / Math.max(8, p.t - turn.t) > .68) quick++
      if (quick === 3) react('dizzy')
      else if (turns === 2 && quick < 2) react('happy')
    }
    direction = pass
    turn = p
  }, opts)

  function release(e: PointerEvent) {
    if (!down || e.pointerId !== pointer) return
    const p = sample(e)
    down = undefined
    delete seat.dataset.grabbed
    if (e.type !== 'pointerup') { wobble(angle, stretch); return }
    if (distance < 6) {
      if (tap && p.t - tap.t < 345 && length(minus(p, tap)) < 32) { tap = undefined; reset(); return }
      tap = p
      react('laughing')
      wobble(90, -.13)
      return
    }
    tap = undefined
    const recent = trail.find(s => p.t - s.t < 110)
    const velocity = recent ? { x: (p.x - recent.x) / Math.max(16, p.t - recent.t), y: (p.y - recent.y) / Math.max(16, p.t - recent.t) } : { x: 0, y: 0 }
    if (quick >= 3) react('dizzy')
    else if (turns >= 2 && distance < 105) react('happy')
    else if (!still() && distance > 38 && length(velocity) > .95) { react('tickled'); fling(velocity); return }
    else if (!still()) cue('drop-1')
    wobble(angle, stretch)
  }
  seat.addEventListener('pointerup', release, opts)
  seat.addEventListener('pointercancel', release, opts)
  seat.addEventListener('lostpointercapture', release, opts)
  return { layout, placed, dispose() { stop(); events.abort() } }
}
