import { useContext, useEffect, useId, useLayoutEffect, useRef } from 'react'
import { gestures } from './blobGestures'
import { reduced as calm } from './motion'
import { arm, radius, restReach } from './liquidGeometry'
import { MotionPaused, smooth, spring, useMotionFrame } from './Gooey'
import { DEFAULT_LOOK, halfBridge, halfLens, itemFor, sides, type BlobLook } from '../lib/blobLook'
import { useAlar } from '../lib/store'
import { BlobOutfit } from './BlobOutfit'
import { mergeDuration, orbits, paintThought, pinchAt, releaseAt } from './thought'
import { paintTips, tipShapes, type TipStyle } from './tips'
import type { LearnScene } from './learnScene'
import { expressionFor, paintEyes, type Expression } from './callExpressions'

export type Mood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy' | 'reading' | 'focused' | 'sad' | 'tickled'
  | Expression | 'hello' | 'goodbye'
type BlobProps = {
  mood: Mood
  voice?: { speaking: boolean; level: () => number | undefined }
  size?: number
  compact?: boolean
  followPointer?: boolean
  expressive?: boolean
  longQuestion?: boolean
  look?: BlobLook
  tips?: TipStyle
  /** Start a gallery preview this many seconds after the tips detach. */
  initialThought?: number
  learn?: LearnScene
  /** Normalized direction. Positive points right and down. Overrides the pointer. */
  lookAt?: { x: number; y: number }
}
const { sin, cos, PI, exp } = Math
const lensOffset = Math.asin((halfBridge + halfLens) / radius)
// Project the bridge on a smaller sphere to leave room for the frame at full turn.
const faceRadius = 23
const clamp = (n: number) => Math.max(-1, Math.min(1, n))

function rest() {
  return {
    left: restReach, right: restReach, leftY: 0, rightY: 0,
    x: 0, y: 0, tilt: 0, size: 1, strain: 0, gazeX: 0, gazeY: 0, hop: 0,
    reading: 0, sad: 0,
  }
}

// A1's slow pull and damped return, applied only to the droplets.
function idleGesture(t: number, tuck: boolean) {
  const start = smooth(t / (tuck ? .72 : .91))
  const back = Math.max(0, t - 1.52)
  const snap = exp(-7 * back) * (cos(11 * back) + 7 / 11 * sin(11 * back))
  return (tuck ? -21 : 15) * start * snap
}

function initialMotion(mood: Mood, time = 0) {
  return {
    mood, time, pose: rest(), from: rest(), changing: false,
    returningFrom: -1, blend: spring(), newPose: false, changingEyes: false,
    jump: .12, curious: 0, tilt: -7,
    next: 1.65, side: 1, tuck: false, count: 0,
  }
}

