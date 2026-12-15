import { useEffect, useRef } from 'react'
import { liquidArm, smooth, spring, useMotionFrame } from './Gooey'

type Mood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy'
type BlobProps = {
  mood: Mood
  size?: number
  compact?: boolean
  followPointer?: boolean
  /** Normalized direction. Positive points right and down. Overrides the pointer. */
  lookAt?: { x: number; y: number }
}
const { sin, cos, PI, exp } = Math
const sides = [-1, 1]
const radius = 34.3
const restReach = 52.4
const halfBridge = 3.6
const halfLens = 9.75
const lensOffset = Math.asin((halfBridge + halfLens) / radius)
// Project the bridge on a smaller sphere to leave room for the frame at full turn.
const faceRadius = 23
const clamp = (n: number) => Math.max(-1, Math.min(1, n))

// Distances are in tenths of a pixel in the original Procreate drawing.
// Below 44 the dot flows into the body. Above 54 the neck pinches to a
// thread before release. The free drop rounds out as it takes up the neck.
function arm(reach: number) {
  if (reach <= radius) return ''
  if (reach >= 60) {
    const r = 8.6 + .65 * smooth((reach - 60) / 3)
    return `M${reach - r} 0a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`
  }
  const extension = Math.min(1, (reach - radius) / 18.1)
  const pinch = 1 - smooth((reach - 54) / 6)
  const r = 8.6 * extension * (1.85 - .85 * extension)
  return liquidArm(radius, reach, r, .36 * Math.sqrt(extension) * pinch,
    (.56 + .6 * (1 - extension)) * pinch, 5.6 * extension * pinch)
}

function rest() {
  return {
    left: restReach, right: restReach, leftY: 0, rightY: 0, angle: 0,
    x: 0, y: 0, tilt: 0, size: 1, strain: 0, gazeX: 0, gazeY: 0, hop: 0,
  }
}

// A1's slow pull and damped return, applied only to the droplets.
function idleGesture(t: number, tuck: boolean) {
  const start = smooth(t / (tuck ? .72 : .91))
  const back = Math.max(0, t - 1.52)
  const snap = exp(-7 * back) * (cos(11 * back) + 7 / 11 * sin(11 * back))
  return (tuck ? -21 : 15) * start * snap
}

function initialMotion(mood: Mood) {
  return {
    mood, time: 0, pose: rest(), from: rest(), changing: false,
    jump: .12, curious: 0, tilt: -7,
    next: 1.65, side: 1, tuck: false, count: 0,
  }
}

