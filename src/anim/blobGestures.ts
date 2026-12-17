import { smooth } from './Gooey'
import type { BlobLook } from '../lib/blobLook'

export type JobPose = { name: 'shrug' | 'calendar' | 'chapters'; duration: number }
type Moment = 'stretch' | 'nod' | 'adjust' | JobPose['name']
type Pose = {
  x: number; y: number; gazeX: number; gazeY: number; tilt: number; strain: number
  leftY: number; rightY: number
}

// One allowance across the whole app, including remounts and changes of scene.
// Direct responses to choosing clothes or hovering don't spend this allowance.
let nextMoment = 0
export function nod() {
  document.querySelector('.ws .blob-btn svg, .ws .board-blob svg, .home-shell:not([inert]) .corner-blob svg')
    ?.dispatchEvent(new Event('alar:nod'))
}

export function gestures() {
  let moment: Moment | undefined
  let time = 0
  let working = 0
  let slot: keyof BlobLook | undefined
  let pieces: Element[] = []
  function clear() {
    if (!slot && !moment) return
    for (const el of pieces) el.removeAttribute('transform')
    pieces = []
    moment = slot = undefined
  }
  function cue(name: Moment) {
    const now = performance.now()
    if (now < nextMoment || slot || document.hidden) return
    nextMoment = now + 25000
    moment = name
    time = 0
  }
  // Direct responses to a plan don't consume the occasional idle gesture.
  function job({ name, duration }: JobPose) {
    if (slot) return
    moment = name
    working = duration / 1000
    time = 0
  }
  function fit(svg: SVGSVGElement, key: keyof BlobLook) {
    clear()
    slot = key
    time = 0
    pieces = Array.from(svg.querySelectorAll(`[data-piece="${key}"]`))
    land(key)
  }
  function land(key: keyof BlobLook) {
    const top = key === 'hat' || key === 'hair'
    const eyes = key === 'eyes'
    const drop = 1 - smooth(time / .3)
    const bounce = Math.sin(Math.PI * smooth((time - .3) / .22))
    const y = (top ? -15 : eyes ? 0 : 6) * drop - 1.8 * bounce
    const angle = (eyes ? -32 : -14) * drop + 3 * bounce
    const sx = 1 - .84 * drop + .09 * bounce
    const sy = 1 - .33 * drop + .06 * bounce
    const pivot = top ? -29 : key === 'extra' ? 18 : 0
    for (const el of pieces) {
      el.setAttribute('transform', `translate(0 ${pivot + y}) rotate(${angle}) scale(${sx} ${sy}) translate(0 ${-pivot})`)
    }
  }
  function paint(p: Pose, dt: number) {
    if (!slot && !moment) return { acting: false, push: 0, squint: 0 }
    time += dt
    const pulse = (a: number, b: number, c: number, d: number) =>
      smooth((time - a) / (b - a)) * smooth((d - time) / (d - c))
    let push = 0, squint = 0
    if (slot) {
      if (time < .55) land(slot)
      const check = pulse(0, .21, .38, .8)
      const wiggle = Math.sin((time - .3) * 14) * pulse(.28, .44, .54, .99)
      p.gazeY = (slot === 'hat' || slot === 'hair' ? -.75 : 1) * check
      p.gazeX = .24 * wiggle
      p.tilt += 8 * wiggle
      p.strain += .065 * wiggle - .11 * pulse(.17, .3, .32, .44)
      p.leftY -= 10 * wiggle
      p.rightY += 10 * wiggle
      if (time >= 1) clear()
    } else if (moment === 'shrug') {
      const lift = pulse(.36, .51, .67, .8)
      p.leftY -= 45 * lift
      p.rightY -= 48 * lift
      p.gazeY = -.85 * lift
      squint = .3 * lift
      if (time >= .8) clear()
    } else if (moment === 'calendar' || moment === 'chapters') {
      const focus = pulse(0, .26, working - .55, working - .32)
      if (moment === 'calendar') {
        p.gazeY = focus
        p.leftY += 28 * focus
        p.rightY += 28 * focus
      } else {
        p.gazeX = -focus
        p.leftY -= 14 * focus
      }
      if (time >= working) clear()
    } else if (moment === 'nod') {
      const dip = pulse(.12, .33, .38, .74)
      p.gazeY = dip
      p.y += 6 * dip - 2 * pulse(0, .11, .14, .27)
      p.strain -= .14 * dip
      p.tilt -= 6 * dip
      if (time >= .8) clear()
    } else if (moment === 'stretch') {
      const arch = pulse(.2, 1, 1.42, 2.25)
      p.strain += .17 * arch - .07 * pulse(0, .16, .19, .45)
      p.gazeY = -.8 * arch
      p.tilt -= 7 * arch
      p.leftY -= 41 * arch
      p.rightY -= 46 * pulse(.32, 1.1, 1.48, 2.32)
      squint = .72 * arch
      if (time >= 2.4) clear()
    } else if (moment === 'adjust') {
      push = pulse(.18, .52, .64, 1.07)
      p.tilt += 8 * push
      p.gazeY = .8 * pulse(0, .21, .32, .61)
      p.gazeX = -.23 * push
      p.rightY -= 14 * push
      if (time >= 1.1) clear()
    }
    return { acting: !!(slot || moment), push, squint }
  }
  return { fit, cue, job, paint, clear }
}
