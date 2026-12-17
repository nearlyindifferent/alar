import { plainMaths } from '../anim/boardHand'
import type { Diagram } from './blob'
/** Blob drawing by hand: the AI describes a picture in a 0-100 box (x right, y down), and we turn it into
 * hand-drawn board elements. Pictures are for things boxes and arrows cannot show: a graph of y = x^2, a
 * triangle with its angles, a cell, a circuit, a heart. */

export type Pt = [number, number]
export type SketchPart =
  | { kind: 'line' | 'curve' | 'arrow'; points: Pt[]; closed?: boolean; color?: string }
  | { kind: 'circle'; x: number; y: number; r: number; ry?: number; color?: string }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; color?: string }
  | { kind: 'text'; x: number; y: number; text: string; color?: string; anchor?: 'middle' | 'end' }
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
    if (!raw || typeof raw !== 'object') continue
    const p = raw as Record<string, unknown>
    const color = typeof p.color === 'string' && Object.hasOwn(INKS, p.color) ? p.color : undefined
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
    if (p.kind === 'text') { const t = plainMaths(p.text).replace(/\(\s*,\s*\)/g, "(?, ?)") /* never an empty point label */; return { type: 'text', x: X(p.x) - (p.anchor ? t.length * (p.anchor === 'end' ? 8.6 : 4.3) : 0), y: Y(p.y) - 10, text: t, fontSize: 16, strokeColor: ink(p.color) } }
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

// Blob can also draw real things (a plant cell, the heart, a circuit) as SVG, which AI writes far better than raw points.
// Each SVG shape becomes a hand-drawn line on the board, so the pen can trace it and the student can edit it.
const NS = 'http://www.w3.org/2000/svg'
const SHAPES = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'text'])
const ATTRS = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points', 'transform', 'stroke', 'fill', 'font-size', 'text-anchor']
const HUES: [number, string][] = [[228, 'blue'], [0, 'red'], [360, 'red'], [130, 'green'], [34, 'orange'], [55, 'orange'], [270, 'purple'], [300, 'purple']]

/** Nearest of our inks for any CSS colour: greys and black become black, everything else goes by hue. */
function inkFor(css: string): string | undefined {
  const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return undefined
  const [r, g, b] = [+m[1] / 255, +m[2] / 255, +m[3] / 255]
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  if (max - min < 0.15) return 'black'
  const h = 60 * (max === r ? ((g - b) / (max - min) + 6) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4)
  return HUES.reduce((best, c) => (Math.abs(c[0] - h) < Math.abs(best[0] - h) ? c : best))[1]
}

/** An SVG drawing as sketch parts in the 0-100 box. Only plain shapes and their geometry are copied into the page
 * (no scripts, styles, links or event handlers), measured, and removed again. Undefined outside a browser or if empty. */
