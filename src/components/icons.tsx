import type { ReactNode } from 'react'
import type { ChapterSymbol } from '../lib/types'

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

/** A notes page in the panel and tabs: the same frame as a board's file glyph, with lines of writing instead of a folded corner. */
export const PageGlyph = ({ height = 18 }: { height?: number }) => (
  <svg className="file-glyph" aria-hidden width={height * 0.75} height={height} viewBox="0 0 24 32" fill="#fff" stroke="#000" strokeWidth="2.65" strokeLinejoin="round" strokeLinecap="round">
    <rect x="2.25" y="2.2" width="19.5" height="27.6" rx="6.5" />
    <path d="M7.5 11.5h9M7.5 16.5h9M7.5 21.5h5" fill="none" />
  </svg>
)

/** A chapter's symbol in its colour; nothing when the chapter has no look yet. */
const SYMBOL_PATHS: Record<string, ReactNode> = {
  dot: <circle cx="12" cy="12" r="5.5" fill="currentColor" stroke="none" />,
  star: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z" />,
  leaf: <path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8" />,
  flask: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9" />,
  atom: <><circle cx="12" cy="12" r="1.6" fill="currentColor" /><ellipse cx="12" cy="12" rx="9" ry="3.6" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-60 12 12)" /></>,
  book: <path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2zM5 20a2 2 0 0 0 2 1h12v-3" />,
  sigma: <path d="M17 5H7l6 7-6 7h10" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3.5 3.5 3.5 14.5 0 18M12 3c-3.5 3.5-3.5 14.5 0 18" /></>,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
}
export const CHAPTER_SYMBOLS = Object.keys(SYMBOL_PATHS) as ChapterSymbol[]
export const ChapterMark = ({ symbol = 'dot', color, size = 14 }: { symbol?: string; color?: string; size?: number }) => (
  <svg className="chapter-mark" width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth={2.1} style={color ? { color } : undefined} aria-hidden>{SYMBOL_PATHS[symbol] ?? SYMBOL_PATHS.dot}</svg>
)
