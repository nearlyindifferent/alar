import { getState } from '../lib/store'

// How the board writes: Paper (default), Clean or Sketch. Profile, Settings, Board style; or ask Blob ("use the paper style").
// Clean: neat lines and a modern font (Nunito). Sketch: the original hand-drawn lines and handwriting (Excalifont).
// Paper: a lined page, and Blob writes in pencil (graphite handwriting with the grain of the paper).
export const BOARD_STYLES = { clean: { family: 6, roughness: 0 }, sketch: { family: 5, roughness: 1 }, paper: { family: 5, roughness: 1 } } as const
export const isPaper = () => (getState().settings.boardStyle ?? 'paper') === 'paper'
/** Graphite: Blob's blue ink becomes pencil on the paper board. */
export const PENCIL = '#3a3d42'
/** The ruled line spacing of the paper board, in board units: one line of Blob's writing (20px text). */
export const PAPER_GAP = 25
const FAMILY_CSS: Record<number, string> = { 1: 'Virgil', 2: 'Helvetica', 3: 'Cascadia', 5: 'Excalifont, Xiaolai', 6: 'Nunito', 7: 'Lilita One', 8: 'Comic Shanns', 9: 'Liberation Sans' }
export function boardLook() {
  const s = getState().settings
  return BOARD_STYLES[s.boardStyle ?? 'paper'] ?? BOARD_STYLES.paper
}

// Maths as real maths, not code: x^2 -> x², x^(n+1) -> xⁿ⁺¹, sqrt(x) -> √(x), 3/4 -> ³⁄₄, LaTeX removed.
// The hand font lacks some of these signs; the canvas draws them in a fallback font and fit() measures that.
const SUP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', x: 'ˣ', y: 'ʸ', m: 'ᵐ', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', k: 'ᵏ', t: 'ᵗ' }
const SUB = '₀₁₂₃₄₅₆₇₈₉'
/** Raised text, or null if a character has no raised form (then the ^ stays, so nothing is lost). */
const raise = (t: string) => ([...t].every((c) => c in SUP) ? [...t].map((c) => SUP[c]).join('') : null)
const power = (m: string, p: string) => { const r = raise(p.replace(/\s/g, '')); return r ?? m }
export const plainMaths = (t: string) => t
  .replace(/\s*—\s*/g, ', ') // no em dashes on the board
  .replace(/\\sqrt\{([^}]*)\}/g, '√($1)').replace(/\bsqrt\(/g, '√(') // before frac: roots sit inside fractions
  .replace(/\\d?frac\{(\d{1,3})\}\{(\d{1,3})\}/g, '$1/$2')
  .replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
  .replace(/\\pm/g, '±').replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\ne(q)?\b/g, '≠').replace(/\\(le|leq)\b/g, '≤').replace(/\\(ge|geq)\b/g, '≥').replace(/\\(left|right)/g, '')
  .replace(/\$([^$]+)\$/g, '$1')
  .replace(/\^\{([^}]{1,8})\}/g, (m, p) => power(m, p))
  .replace(/\^\(([^()]{1,8})\)/g, (m, p) => power(m, p))
  .replace(/\^([−-]?(?:\d{1,3}|[a-z]))/g, (m, p) => power(m, p)) // a bare power is a number or one letter: a^5b^2 is a⁵b², not a⁵ᵇ²
  // small numeric fractions (not dates, not 1/2/3 lists, not decimals): 3/4 -> ³⁄₄
  .replace(/(?<![\d/]|\d\.)(\d{1,3})\/(\d{1,3})(?![\d/]|\.\d)/g, (_, a: string, b: string) => raise(a) + '⁄' + [...b].map((d) => SUB[+d]).join(''))

/** Excalidraw measures text with Excalifont only, but draws missing glyphs (×, ±, …) in a fallback font, so long
 * lines got cut off. Re-measure each text block the way the canvas will draw it, and never let it be narrower. */
let ctx: CanvasRenderingContext2D | null = null
export function fit<T extends { type: string; text?: string; width: number; fontSize?: number; fontFamily?: number }>(els: readonly T[]): T[] {
  return els.map((e) => {
    if (e.type !== 'text' || !e.text) return e
    const w = Math.max(...e.text.split('\n').map(l => handWidth(l, e.fontSize ?? 20, e.fontFamily)))
    return w > e.width ? { ...e, width: Math.ceil(w) + 4 } : e
  })
}

/** The hand-drawn font (Excalifont) is loaded on demand; wait for it before measuring text. */
// The font comes in pieces by character range; passing the text loads every piece it needs (^, ², ×), not just a-z.
export const handFont = (text = 'a') => Promise.all([16, 20].flatMap((px) => [`${px}px Excalifont, Xiaolai`, `${px}px ${FAMILY_CSS[boardLook().family]}`].map((f) => document.fonts.load(f, text)))).catch(() => undefined)

export const BLOB_INK = '#1d3fe0'
export const YOU_INK = '#6b6b6b'

export function handWidth(text: string, px: number, family: number = boardLook().family) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return text.length * px
  ctx.font = `${px}px ${FAMILY_CSS[family] ?? 'Excalifont, Xiaolai'}, sans-serif`
  return ctx.measureText(text).width
}