function poseAt(state: ReturnType<typeof initialMotion>, reduced: boolean, expressive: boolean, tips: TipStyle,
  dt: number, volume: number | undefined, speaking: boolean) {
  const p = rest()
  const t = state.time
  const breath = sin(1.68 * t + .17 * sin(2.1 * t))
  p.size += .021 * breath
  p.y -= .83 * breath
  p.leftY = 1.3 * sin(t * 2.1)
  p.rightY = 1.5 * sin(t * 1.91 + .3)
  switch (state.mood) {
    case 'hello':
    case 'goodbye': {
      const wave = sin(19 * t)
      p.tilt = -8 + 3 * wave
      p.leftY = 12
      p.rightY = -69 + 31 * wave
      p.right = 55 + 2 * cos(19 * t)
      p.strain = .06 * wave
      p.y -= state.mood === 'hello' ? 7 * Math.abs(sin(5 * t)) : 2
      p.gazeY = -.18
      break
    }
    case 'excited': {
      const up = .5 + .5 * sin(10 * t)
      p.strain = .23 * up - .11
      p.y -= 10 * up
      p.tilt = 6 * sin(5 * t)
      p.leftY = p.rightY = -34 - 36 * up
      p.left = p.right = 54 + 3 * up
      break
    }
    case 'proud': {
      const puff = sin(3.5 * t)
      p.size += .075
      p.tilt = -5
      p.gazeY = -.57
      p.strain = .045 + .04 * puff
      p.left = p.right = 46
      p.leftY = p.rightY = 28 - 5 * puff
      break
    }
    case 'curious':
      p.tilt = 17 + 4 * sin(4 * t)
      p.gazeX = .29 + .12 * sin(3 * t)
      p.gazeY = -.12
      p.x = 5
      p.strain = .055 + .04 * sin(4 * t)
      p.leftY = 17
      p.right = 46
      p.rightY = -46 + 12 * cos(4 * t)
      break
    case 'surprised': {
      const gasp = (.5 + .5 * cos(5 * t)) ** 3
      p.strain = .105 + .11 * gasp
      p.y -= 5 * gasp
      p.left = p.right = 57 + 2 * gasp
      p.leftY = p.rightY = -12 - 10 * gasp
      p.gazeY = -.22
      break
    }
    case 'laughing': {
      const chuckle = sin(16 * t)
      p.strain = -.09 + .09 * chuckle
      p.tilt = 9 * sin(6 * t)
      p.gazeY = -.36
      p.y -= 3 * chuckle
      p.left = p.right = 45
      p.leftY = p.rightY = 15 + 9 * chuckle
      break
    }
    case 'empathetic': {
      const nod = (.5 + .5 * sin(3.6 * t)) ** 3
      p.strain = -.045 - .04 * nod
      p.y += 2 * nod
      p.tilt = -9
      p.gazeY = .09 + .31 * nod
      p.left = 45
      p.leftY = 22
      p.rightY = 10 - 8 * nod
      break
    }
    case 'confused': {
      const shrug = sin(4.4 * t)
      p.tilt = -14 + 7 * shrug
      p.gazeX = -.32 * shrug
      p.strain = -.07 + .04 * shrug
      p.leftY = -42 + 22 * shrug
      p.rightY = -42 - 22 * shrug
      break
    }
    case 'dizzy':
      p.x = 6 * sin(5 * t)
      p.y += 3 * cos(5 * t)
      p.strain = -.05 + .065 * sin(10 * t)
      p.tilt = 17 * sin(5 * t)
      p.gazeX = .22 * cos(5 * t)
      p.leftY = 26 * sin(5 * t - 1)
      p.rightY = -p.leftY
      break
    case 'reading': {
      p.reading = 1
      // Scan a line, then flick back to the start of the next one.
      const line = t % 2.4
      p.gazeX = -.32 + .64 * (smooth(line / 2) - smooth((line - 2) / .4))
      p.gazeY = .79 + .1 * (Math.floor(t / 2.4) % 3)
      p.left = p.right = 43
      p.leftY = p.rightY = 32
      break
    }
    case 'focused':
      p.tilt = 6 + sin(2.4 * t)
      p.x = 4
      p.y += 2
      p.size += .055
      p.gazeX = .54
      p.gazeY = .22
      p.left -= 4
      p.rightY -= 10
      break
    case 'sad':
      p.sad = 1
      p.gazeY = .85
      p.y += 4
      p.strain = -.06
      p.leftY = 10
      p.rightY = 21
      p.right -= 5
      break
    case 'tickled':
      p.tilt = -12 + 3 * sin(7 * t)
      p.leftY -= 12
      p.rightY -= 18
      p.gazeY = -.22
      break
    case 'idle': {
      if (t > state.next + 3) {
        state.next = t + 1.7 + Math.random() * 2.4
        state.tuck = ++state.count % 3 === 2
        state.side = Math.random() < .5 ? 1 : -1
      }
      const elapsed = t - state.next
      const pull = expressive ? 0 : idleGesture(elapsed, state.tuck)
      const follow = !expressive && state.tuck ? idleGesture(elapsed - .12, true) : 0
      p.left += state.side < 0 ? pull : follow
      p.right += state.side > 0 ? pull : follow
      if (!state.tuck) {
        const drift = .55 * pull * sin(2.5 * elapsed + .25)
        if (state.side < 0) p.leftY += drift
        else p.rightY += drift
      }
      if (!state.curious) state.curious = 3 + Math.random() * 4
      if (t > state.curious + 2) {
        state.curious = t + 4 + Math.random() * 7
        state.tilt = (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 4)
      }
      const lean = t - state.curious
      p.tilt = state.tilt * smooth(lean / .46) * smooth((1.95 - lean) / .86)
      p.gazeX = .16 * sin(.94 * t) + .08 * sin(1.63 * t) + .046 * p.tilt
      p.gazeY = .15 * sin(1.17 * t) - .025 * Math.abs(p.tilt)
      p.strain = .013 * breath
      p.x = 1.1 * sin(.88 * t + .45 * sin(1.4 * t))
      p.y += .48 * sin(1.32 * t)
      break
    }
    case 'listening':
      p.tilt = -8 + 1.3 * sin(2.7 * t)
      p.gazeX = .42
      p.gazeY = -.22
      p.x = 3.6
      p.y -= 1.8
      p.size += .043 + .027 * sin(5.5 * t)
      p.left -= 6
      p.right += 1.5 * sin(5.5 * t - .7)
      p.rightY -= 9
      break
    case 'thinking': {
      p.gazeX = -.47 + .14 * sin(1.95 * t)
      p.gazeY = -.6
      const pull = smooth((t - pinchAt) / (releaseAt - pinchAt))
      const burst = pull * (1 - smooth((t - releaseAt) / .64))
      p.leftY = (1 - pull) * (-10 + 4 * sin(4 * t))
      p.rightY = (1 - pull) * (6 - 3 * sin(4 * t))
      p.left = 50 + 10 * pull + (1 - pull) * 4 * sin(5 * t)
      p.right = 50 + 10 * pull - (1 - pull) * 4 * sin(5 * t)
      p.size *= .94 - .13 * pull
      p.x = 3 * burst * sin(49 * t)
      if (tips === 'blackhole') {
        const watch = smooth((t - releaseAt) / .78)
        p.x -= 19 * watch
        p.gazeX += 1.1 * watch
        p.gazeY += .46 * watch
      }
      p.tilt = -6 * (1 - pull) + 5 * burst * sin(36 * t)
      p.strain = burst * (.16 * sin(24 * t) - .04)
      break
    }
    case 'talking': {
      if (speaking && volume !== undefined) break
      const beat = 14 * t + .7 * sin(5.6 * t)
      const voice = .65 + .35 * sin(3.8 * t)
      p.strain = reduced ? .05 : voice * (.066 * sin(beat) + .024 * sin(beat * 1.62))
      p.y -= p.strain * 12
      p.leftY += 3.6 * voice * sin(beat - .92)
      p.rightY += 4 * voice * sin(beat - 1.46)
      break
    }
    case 'happy': {
      if (t > state.jump + 1.1) state.jump = t + .8 + Math.random() * 1.55
      const phase = t - state.jump
      const air = Math.max(0, Math.min(1, (phase - .19) / .54))
      const hop = p.hop = reduced ? .62 : 4 * air * (1 - air)
      p.strain = reduced ? .04 : -.12 * exp(-(((phase - .085) / .082) ** 2))
      p.y -= 13 * hop
      p.tilt = -4 * hop
      p.gazeY = -.32 * hop
      p.leftY -= 4 + 10 * hop
      p.rightY -= 5 + 12 * hop
      break
    }
  }
  if (volume !== undefined) {
    if (speaking) {
      p.strain += .14 * volume - .024
      p.y -= 3 * volume
      p.leftY -= 7 * volume
      p.rightY -= 10 * volume
    } else {
      p.size += .065 * volume
      p.x += 3 * volume
      p.tilt -= 5 * volume
      p.rightY -= 12 * volume
    }
  }
  if (state.changing && !reduced) {
    // Keep the current pose when interrupted, including halfway through an orbit.
    const returning = state.returningFrom >= 0
    const weight = state.newPose && !returning ? state.blend(1, dt, 14, 16) : smooth(t / (returning ? .52 : .36))
    for (const key of Object.keys(p) as (keyof typeof p)[]) {
      p[key] = state.from[key] + (p[key] - state.from[key]) * weight
    }
    if (returning) {
      const regrow = smooth((t - .32) / .28)
      p.left = radius + (p.left - radius) * regrow
      p.right = radius + (p.right - radius) * regrow
      p.size += .075 * Math.sin(PI * smooth((t - .3) / .39))
      if (t >= .69) state.changing = false
    } else if (weight === 1) state.changing = false
  }
  return p
}

