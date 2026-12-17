/** Maths written for KaTeX ($x^2$, \\dfrac, \\sqrt) turned into plain text the hand-drawn font can show. */
export const plainMaths = (t: string) => t
  .replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)').replace(/√/g, 'sqrt') // before frac: roots sit inside fractions
  .replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
  .replace(/\\pm/g, '±').replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\(left|right)/g, '')
  .replace(/\$([^$]+)\$/g, '$1')
  .replace(/[ᵐⁿⁱˣʸ⁺⁻]+/g, (m) => '^' + [...m].map((c) => 'mnixy+-'['ᵐⁿⁱˣʸ⁺⁻'.indexOf(c)]).join('')) // the hand font has no raised letters

/** Excalidraw measures text with Excalifont only, but draws missing glyphs (×, ±, …) in a fallback font, so long
 * lines got cut off. Re-measure each text block the way the canvas will draw it, and never let it be narrower. */
let ctx: CanvasRenderingContext2D | null = null
export function fit<T extends { type: string; text?: string; width: number; fontSize?: number }>(els: readonly T[]): T[] {
  return els.map((e) => {
    if (e.type !== 'text' || !e.text) return e
    const w = Math.max(...e.text.split('\n').map(l => handWidth(l, e.fontSize ?? 20)))
    return w > e.width ? { ...e, width: Math.ceil(w) + 4 } : e
  })
}

/** The hand-drawn font (Excalifont) is loaded on demand; wait for it before measuring text. */
// The font comes in pieces by character range; passing the text loads every piece it needs (^, ², ×), not just a-z.
export const handFont = (text = 'a') => Promise.all([16, 20].map((px) => document.fonts.load(`${px}px Excalifont, Xiaolai`, text))).catch(() => undefined)

export const BLOB_INK = '#1d3fe0'
export const YOU_INK = '#6b6b6b'

export function handWidth(text: string, px: number) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return text.length * px
  ctx.font = `${px}px Excalifont, Xiaolai, sans-serif`
  return ctx.measureText(text).width
}

