import { useRef } from 'react'
import { liquidArm, smooth, spring, useMotionFrame } from './Gooey'

// Tip coordinates relative to the hub in logo-mark.png, clockwise from
// the large upper-left drop. The necks are intentionally different widths.
const arms = [
  { x: -353, y: -216, r: 105, base: .64, tip: .83, handle: 60, delay: 0, depth: 1 },
  { x: 262, y: -224, r: 69, base: .59, tip: .76, handle: 53, delay: .17, depth: .45 },
  { x: 201, y: 155, r: 41, base: .45, tip: .7, handle: 33, delay: .39, depth: -.6 },
  { x: 8, y: 310, r: 75, base: .43, tip: .72, handle: 36, delay: .08, depth: .75 },
  { x: -240, y: 163, r: 45, base: .48, tip: .74, handle: 38, delay: .29, depth: -.4 },
]

function shape(arm: typeof arms[number], growth: number, dx: number, dy: number, core = 88) {
  const x = arm.x + dx * arm.depth, y = arm.y + dy * arm.depth
  const distance = core + (Math.hypot(x, y) - core) * growth
  const swell = Math.sqrt(growth)
  return {
    transform: `rotate(${Math.atan2(y, x) * 180 / Math.PI})`,
    d: growth <= 0 ? '' : liquidArm(core, distance, arm.r * growth * (1.6 - .6 * growth),
      arm.base * swell, arm.tip, arm.handle * growth),
  }
}

function growthAt(time: number, delay: number) {
  const t = Math.max(0, time - delay)
  // Settle after a little overshoot, then draw the tips back in reverse order.
  const out = 1 - Math.exp(-6.5 * t) * (Math.cos(8 * t) + 6.5 / 8 * Math.sin(8 * t))
  return out * (1 - smooth((t - 3.6 + 2 * delay) / .86))
}

type LogoProps = { size?: number; play?: 'intro' | 'loop' | 'still'; color?: string }

export function AnimatedLogo({ size = 64, play = 'intro', color = '#000' }: LogoProps) {
  const root = useRef<SVGGElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const motion = useRef({ time: 0, play, x: spring(), y: spring() })
  const wake = useMotionFrame((dt, reduced) => {
    const state = motion.current
    if (play !== state.play) {
      state.play = play
      state.time = 0
    }
    state.time += dt
    const still = reduced || play === 'still'
    const finished = play === 'intro' && state.time >= 1.7
    const t = state.time % 4.65
    const target = pointer.current
    const dx = still ? 0 : state.x(target.x, dt, 11, 7)
    const dy = still ? 0 : state.y(target.y, dt, 11, 7)
    const group = root.current!
    const full = still || finished
    const pressure = full ? 0 : 1 - smooth(t / .57) + smooth((t - 3.65) / .94)
    group.setAttribute('transform', `translate(${dx * .25} ${dy * .25})`)
    const core = 88 + 24 * pressure
    group.children[0].setAttribute('r', String(core))
    arms.forEach((arm, index) => {
      const pose = shape(arm, full ? 1 : growthAt(t, arm.delay), dx, dy, core)
      const path = group.children[index + 1]
      path.setAttribute('d', pose.d)
      path.setAttribute('transform', pose.transform)
    })
    return !still && (!finished || Math.hypot(dx - target.x, dy - target.y) > .01)
  }, play)

  return (
    <svg role="img" aria-label="Alar" width={size} height={size}
      viewBox="-506 -410 890 890" fill={color}
      onPointerMove={event => {
        if (play === 'still' || event.pointerType === 'touch') return
        const box = event.currentTarget.getBoundingClientRect()
        pointer.current.x = 38 * ((event.clientX - box.left) / box.width - .5)
        pointer.current.y = 38 * ((event.clientY - box.top) / box.height - .5)
        wake.current()
      }}
      onPointerLeave={() => { pointer.current.x = pointer.current.y = 0; wake.current() }}>
      <g ref={root}>
        <circle r="88" />
        {arms.map(arm => <path key={arm.x} {...shape(arm, 1, 0, 0)} />)}
      </g>
    </svg>
  )
}