function dynamics() {
  return {
    turnX: spring(), turnY: spring(), lean: spring(), width: spring(), height: spring(),
    velocity: 0, impact: 0, blinkIn: 0, volume: spring(), mouth: spring(), eye: expressionFor('idle'),
  }
}

// Sample the unscaled pose so the springs never feed their own velocity back in.
function deform(mass: ReturnType<typeof dynamics>, p: ReturnType<typeof rest>,
  previous: ReturnType<typeof rest>, dt: number, reduced: boolean) {
  if (reduced) mass.velocity = mass.impact = 0
  else if (dt) {
    const velocity = (p.y - previous.y) / dt
    mass.impact *= exp(-16 * dt)
    if (previous.hop > 0 && p.hop === 0) {
      mass.impact = .24 * clamp(Math.max(0, mass.velocity) / 95)
    }
    mass.velocity = velocity
  }
  const strain = p.strain + .078 * Math.abs(clamp(mass.velocity / 95)) - mass.impact
  const sx = 1 + mass.width(-.83 * strain, dt, 14, 19, reduced)
  const sy = 1 + mass.height(strain, dt, 15, 22, reduced)
  return { sx, sy }
}

// One timer per character, independent of mood changes.
function blink(mass: ReturnType<typeof dynamics>, dt: number, reduced: boolean) {
  if (reduced) return 1
  if (!mass.blinkIn) mass.blinkIn = 1.4 + Math.random() * 3
  mass.blinkIn -= dt
  if (mass.blinkIn < -.13) mass.blinkIn = 2.1 + Math.random() * 4.5
  return .04 + .96 * smooth((Math.abs(mass.blinkIn) - .021) / (mass.blinkIn > 0 ? .067 : .1))
}

