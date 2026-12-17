import { useEffect, useId, useRef, type CSSProperties } from 'react'
import './subjectsBackdrop.css'

// Each cell travels between two poses. Stagger the turns so the necks
// between neighbours stretch and release at different times.
function cell(x: number, y: number, r: number, dx: number, dy: number, phase: number) {
  const style = { '--drift': `translate(${dx}px, ${dy}px)`, animationDelay: `-${phase}s` } as CSSProperties
  return <circle cx={x} cy={y} r={r} style={style} />
}

export function SubjectsBackdrop() {
  const filter = useId()
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sync = () => root.current?.toggleAttribute('data-paused', document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return (
    <div className="subjects-backdrop" ref={root} aria-hidden="true">
      <svg viewBox="0 0 120 240">
        <defs>
          <filter id={filter} filterUnits="userSpaceOnUse" x="0" y="0" width="120" height="240" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="7" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12" />
          </filter>
        </defs>
        <g filter={`url(#${filter})`}>
          {cell(61, 36, 12, -31, 29, 5)}
          {cell(83, 67, 20, 8, -26, 2)}
          {cell(48, 114, 37, 9, 10, 0)}
          {cell(80, 171, 22, -12, 25, 9)}
          {cell(23, 175, 13, 9, 39, 14)}
        </g>
      </svg>
      <svg viewBox="0 0 120 240">
        <g filter={`url(#${filter})`}>
          {cell(82, 38, 14, -7, 16, 10)}
          {cell(32, 76, 21, 8, -22, 3)}
          {cell(69, 128, 38, -6, -9, 6)}
          {cell(37, 178, 18, -6, 30, 15)}
        </g>
      </svg>
    </div>
  )
}
