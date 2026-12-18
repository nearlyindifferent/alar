import type { ReactNode } from 'react'

export const accent = 'var(--accent)'
export const ink = 'var(--ink)'
export const paper = 'var(--paper)'
export const black = '#161616'

export function Part({ step, children }: { step: number; children: ReactNode }) {
  return <g className="ill-part" style={{ animationDelay: step * 170 + 'ms' }}>{children}</g>
}

// Coordinates are the text's inner edge and the point on the drawing.
// A second stroke keeps the leader readable across both paper and filled shapes.
export function Label({ step, x, y, to: [tx, ty], children }: {
  step: number; x: number; y: number; to: [number, number]; children: string
}) {
  const dir = tx >= x ? 1 : -1
  const d = `M${tx} ${ty} L${x + dir * 16} ${y} H${x + dir * 6}`
  const delay = 970 + step * 145
  return (
    <g fill={ink} style={{ animationDelay: delay + 'ms' }}>
      <g className="ill-tag" style={{ animationDelay: 'inherit' }}>
        <circle cx={tx} cy={ty} r="3.6" fill={paper} />
        <circle cx={tx} cy={ty} r="2.2" />
      </g>
      <g fill="none" style={{ animationDelay: 'inherit' }}>
        <path d={d} pathLength="1" className="ill-line" stroke={paper} strokeWidth="3.5" />
        <path d={d} pathLength="1" className="ill-line" stroke={ink} strokeWidth="1.5" />
      </g>
      <text x={x} y={y + 5} textAnchor={dir === 1 ? 'end' : 'start'}
        className="ill-tag" style={{ animationDelay: delay + 240 + 'ms' }}>{children}</text>
    </g>
  )
}

export function Arrow({ x, y, angle, length, color = accent }: {
  x: number; y: number; angle: number; length: number; color?: string
}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle})`} stroke={color} fill={color}>
    <g className="ill-push">
      <path d={`M0 0H${length - 9}`} strokeWidth="5" />
      <path transform={`translate(${length} 0)`} d="M0 0L-11 -7V7Z" strokeWidth="3" />
    </g>
  </g>
}

export function Flow({ d, color = 'white' }: { d: string; color?: string }) {
  return <path className="ill-flow" d={d} fill="none" stroke={color}
    strokeWidth="4" strokeDasharray="3 25" />
}
