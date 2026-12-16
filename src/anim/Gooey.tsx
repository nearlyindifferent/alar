import {
  createContext, useContext, useEffectEvent, useId, useLayoutEffect, useRef, useState,
  type ComponentPropsWithoutRef,
} from 'react'

export const MotionPaused = createContext(false)

// A frame can return false to sleep until the next input. Time here is visible
// time only. Resetting the clock avoids a catch-up step after switching tabs.
export function useMotionFrame(
  paint: (dt: number, reduced: boolean) => boolean | void,
  input: unknown,
) {
  const paused = useContext(MotionPaused)
  const draw = useEffectEvent(paint)
  const wake = useRef(() => {})
  const refreshIfIdle = useRef(() => {})
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => media.matches || 'calm' in document.documentElement.dataset // Profile's Reduce motion option
    let frame = 0
    let disposed = false
    let last: number | undefined
    function tick(now: number) {
      frame = 0
      if (disposed || document.hidden) return
      const dt = last === undefined ? 0 : Math.max(0, Math.min((now - last) / 1000, 0.05))
      last = now
      if (draw(dt, still()) !== false && !still() && !paused) {
        frame = requestAnimationFrame(tick)
      } else last = undefined
    }
    function refresh() {
      cancelAnimationFrame(frame)
      frame = 0
      last = undefined
      if (!document.hidden) tick(performance.now())
    }
    wake.current = () => {
      if (!disposed && !frame && !document.hidden && !still() && !paused) frame = requestAnimationFrame(tick)
    }
    media.addEventListener('change', refresh)
    const observer = new MutationObserver(refresh)
    observer.observe(document.documentElement, { attributeFilter: ['data-calm'] })
    document.addEventListener('visibilitychange', refresh)
    refreshIfIdle.current = () => {
      if (!frame) refresh()
    }
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      media.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [paused])
  // A moving target can change every render. Keep a running clock intact,
  // but repaint a sleeping or reduced-motion pose when its input changes.
  useLayoutEffect(() => refreshIfIdle.current(), [input, paused])
  return wake
}

export function smooth(x: number) {
  const u = Math.max(0, Math.min(1, x))
  return u * u * (3 - 2 * u)
}

// Exact underdamped spring step, independent of display refresh rate.
export function spring() {
  let x = 0, v = 0
  return (target: number, dt: number, decay: number, frequency: number, snap = false) => {
    const d = x - target
    const e = Math.exp(-decay * dt)
    const c = Math.cos(frequency * dt)
    const s = frequency ? Math.sin(frequency * dt) / frequency : dt // the limit as frequency goes to 0
    x = target + e * (d * c + (v + decay * d) * s)
    v = e * (v * c - (v * decay + d * (decay ** 2 + frequency ** 2)) * s)
    if (snap || (Math.abs(x - target) < .0005 && Math.abs(v) < .01)) {
      x = target
      v = 0
    }
    return x
  }
}

// Vector metaball for the two brand drawings. Work along the local +x axis.
// Both sides of the neck leave the core and meet the drop on circle tangents.
export function liquidArm(core: number, distance: number, radius: number,
  baseAngle: number, tipAngle: number, handle: number) {
  const x = core * Math.cos(baseAngle), y = core * Math.sin(baseAngle)
  const u = distance - radius * Math.cos(tipAngle), w = radius * Math.sin(tipAngle)
  const bx = x + handle * Math.sin(baseAngle), by = y - handle * Math.cos(baseAngle)
  const tx = u - handle * Math.sin(tipAngle), ty = w - handle * Math.cos(tipAngle)
  return `M0 0 L${x} ${-y} C${bx} ${-by} ${tx} ${-ty} ${u} ${-w}
    A${radius} ${radius} 0 1 1 ${u} ${w} C${tx} ${ty} ${bx} ${by} ${x} ${y} Z`
}

/** Put the merging surfaces inside Gooey and crisp labels/icons above it. */
export function Gooey({ children, blur = 7, style, ...props }:
  ComponentPropsWithoutRef<'div'> & { blur?: number }) {
  const id = useId()
  return (
    <div {...props} style={{ ...style, filter: `url(#${id})` }}>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <filter id={id} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={blur} />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
          </filter>
        </defs>
      </svg>
      {children}
    </div>
  )
}

export function GooeyPill() {
  const [hover, setHover] = useState(false)
  const [split, setSplit] = useState(false)
  const open = hover || split
  const button = useRef<HTMLButtonElement>(null)
  const stretch = useRef(spring())
  useMotionFrame((dt, reduced) => {
    const goal = Number(open)
    const p = stretch.current(goal, dt, 10, 12, reduced)
    button.current!.style.setProperty('--split', String(p))
    return p !== goal
  }, open)

  return (
    <button type="button" ref={button} aria-label="Split pill" aria-pressed={open}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true) }}
      onPointerLeave={() => setHover(false)}
      onClick={() => { setHover(false); setSplit(!open) }}
      style={{
        position: 'relative', display: 'block', width: 184, height: 76, padding: 0,
        border: 0, borderRadius: 40, background: 'transparent', cursor: 'pointer',
        color: 'var(--accent, oklch(0.48 0.27 266))',
      }}>
      <Gooey style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {[-1, 1].map(side => (
          <div key={side} style={{
            position: 'absolute', top: 10, left: '50%', height: 56, borderRadius: 40,
            width: 'calc(78px - 22px * var(--split, 0))', background: 'currentColor',
            transform: `translateX(calc(-50% + ${side} * (22px + 32px * var(--split, 0))))`,
          }} />
        ))}
      </Gooey>
      {[-1, 1].map(side => (
        <svg key={side} aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"
          style={{ position: 'absolute', top: 26, left: 80, pointerEvents: 'none',
            transform: `translateX(calc(${side} * (18px + 36px * var(--split, 0)))) scaleX(${open ? -side : side})` }}>
          <path d="M4 12H19M13 6L19 12L13 18" fill="none" stroke="white"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ))}
    </button>
  )
}