// Static thumbnails share the live art without running a clock per tile.
export function BlobPreview({ look }: { look: BlobLook }) {
  return (
    <svg aria-hidden="true" viewBox="-68 -67 136 121" fill="#9296a1">
      <circle r={radius} />
      <path d={arm(restReach)} />
      <path d={arm(restReach)} transform="scale(-1 1)" />
      <BlobOutfit look={look} />
    </svg>
  )
}

export function LiquidBlob({
  mood, compact = false, size = compact ? 52 : 120,
  tips: tipsProp, initialThought, voice,
  followPointer = false, lookAt, look, learn, expressive = false, longQuestion = false,
}: BlobProps) {
  const saved = useAlar(s => s.settings.look)
  const chosenTips = useAlar(s => s.settings.thinking)
  const tips: TipStyle = tipsProp ?? chosenTips ?? 'classic' // the student's pick in Customise, unless a preview asks for one
  const bodyId = useId()
  const outfit = look ?? saved ?? DEFAULT_LOOK
  const svg = useRef<SVGSVGElement>(null)
  const body = useRef<SVGGElement>(null)
  const face = useRef<SVGGElement>(null)
  const mouth = useRef<SVGPathElement>(null)
  const head = useRef<SVGGElement>(null)
  const network = useRef<SVGGElement>(null)
  const drops = useRef<SVGGElement>(null)
  const fingertip = useRef<SVGCircleElement>(null)
  const startTime = mood === 'thinking' && initialThought !== undefined ? releaseAt + initialThought : 0
  const motion = useRef(initialMotion(mood, startTime))
  const mass = useRef(dynamics())
  const paused = useContext(MotionPaused)
  const gesture = useRef(gestures())
  const worn = useRef(outfit)
  const idle = useRef(0)
  const pointer = useRef<{ x: number; y: number; near: boolean } | null>(null)
  const track = (followPointer || expressive) && !lookAt && !paused
  useLayoutEffect(() => {
    if (expressive && look && !calm() && !document.hidden) {
      const slot = (Object.keys(look) as (keyof BlobLook)[]).find(k => look[k] !== worn.current[k])
      if (slot) gesture.current.fit(svg.current!, slot)
    }
    worn.current = outfit
  }, [expressive, look, outfit])
  useEffect(() => {
    if (longQuestion && !calm() && outfit.glasses !== 'none') gesture.current.cue('adjust')
  }, [longQuestion, outfit.glasses])
  useEffect(() => {
    const el = svg.current!
    function nod() { if (!calm() && !paused && mood === 'idle') gesture.current.cue('nod') }
    function job(e: Event) {
      if (!calm() && !paused) gesture.current.job((e as CustomEvent).detail)
    }
    el.addEventListener('alar:nod', nod)
    el.addEventListener('alar:job', job)
    return () => {
      el.removeEventListener('alar:nod', nod)
      el.removeEventListener('alar:job', job)
    }
  }, [paused, mood])
  useEffect(() => {
    if (!track) return
    function active() { idle.current = 0 }
    function move(e: PointerEvent) {
      if (document.hidden || calm() || e.pointerType === 'touch') return
      active()
      const { left, top, width, height } = svg.current!.getBoundingClientRect()
      const dx = e.clientX - left - width / 2, dy = e.clientY - top - height / 2
      const range = Math.max(18, width * .37)
      pointer.current = {
        x: dx / range, y: dy / (range * .78),
        near: Math.abs(dx) <= width * .56 && Math.abs(dy) <= height * .6,
      }
    }
    function reset() { pointer.current = null }
    window.addEventListener('keydown', active)
    window.addEventListener('pointerdown', active)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
    return () => {
      reset()
      window.removeEventListener('keydown', active)
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
      window.removeEventListener('blur', reset)
    }
  }, [track])

  useMotionFrame((dt, reduced) => {
    const previous = motion.current.pose
    if (motion.current.mood !== mood) {
      const from = { ...previous }
      const returningFrom = motion.current.mood === 'thinking' ? motion.current.time - releaseAt : -1
      const changingEyes = mass.current.eye !== expressionFor(mood)
      const newPose = !!voice || changingEyes || mood === 'goodbye' || motion.current.mood === 'goodbye'
      motion.current = { ...initialMotion(mood), from, pose: from, changing: true, returningFrom, changingEyes, newPose }
    }
    const state = motion.current
    if (reduced) {
      state.changing = false
      state.returningFrom = -1
      state.time = startTime
    } else state.time += dt
    const level = reduced ? undefined : voice?.level()
    const volume = level === undefined ? undefined : mass.current.volume(level, dt, 29, 20)
    const p = state.pose = poseAt(state, reduced, expressive, tips, dt, volume, !!voice?.speaking)
    if (reduced || paused || mood !== 'idle') gesture.current.clear()
    if (expressive && track && !reduced && mood === 'idle') {
      idle.current += dt
      if (idle.current > 38) {
        gesture.current.cue('stretch')
        idle.current = 0
      }
    }
    const { acting, push, squint } = gesture.current.paint(p, dt)
    // Off the silhouette, glance only on the occasional curious beat.
    const cursor = track && !reduced && !acting && (!expressive || mood === 'idle') ? pointer.current : null
    const glance = state.time - state.curious
    const target = lookAt ?? (cursor && (!expressive || cursor.near || (glance > 0 && glance < 1.45)) ? cursor : null)
    // Ease the turn at high pitch to keep the glasses inside the silhouette.
    const snap = reduced || (state.time === 0 && !state.changing)
    const turnX = mass.current.turnX(clamp(target?.x ?? p.gazeX), dt, 15, 9, snap)
    const turnY = mass.current.turnY(clamp(target?.y ?? p.gazeY), dt, 15, 9, snap)
    const lean = mass.current.lean(expressive && cursor?.near ? 1 : 0, dt, 12, 8, snap)
    p.tilt = reduced ? 0 : p.tilt * (1 - lean) + lean * turnX * 12
    p.x += lean * turnX * 3.8
    p.y += lean * turnY * 2
    const { sx, sy } = deform(mass.current, p, previous, dt, reduced)
    const pitch = -.12 + .32 * clamp(turnY)
    const yaw = (.66 - 1.2 * pitch ** 2) * clamp(turnX)
    const press = learn?.press(dt, reduced) ?? 0
    const y = p.y + (1 - sy) * 25 * (1 - p.hop) + 5 * press
    const width = p.size * sx * (1 + .09 * press)
    const height = p.size * sy * (1 - .18 * press)
    body.current!.setAttribute('transform',
      `translate(${p.x} ${y}) rotate(${p.tilt}) scale(${width} ${height})`)

    const orbiting = mood === 'thinking' && state.time >= releaseAt
    const returning = state.returningFrom >= 0 && state.time < mergeDuration
    if (orbiting || returning) {
      network.current!.removeAttribute('display')
      const elapsed = orbiting ? state.time - releaseAt : state.returningFrom
      const back = returning ? state.time : 0
      if (tips === 'classic') paintThought(network.current!, elapsed, back)
      else paintTips(network.current!, tips, elapsed, back)
    } else if (!network.current!.hasAttribute('display')) network.current!.setAttribute('display', 'none')
    if (orbiting && !drops.current!.hasAttribute('display')) drops.current!.setAttribute('display', 'none')
    else if (!orbiting) drops.current!.removeAttribute('display')

    // Swap drawings at the bottom of a quick blink, then spring the lids open.
    const switching = state.changingEyes && !reduced
    if (!switching || state.time >= .08) mass.current.eye = expressionFor(mood)
    const lids = switching ? smooth(Math.abs(state.time - .08) / (state.time < .08 ? .08 : .14)) : 1
    const open = blink(mass.current, dt, reduced) * (1 - squint) * lids
    const faceX = faceRadius * cos(pitch) * sin(yaw)
    const faceY = 2 + faceRadius * sin(pitch)
    face.current!.setAttribute('transform', `translate(${faceX} ${faceY - 6 * push}) rotate(${-5 * push})`)
    const laugh = mood === 'laughing' ? 3.6 + sin(16 * state.time) : 0
    const gap = voice?.speaking ? reduced ? 2 : volume === undefined ? 2.3 + 1.8 * sin(14 * state.time) : .45 + 4.8 * volume : 0
    const opening = mass.current.mouth(Math.max(laugh, gap, mood === 'surprised' ? 2.9 : 0), dt, 32, 24, reduced)
    const lips = mouth.current!
    if (opening > .05) {
      const w = Math.min(1, opening * 3) * (mood === 'surprised' ? 3 : 5.6)
      lips.setAttribute('transform', `translate(${faceX * .78} ${Math.min(22, faceY + 19)})`)
      lips.setAttribute('d', `M${-w} 0 Q0 ${-opening} ${w} 0 Q0 ${2 * opening} ${-w} 0Z`)
    } else if (lips.hasAttribute('d')) lips.removeAttribute('d')
    if (fingertip.current && (push || fingertip.current.hasAttribute('transform'))) {
      // The near hand passes in front of the rim as it nudges the glasses up.
      if (push) fingertip.current.setAttribute('transform', `translate(${32 - 12 * push} ${15 - 8 * push}) scale(${push})`)
      else fingertip.current.removeAttribute('transform')
    }
    head.current!.setAttribute('transform', `translate(${faceX * .32} ${faceY * .28}) scale(${cos(yaw * .56)} 1)`)
    learn?.paint(dt, reduced, { ...p, y, turnX, sx: width, sy: height }, drops.current!, restReach)
    if (learn && outfit.extra === 'book') {
      head.current!.firstElementChild!.setAttribute('opacity', String(1 - smooth(p.reading * 2)))
    }
    sides.forEach((side, i) => {
      // Scale the far lens about its bridge joint, keeping the near lens full width.
      const width = side * yaw > 0 ? cos(yaw + side * lensOffset) / cos(lensOffset) : 1
      const lens = face.current!.children[i]
      const x = side * (halfBridge + halfLens * width)
      lens.setAttribute('transform', `translate(${x} 0) scale(${width} 1)`)
      const sad = learn ? p.sad : Number(mood === 'sad')
      const droop = sad ? `rotate(${side * 24 * sad}) scale(1 ${1 - sad * (outfit.eyes === 'default' ? 1.65 : .2)})` : ''
      lens.children[1].setAttribute('transform', `scale(1 ${open})${droop}`)
      paintEyes(lens, mass.current.eye, side, state.time)

      if (orbiting || learn) return
      const reach = side < 0 ? p.left : p.right
      const lift = side < 0 ? p.leftY : p.rightY
      const angle = Math.atan2(lift, side * reach)
      const path = drops.current!.children[i]
      if (reach !== (side < 0 ? previous.left : previous.right)) path.setAttribute('d', arm(reach))
      const depth = expressive ? side * yaw : 0
      const foreshorten = 1 - Math.max(0, depth) * .38 - (side > 0 ? .5 * push : 0)
      path.setAttribute('transform', `rotate(${angle * 180 / PI}) scale(${foreshorten} ${1 - depth * .23})`)
    })
  }, `${mood}/${lookAt?.x}/${lookAt?.y}/${learn?.raining}/${tips}`)

  const character = (
    <g ref={body} id={bodyId} fill="var(--accent, #1737E0)">
      <g key={tips} ref={network} display="none">
        {tips === 'classic' ? <>
          <path fill="none" stroke="var(--accent, #1737E0)" strokeWidth={compact ? 2.8 : 1.6} />
          <g>{orbits.map((_, i) => <circle key={i} r="1" />)}</g>
        </> : tipShapes(tips, compact)}
      </g>
      <circle r={radius} />
      <g ref={drops}><path d={arm(restReach)} /><path d={arm(restReach)} /></g>
      <BlobOutfit look={outfit} compact={compact} headRef={head} faceRef={face} />
      <path ref={mouth} fill="#10101b" />
      {expressive && <circle ref={fingertip} r="6" className="blob-tip" />}
      {learn?.foreground}
      {!learn && mood === 'reading' && outfit.extra !== 'book' && (
        <g transform="translate(-36 -7) scale(1.5)" stroke="#10101b" strokeWidth="1.8" strokeLinejoin="round">
          {itemFor('extra', 'book').art}
        </g>
      )}
    </g>
  )
  return (
    <svg ref={svg} role="img" aria-label={`Blob, ${mood}`} width={size} height={compact ? size * 34 / 52 : size * .64}
      viewBox={compact ? '-69 -45 138 90' : '-80 -51.2 160 102.4'} style={{ overflow: 'visible' }}>
      {learn ? <g ref={learn.stage}>{learn.sky}{character}</g> : character}
    </svg>
  )
}
