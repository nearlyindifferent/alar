import { useRef } from 'react'
import { liquidArm, smooth, useMotionFrame } from './Gooey'

type Mood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy'
type BlobProps = { mood: Mood; size?: number; color?: string }
const { sin, cos, PI, exp } = Math
const sides = [-1, 1]

// Distances are in tenths of a pixel in the original Procreate drawing.
// Below 44 the dot flows into the body. Above 54 the neck pinches to a
// thread before release. The free drop rounds out as it takes up the neck.
function arm(reach: number) {
  if (reach <= 34.3) return ''
  if (reach >= 60) {
    const r = 8.6 + .65 * smooth((reach - 60) / 3)
    return `M${reach - r} 0a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`
  }
  const extension = Math.min(1, (reach - 34.3) / 18.1)
  const pinch = 1 - smooth((reach - 54) / 6)
  const r = 8.6 * extension * (1.85 - .85 * extension)
  return liquidArm(34.3, reach, r, .36 * Math.sqrt(extension) * pinch,
    (.56 + .6 * (1 - extension)) * pinch, 5.6 * extension * pinch)
}

function rest() {
  return {
    left: 52.4, right: 52.4, leftY: 0, rightY: 0, angle: 0,
    x: 0, y: 0, tilt: 0, size: 1, stretch: 1, gaze: 0, dots: 0,
  }
}

function idleGesture(t: number, tuck: boolean) {
  if (t < 0) return 0
  const start = smooth(t / (tuck ? .72 : .91))
  const back = Math.max(0, t - 1.52)
  // A soft pull out, then a quicker, lightly underdamped return.
  const snap = exp(-7 * back) * (cos(11 * back) + 7 / 11 * sin(11 * back))
  return (tuck ? -21 : 15) * start * snap
}

function initialMotion(mood: Mood) {
  return {
    mood, time: 0, pose: rest(), from: rest(), changing: false,
    next: 1.65, side: 1, tuck: false, count: 0, blink: 3.1,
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
      if (state.tuck) p.size -= .003 * pull
      else {
        p.gaze = state.side * pull * .12
        p.x = -p.gaze * .7
        const drift = .55 * pull * sin(2.5 * elapsed + .25)
        if (state.side < 0) p.leftY += drift
        else p.rightY += drift
      }
      break
    }
    case 'listening':
      p.tilt = -8 + 1.3 * sin(2.7 * t)
      p.gaze = 3.3
      p.x = 3.6
      p.y -= 1.8
      p.size += .043 + .027 * sin(5.5 * t)
      p.left -= 6
      p.right += 1.5 * sin(5.5 * t - .7)
      p.rightY -= 9
      break
    case 'thinking':
      p.dots = 1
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
      p.stretch += reduced ? .06 : voice * (.09 * sin(beat) + .036 * sin(beat * 1.62))
      p.y -= (p.stretch - 1) * 21
      p.leftY += 3.6 * voice * sin(beat - .92)
      p.rightY += 4 * voice * sin(beat - 1.46)
      break
    }
    case 'happy': {
      const phase = t % 2.65
      const air = Math.max(0, Math.min(1, (phase - .19) / .54))
      const hop = reduced ? .62 : 4 * air * (1 - air)
      const squash = (at: number) => exp(-(((phase - at) / .085) ** 2))
      p.stretch += .065 * hop - .105 * (squash(.13) + squash(.77))
      p.y += -13 * hop + 30 * (1 - p.stretch)
      p.tilt = -4 * hop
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

export function LiquidBlob({ mood, size = 120, color = 'var(--accent, oklch(0.48 0.27 266))' }: BlobProps) {
  const body = useRef<SVGGElement>(null)
  const face = useRef<SVGGElement>(null)
  const eyes = useRef<SVGGElement>(null)
  const dots = useRef<SVGGElement>(null)
  const motion = useRef(initialMotion(mood))
  useMotionFrame((dt, reduced) => {
    if (motion.current.mood !== mood) {
      const from = { ...motion.current.pose }
      from.angle = Math.atan2(sin(from.angle), cos(from.angle))
      if (Math.abs(from.angle) > PI / 2) {
        // The two arms are interchangeable. Return along the shorter arc.
        from.angle -= Math.sign(from.angle) * PI
        const left = from.left
        from.left = from.right
        from.right = left
      }
      motion.current = { ...initialMotion(mood), from, changing: true }
    }
    const state = motion.current
    state.time += dt
    const t = state.time
    const p = state.pose = poseAt(state, reduced)
    body.current!.setAttribute('transform',
      `translate(${p.x} ${p.y}) rotate(${p.tilt}) scale(${p.size / p.stretch} ${p.size * p.stretch})`)
    sides.forEach((side, i) => {
      const reach = side < 0 ? p.left : p.right
      const lift = side < 0 ? p.leftY : p.rightY
      const angle = p.angle + Math.atan2(lift, side * reach)
      const path = body.current!.children[i + 1]
      path.setAttribute('transform', `rotate(${angle * 180 / PI})`)
      path.setAttribute('d', arm(reach))
    })
    // Cancel the body's stretch so the lenses stay rigid.
    face.current!.setAttribute('transform', `translate(${p.gaze} -.85) scale(${p.stretch} ${1 / p.stretch})`)
    if (t > state.blink + .14) state.blink = t + 3 + Math.random() * 3.8
    const blink = reduced ? 1 : 1 - .94 * exp(-(((t - state.blink) / .063) ** 2))
    eyes.current!.setAttribute('transform', `scale(1 ${blink * (1 - p.dots)})`)
    dots.current!.setAttribute('opacity', String(p.dots))
    if (p.dots) {
      for (let i = 0; i < 3; i++) {
        const wave = reduced ? 1 : .81 + .19 * cos(t * 6 - i * 1.22)
        dots.current!.children[i].setAttribute('r', String(2.18 * wave))
      }
    }
  }, mood)

  return (
    <svg role="img" aria-label={`Blob, ${mood}`} width={size} height={size * .64}
      viewBox="-80 -51.2 160 102.4" style={{ overflow: 'visible' }}>
      <g ref={body}>
        <circle r="34.3" fill={color} />
        <path fill={color} d={arm(52.4)} transform="rotate(180)" />
        <path fill={color} d={arm(52.4)} />
        <g ref={face}>
          <g fill="none" stroke="#000" strokeWidth="2.65">
            <rect x="-23.1" y="-13.8" width="19.5" height="27.6" rx="6.5" />
            <rect x="3.6" y="-13.8" width="19.5" height="27.6" rx="6.5" />
            <path d="M-3.6 0H3.6" />
          </g>
          <g ref={eyes} fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="3.85">
            {sides.map(side => <path key={side} transform={`translate(${13.2 * side} 0)`}
              d="M-4.85 1.1C-2.65 -1.65 -1.65 -3.25 0 -3.25S2.65 -1.65 4.85 1.1" />)}
          </g>
          <g ref={dots} fill="#fff" opacity="0">
            <circle cx="-13.2" r="2.18" /><circle r="2.18" /><circle cx="13.2" r="2.18" />
          </g>
        </g>
      </g>
    </svg>
  )
}