function poseAt(state: ReturnType<typeof initialMotion>, reduced: boolean) {
  const p = rest()
  const t = reduced ? 0 : state.time
  const breath = sin(1.68 * t + .17 * sin(2.1 * t))
  p.size += .021 * breath
  p.y -= .83 * breath
  p.leftY = 1.3 * sin(t * 2.1)
  p.rightY = 1.5 * sin(t * 1.91 + .3)
  switch (state.mood) {
    case 'idle': {
      if (t > state.next + 3) {
        state.next = t + 1.7 + Math.random() * 2.4
        state.tuck = ++state.count % 3 === 2
        state.side = Math.random() < .5 ? 1 : -1
      }
      const elapsed = t - state.next
      const pull = idleGesture(elapsed, state.tuck)
      const follow = state.tuck ? idleGesture(elapsed - .12, true) : 0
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
    case 'thinking':
      p.gazeX = -.47 + .14 * sin(1.95 * t)
      p.gazeY = -.6
      // Release on the wide axis and gather at the poles so the orbit
      // stays inside the same short frame, including in the app's mini pill.
      p.angle = reduced ? -.55 : 1.95 * t + .1 * sin(3.9 * t)
      p.leftY = p.rightY = 0
      p.left = reduced ? 62 : 51 + 15 * cos(3.9 * t - .65)
      p.right = reduced ? 48 : 51 + 15 * cos(3.9 * t + .65)
      p.size = .84 * p.size + .026 * (102 - p.left - p.right) / 30
      break
    case 'talking': {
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
  if (state.changing && !reduced) {
    // Keep the current pose when interrupted, including halfway through an orbit.
    const weight = smooth(t / .36)
    for (const key of Object.keys(p) as (keyof typeof p)[]) {
      p[key] = state.from[key] + (p[key] - state.from[key]) * weight
    }
    if (weight === 1) state.changing = false
  }
  return p
}

function dynamics() {
  return {
    turnX: spring(), turnY: spring(), width: spring(), height: spring(),
    velocity: 0, impact: 0, blinkIn: 0,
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

export function LiquidBlob({
  mood, compact = false, size = compact ? 52 : 120,
  followPointer = false, lookAt,
}: BlobProps) {
  const svg = useRef<SVGSVGElement>(null)
  const body = useRef<SVGGElement>(null)
  const face = useRef<SVGGElement>(null)
  const drops = useRef<SVGGElement>(null)
  const motion = useRef(initialMotion(mood))
  const mass = useRef(dynamics())
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const track = followPointer && !lookAt
  useEffect(() => {
    if (!track) return
    function move(e: PointerEvent) {
      const { left, top, width, height } = svg.current!.getBoundingClientRect()
      const range = Math.max(96, width * .56)
      pointer.current = {
        x: (e.clientX - left - width / 2) / range,
        y: (e.clientY - top - height / 2) / (range * .76),
      }
    }
    function reset() { pointer.current = null }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
    return () => {
      reset()
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
      window.removeEventListener('blur', reset)
    }
  }, [track])

  useMotionFrame((dt, reduced) => {
    const previous = motion.current.pose
    if (motion.current.mood !== mood) {
      const from = { ...previous }
      from.angle = Math.atan2(sin(from.angle), cos(from.angle))
      if (Math.abs(from.angle) > PI / 2) {
        // The two arms are interchangeable. Return along the shorter arc.
        from.angle -= Math.sign(from.angle) * PI
        const left = from.left
        from.left = from.right
        from.right = left
        const leftY = from.leftY
        from.leftY = -from.rightY
        from.rightY = -leftY
      }
      motion.current = { ...initialMotion(mood), from, pose: from, changing: true }
    }
    const state = motion.current
    if (reduced) state.changing = false
    state.time += dt
    const p = state.pose = poseAt(state, reduced)
    const { sx, sy } = deform(mass.current, p, previous, dt, reduced)
    const target = lookAt ?? (track && !reduced ? pointer.current : null)
    // Ease the turn at high pitch to keep the glasses inside the silhouette.
    const snap = reduced || (state.time === 0 && !state.changing)
    const turnX = mass.current.turnX(clamp(target?.x ?? p.gazeX), dt, 15, 9, snap)
    const turnY = mass.current.turnY(clamp(target?.y ?? p.gazeY), dt, 15, 9, snap)
    const pitch = -.12 + .32 * clamp(turnY)
    const yaw = (.66 - 1.2 * pitch ** 2) * clamp(turnX)
    const y = p.y + (1 - sy) * 25 * (1 - p.hop)
    body.current!.setAttribute('transform',
      `translate(${p.x} ${y}) rotate(${p.tilt}) scale(${p.size * sx} ${p.size * sy})`)

    const open = blink(mass.current, dt, reduced)
    const faceX = faceRadius * cos(pitch) * sin(yaw)
    const faceY = 2 + faceRadius * sin(pitch)
    face.current!.setAttribute('transform', `translate(${faceX} ${faceY})`)
    // Flatten the curve without thinning its white stroke or squashing the glasses.
    const end = 1.1 * open, bend = -1.65 * open, peak = -3.25 * open
    const eye = `M-4.85 ${end} C-2.65 ${bend} -1.65 ${peak} 0 ${peak} S2.65 ${bend} 4.85 ${end}`
    sides.forEach((side, i) => {
      // Scale the far lens about its bridge joint, keeping the near lens full width.
      const width = side * yaw > 0 ? cos(yaw + side * lensOffset) / cos(lensOffset) : 1
      const lens = face.current!.children[i]
      const x = side * (halfBridge + halfLens * width)
      lens.setAttribute('transform', `translate(${x} 0) scale(${width} 1)`)
      lens.children[1].setAttribute('d', eye)

      const reach = side < 0 ? p.left : p.right
      const lift = side < 0 ? p.leftY : p.rightY
      const angle = p.angle + Math.atan2(lift, side * reach)
      const path = drops.current!.children[i]
      if (reach !== (side < 0 ? previous.left : previous.right)) path.setAttribute('d', arm(reach))
      path.setAttribute('transform', `rotate(${angle * 180 / PI})`)
    })
  }, `${mood}/${lookAt?.x}/${lookAt?.y}`)

  return (
    <svg ref={svg} role="img" aria-label={`Blob, ${mood}`} width={size} height={compact ? size * 34 / 52 : size * .64}
      viewBox={compact ? '-69 -45 138 90' : '-80 -51.2 160 102.4'} style={{ overflow: 'visible' }}>
      <g ref={body} fill="var(--accent, #1737E0)">
        <circle r={radius} />
        <g ref={drops}><path d={arm(restReach)} /><path d={arm(restReach)} /></g>
        <g ref={face} fill="none" stroke="#000" strokeWidth={compact ? 3.2 : 2.65}>
          {sides.map(side => (
            <g key={side}>
              <rect x={-halfLens} y="-13.8" width={2 * halfLens} height="27.6" rx="6.5" />
              <path stroke="#fff" strokeLinecap="round" strokeWidth={compact ? 4.2 : 3.85} />
            </g>
          ))}
          <path d={`M${-halfBridge} 0H${halfBridge}`} />
        </g>
      </g>
    </svg>
  )
}
