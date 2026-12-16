/** Blob drawing by hand: the AI describes a picture in a 0-100 box (x right, y down), and we turn it into
 * hand-drawn board elements. Pictures are for things boxes and arrows cannot show: a graph of y = x^2, a
 * triangle with its angles, a cell, a circuit, a heart. */

export type Pt = [number, number]
export type SketchPart =
  | { kind: 'line' | 'curve' | 'arrow'; points: Pt[]; closed?: boolean; color?: string }
  | { kind: 'circle'; x: number; y: number; r: number; ry?: number; color?: string }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; color?: string }
  | { kind: 'text'; x: number; y: number; text: string; color?: string }
export interface Drawing { parts: SketchPart[] }

export const INKS: Record<string, string> = { blue: '#1d3fe0', black: '#1e1e1e', red: '#e03131', green: '#2f9e44', orange: '#f08c00', purple: '#7048e8' }
const MAX_PARTS = 40
const MAX_POINTS = 60
const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(-10, Math.min(110, n)) : null)
const pt = (p: unknown): Pt | null => {
  if (!Array.isArray(p)) return null
  const x = num(p[0]), y = num(p[1])
  return x === null || y === null ? null : [x, y]
}

/** Keep only well-formed parts, clamped to the box, so a bad reply can never break the board. */
export function cleanDrawing(d: unknown): Drawing | undefined {
  const parts = (d as { parts?: unknown } | null)?.parts
  if (!Array.isArray(parts)) return undefined
  const out: SketchPart[] = []
  for (const raw of parts.slice(0, MAX_PARTS)) {
    const p = raw as Record<string, unknown>
    const color = typeof p.color === 'string' && INKS[p.color] ? p.color : undefined
    if (p.kind === 'line' || p.kind === 'curve' || p.kind === 'arrow') {
      const points = (Array.isArray(p.points) ? p.points : []).slice(0, MAX_POINTS).map(pt).filter((x): x is Pt => !!x)
      if (points.length >= 2) out.push({ kind: p.kind, points, closed: p.closed === true && p.kind !== 'arrow', color })
    } else if (p.kind === 'circle') {
      const x = num(p.x), y = num(p.y), r = num(p.r), ry = num(p.ry)
      if (x !== null && y !== null && r !== null && r > 0) out.push({ kind: 'circle', x, y, r, ...(ry && ry > 0 ? { ry } : {}), color })
    } else if (p.kind === 'rect') {
      const x = num(p.x), y = num(p.y), w = num(p.w), h = num(p.h)
      if (x !== null && y !== null && w && h && w > 0 && h > 0) out.push({ kind: 'rect', x, y, w, h, color })
    } else if (p.kind === 'text' && typeof p.text === 'string' && p.text.trim()) {
      const x = num(p.x), y = num(p.y)
      if (x !== null && y !== null) out.push({ kind: 'text', x, y, text: p.text.trim().slice(0, 40), color })
    }
  }
  return out.length ? { parts: out } : undefined
}

/** Board element skeletons for a drawing, placed with its top-left at (x, y), `size` pixels across. */
export function drawingSkeleton(d: Drawing, x: number, y: number, size = 380): Record<string, unknown>[] {
  const s = size / 100
  const X = (v: number) => x + v * s, Y = (v: number) => y + v * s
  const ink = (c?: string) => INKS[c ?? 'blue']
  const base = (c?: string) => ({ strokeColor: ink(c), strokeWidth: 2, roughness: 1 })
  return d.parts.map((p) => {
    if (p.kind === 'text') return { type: 'text', x: X(p.x), y: Y(p.y) - 10, text: p.text, fontSize: 16, strokeColor: ink(p.color) }
    if (p.kind === 'circle') { const ry = p.ry ?? p.r; return { type: 'ellipse', x: X(p.x - p.r), y: Y(p.y - ry), width: 2 * p.r * s, height: 2 * ry * s, ...base(p.color) } }
    if (p.kind === 'rect') return { type: 'rectangle', x: X(p.x), y: Y(p.y), width: p.w * s, height: p.h * s, ...base(p.color) }
    const pts = p.closed ? [...p.points, p.points[0]] : p.points
    const [ox, oy] = pts[0]
    return {
      type: p.kind === 'arrow' ? 'arrow' : 'line', x: X(ox), y: Y(oy),
      points: pts.map(([px, py]) => [(px - ox) * s, (py - oy) * s]),
      ...(p.kind === 'curve' ? { roundness: { type: 2 } } : {}),
      ...base(p.color),
    }
  })
}