export function svgDrawing(source: string): Drawing | undefined {
  if (typeof document === 'undefined' || !source.includes('<svg')) return undefined
  const root = new DOMParser().parseFromString(source.slice(0, 30000), 'image/svg+xml').documentElement
  if (root.localName !== 'svg') return undefined
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', /^[\d.\s,-]+$/.test(root.getAttribute('viewBox') ?? '') ? root.getAttribute('viewBox')! : '0 0 100 100')
  svg.setAttribute('width', '100'); svg.setAttribute('height', '100')
  svg.style.cssText = 'position:fixed;left:-200px;top:0;visibility:hidden;pointer-events:none'
  const copy = (from: Element, to: Element) => {
    for (const c of Array.from(from.children)) {
      if (!SHAPES.has(c.localName)) continue
      const el = document.createElementNS(NS, c.localName)
      for (const a of ATTRS) { const v = c.getAttribute(a); if (v && !/url|\(\s*javascript/i.test(v)) el.setAttribute(a, v) }
      if (c.localName === 'text') el.textContent = (c.textContent ?? '').trim().slice(0, 40)
      else copy(c, el)
      to.appendChild(el)
    }
  }
  copy(root, svg)
  document.body.appendChild(svg)
  try {
    const parts: SketchPart[] = []
    let budget = 4000 // points in all, so a huge reply can't stall the board
    for (const el of Array.from(svg.querySelectorAll<SVGGraphicsElement>('path, circle, ellipse, rect, line, polyline, polygon, text'))) {
      if (parts.length >= 120 || budget <= 0) break
      const ctm = el.getCTM()
      if (!ctm) continue
      const at = (x: number, y: number): Pt => { const p = new DOMPoint(x, y).matrixTransform(ctm); return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10] }
      const style = getComputedStyle(el)
      const color = inkFor(style.stroke !== 'none' ? style.stroke : style.fill)
      if (el.localName === 'text') {
        const text = el.textContent ?? ''
        const x = parseFloat(el.getAttribute('x') ?? '0'), y = parseFloat(el.getAttribute('y') ?? '0')
        const anchor = style.textAnchor === 'end' ? 'end' : style.textAnchor === 'middle' ? 'middle' : undefined
        if (text) parts.push({ kind: 'text', ...(([px, py]) => ({ x: px, y: py }))(at(x, y)), text, color, ...(anchor ? { anchor } : {}) })
        continue
      }
      if (style.stroke === 'none' && style.fill === 'none') continue
      let runs: Pt[][]
      if (el instanceof SVGLineElement) runs = [[at(el.x1.baseVal.value, el.y1.baseVal.value), at(el.x2.baseVal.value, el.y2.baseVal.value)]]
      else if (el instanceof SVGRectElement) {
        const { x, y, width: w, height: h } = { x: el.x.baseVal.value, y: el.y.baseVal.value, width: el.width.baseVal.value, height: el.height.baseVal.value }
        runs = [[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]]
      } else if (el instanceof SVGPolylineElement || el instanceof SVGPolygonElement) {
        const pts = Array.from(el.points).map((p) => at(p.x, p.y))
        runs = [el instanceof SVGPolygonElement && pts.length ? [...pts, pts[0]] : pts]
      } else {
        // Paths, circles and ellipses: walk along the outline. A sudden jump means a new piece of the path starts.
        const g = el as SVGGeometryElement, len = g.getTotalLength()
        const n = Math.min(120, Math.max(8, Math.ceil((len * Math.hypot(ctm.a, ctm.b)) / 1.5)))
        const step = len / n
        runs = [[]]
        let prev: DOMPoint | null = null
        for (let i = 0; i <= n; i++) {
          const p = g.getPointAtLength(Math.min(len, i * step))
          if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) > step * 2.5) runs.push([])
          runs[runs.length - 1].push(at(p.x, p.y))
          prev = p
        }
      }
      for (const points of runs) if (points.length >= 2) { parts.push({ kind: 'line', points, color }); budget -= points.length }
    }
    return parts.length ? { parts } : undefined
  } finally {
    svg.remove()
  }
}

/** Each box's row in a top-to-bottom flow: one below the lowest box pointing at it. Null if the arrows loop. */
export function flowLevels(d: Diagram): number[] | null {
  const idx = new Map(d.nodes.map((n, i) => [n.id, i]))
  const into = d.nodes.map(() => 0), level = d.nodes.map(() => 0)
  const edges = d.edges.map((e) => [idx.get(e.from)!, idx.get(e.to)!]).filter(([a, b]) => a !== undefined && b !== undefined && a !== b)
  edges.forEach(([, b]) => into[b]++)
  const queue = into.flatMap((n, i) => (n ? [] : [i]))
  for (let done = 0; done < queue.length; done++) {
    const a = queue[done]
    for (const [f, b] of edges) if (f === a) { level[b] = Math.max(level[b], level[a] + 1); if (--into[b] === 0) queue.push(b) }
  }
  return queue.length === d.nodes.length ? level : null
}
