import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { pose } from './liquidGeometry'
import { MotionPaused, smooth, spring, useMotionFrame } from './Gooey'
import { reduced } from './motion'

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
