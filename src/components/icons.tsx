// One drawn icon set: 1.75 stroke, round caps, 24 grid.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const ArrowRight = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
export const ArrowUp = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden><path d="M12 19V5M6 11l6-6 6 6" /></svg>
)
export const Check = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth={2.4} aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
export const Close = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
)
