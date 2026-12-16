import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { liquidArm, MotionPaused, smooth, spring, useMotionFrame } from './Gooey'
import { reduced } from './motion'

// Tip coordinates relative to the hub in logo-mark.png, clockwise from
// the large upper-left drop. The necks are intentionally different widths.
const arms = [
  { x: -353, y: -216, r: 105, base: .64, tip: .83, handle: 60, delay: 0, depth: 1 },
  { x: 262, y: -224, r: 69, base: .59, tip: .76, handle: 53, delay: .17, depth: .45 },
  { x: 201, y: 155, r: 41, base: .45, tip: .7, handle: 33, delay: .39, depth: -.6 },
  { x: 8, y: 310, r: 75, base: .43, tip: .72, handle: 36, delay: .08, depth: .75 },
  { x: -240, y: 163, r: 45, base: .48, tip: .74, handle: 38, delay: .29, depth: -.4 },
]

function growthAt(time: number, delay: number) {
  const t = Math.max(0, time - delay)
  // Settle after a little overshoot, then draw the tips back in reverse order.
  const out = 1 - Math.exp(-6.5 * t) * (Math.cos(8 * t) + 6.5 / 8 * Math.sin(8 * t))
  return out * (1 - smooth((t - 3.6 + 2 * delay) / .86))
}

// Rodrigues rotation about an axis through the hub. Positive z faces the viewer.
function rotation(ax: number, ay: number, az: number, angle: number) {
  const length = Math.hypot(ax, ay, az) || 1
  const a = ax / length, b = ay / length, c = az / length
  const cos = Math.cos(angle), sin = Math.sin(angle)
  return ({ x, y, z }: { x: number; y: number; z: number }) => {
    const along = (a * x + b * y + c * z) * (1 - cos)
    return {
      x: x * cos + (b * z - c * y) * sin + a * along,
      y: y * cos + (c * x - a * z) * sin + b * along,
      z: z * cos + (a * y - b * x) * sin + c * along,
    }
  }
}

function pose(time: number, full: boolean, angle = 0, dx = 0, dy = 0) {
  const pressure = full ? 0 : 1 - smooth(time / .57) + smooth((time - 3.65) / .94)
  const core = 88 + 24 * pressure
  const spin = rotation(-.45, .92, .44, angle)
  const tilt = rotation(-dy, dx, 0, Math.hypot(dx, dy))
  const focal = 1550
  const parts = arms.map(arm => {
    // Unproject the artwork first so the neutral perspective matches it exactly.
    const depth = arm.depth * 145
    const plane = 1 - depth / focal
    const { x, y, z } = tilt(spin({ x: arm.x * plane, y: arm.y * plane, z: depth }))
    const perspective = 1 / (1 - z / focal)
    const scale = plane * perspective
    const growth = full ? 1 : growthAt(time, arm.delay)
    const reach = Math.hypot(x, y) * perspective
    const distance = core + (reach - core) * growth
    const radius = arm.r * scale * growth * (1.6 - .6 * growth)
    // Widen the join and shorten its tangents as a projected tip meets the hub.
    const merge = smooth((88 + arm.r * scale + 85 - reach) / 120)
    const handle = arm.handle * scale * growth * (1 - .65 * merge)
    return {
      z, transform: `rotate(${Math.atan2(y, x) * 180 / Math.PI})`,
      d: growth <= 0 ? '' : liquidArm(core, distance, radius,
        (arm.base + .48 * merge) * Math.sqrt(growth), arm.tip + .38 * merge, handle),
    }
  })
  // Paint into fixed SVG slots, back to front, including the hub at z = 0.
  const arc = `A${core} ${core} 0 1 0`
  parts.push({ z: 0, transform: '', d: `M-${core} 0 ${arc} ${core} 0 ${arc} -${core} 0Z` })
  return parts.sort((a, b) => a.z - b.z)
}

const rest = pose(0, true)
const duration = 1.65
type LogoProps = { size?: number; play?: 'intro' | 'loop' | 'still'; color?: string; turn?: number }

