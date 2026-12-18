// Each subject has a soft shape instead of a folder: the same shape is its icon on the card and in the subject panel,
// and it is what floats on My subjects. Flat, filled with currentColor.
import type { Subject } from '../lib/types'

export const SHAPES = ['squircle', 'star', 'circle', 'triangle', 'hexagon', 'cloud', 'drop'] as const
export type ShapeName = (typeof SHAPES)[number]

/** A subject's shape: the one it was given, else by its place in the list (so the first seven never repeat). */
export function shapeOf(sub: Pick<Subject, 'id' | 'shape'>, subjects: Pick<Subject, 'id'>[]): ShapeName {
  if (sub.shape && (SHAPES as readonly string[]).includes(sub.shape)) return sub.shape as ShapeName
  const i = subjects.findIndex((x) => x.id === sub.id)
  return SHAPES[(i < 0 ? 0 : i) % SHAPES.length]
}

/** The first shape no other subject has yet, for a new subject. */
export function freeShape(subjects: Pick<Subject, 'id' | 'shape'>[]): ShapeName {
  const used = new Set(subjects.map((x) => shapeOf(x, subjects)))
  return SHAPES.find((x) => !used.has(x)) ?? SHAPES[subjects.length % SHAPES.length]
}

const CIRCLE = 'M30 4 C44.4 4 56 15.6 56 30 C56 44.4 44.4 56 30 56 C15.6 56 4 44.4 4 30 C4 15.6 15.6 4 30 4 Z'
const DROP = 'M30 4 C43 4 51 21 51 35 C51 48 42 56 30 56 C18 56 9 48 9 35 C9 21 17 4 30 4 Z'

export function SubjectShape({ shape, wobble, className }: { shape: ShapeName; wobble?: boolean; className?: string }) {
  const round = { stroke: 'currentColor', strokeLinejoin: 'round' as const }
  return (
    <svg className={`subject-shape ${className ?? ''}`} viewBox="0 0 60 60" fill="currentColor" aria-hidden>
      {shape === 'squircle' ? <rect x="5" y="5" width="50" height="50" rx="17" />
        : shape === 'circle' ? <path className={wobble ? 'friend-wobble' : undefined} d={CIRCLE} />
        : shape === 'drop' ? <path className={wobble ? 'friend-wobble egg' : undefined} d={DROP} />
        : shape === 'triangle' ? <path d="M30 5 Q34 5 36.6 9.6 L55 43 Q58.6 51 50 51 H10 Q1.4 51 5 43 L23.4 9.6 Q26 5 30 5 Z" />
        : shape === 'hexagon' ? <polygon points="30,7 50,18.5 50,41.5 30,53 10,41.5 10,18.5" strokeWidth="9" {...round} />
        : shape === 'star' ? <polygon points="30,8 36.5,22.1 52.8,23.6 40.5,34.4 44.1,50.4 30,42 15.9,50.4 19.5,34.4 7.2,23.6 23.5,22.1" strokeWidth="6" {...round} />
        : <path d="M17 48 C8 48 4 42 4 36 C4 29 9 25 15 25 C15 16 21 10 29 10 C36 10 41 14 43 20 C51 20 56 26 56 34 C56 42 50 48 43 48 Z" />}
    </svg>
  )
}