export function AnimatedLogo({ size = 64, play = 'intro', color = '#000', turn = 0 }: LogoProps) {
  const root = useRef<SVGGElement>(null)
  const pointer = useRef({ x: 0, y: 0, over: false })
  const motion = useRef({ time: 0, play, turn, elapsed: duration, x: spring(), y: spring() })
  const timer = useRef<number>(undefined)
  const paused = useContext(MotionPaused)
  const [visible, setVisible] = useState(true)
  const [calm, setCalm] = useState(false)

  useLayoutEffect(() => {
    const svg = root.current!.ownerSVGElement!
    let inView = true
    const refresh = () => {
      const active = inView && !document.hidden && !svg.closest('[inert]')
      if (!active) pointer.current = { x: 0, y: 0, over: false }
      setVisible(active)
      // useMotionFrame already listens for OS preference changes.
      setCalm('calm' in document.documentElement.dataset)
    }
    const view = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      refresh()
    })
    view.observe(svg)
    const changes = new MutationObserver(refresh)
    // The home screen stays mounted but inert behind a subject.
    for (let el = svg.parentElement; el; el = el.parentElement) {
      changes.observe(el, { attributeFilter: ['inert'] })
    }
    changes.observe(document.documentElement, { attributeFilter: ['data-calm', 'inert'] })
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      view.disconnect()
      changes.disconnect()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useLayoutEffect(() => () => window.clearTimeout(timer.current), [visible, paused, play, turn, calm])

  const wake = useMotionFrame((dt, reduce) => {
    if (!visible || document.hidden) return false
    const state = motion.current
    if (play !== state.play) {
      state.play = play
      state.time = 0
      state.elapsed = duration
    }
    if (turn !== state.turn) {
      state.turn = turn
      state.elapsed = 0
    }
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
      timer.current = undefined
    }
    const target = pointer.current
    if (reduce) {
      state.time = 1.7
      state.elapsed = duration
      target.x = target.y = 0
      target.over = false
    }
    // A manual turn waits for the intro, or holds the loop at full extension.
    const ready = play === 'still' || (state.time >= 1.7 && state.time < 2.9)
    if (state.elapsed < duration && ready) state.elapsed = Math.min(duration, state.elapsed + dt)
    else if (play === 'loop') state.time = (state.time + dt) % 4.65
    else state.time = Math.min(1.7, state.time + dt)
    const full = reduce || play === 'still' || (play === 'intro' && state.time >= 1.7)
    const dx = state.x(target.x, dt, 10, 12, reduce)
    const dy = state.y(target.y, dt, 10, 12, reduce)
    const u = state.elapsed / duration
    const angle = u === 1 ? 0 : play === 'still'
      ? .72 * Math.sin(Math.PI * u) ** 2
      : 2 * Math.PI * smooth(u)
    const group = root.current!
    const parts = full && !angle && !dx && !dy ? rest : pose(state.time, full, angle, dx, dy)
    parts.forEach(({ d, transform }, index) => {
      const path = group.children[index]
      path.setAttribute('d', d)
      path.setAttribute('transform', transform)
    })
    if (reduce || paused) return false
    if (!full || u < 1 || dx !== target.x || dy !== target.y) return true
    if (!target.over) {
      const delay = (8 + Math.random() * 6) * (play === 'still' ? 2.5 : 1)
      timer.current = window.setTimeout(startTurn, delay * 1000)
    }
    return false
  }, `${play}-${turn}-${visible}-${calm}`)

  function startTurn() {
    motion.current.elapsed = 0
    wake.current()
  }

  function leave() {
    pointer.current = { x: 0, y: 0, over: false }
    wake.current()
  }

  return (
    <svg role="img" aria-label="Alar" width={size} height={size}
      viewBox="-506 -410 890 890" fill={color} overflow="visible"
      onPointerMove={event => {
        if (event.pointerType === 'touch' || reduced()) return
        const box = event.currentTarget.getBoundingClientRect()
        const x = event.clientX - box.left - box.width / 2
        const y = event.clientY - box.top - box.height / 2
        const amount = .66 / Math.max(Math.min(box.width, box.height) / 2, Math.hypot(x, y))
        pointer.current = { x: x * amount, y: y * amount, over: true }
        wake.current()
      }}
      onPointerLeave={leave} onPointerCancel={leave}>
      <g ref={root}>
        {rest.map(({ d, transform }, i) => <path key={i} d={d} transform={transform} />)}
      </g>
    </svg>
  )
}
