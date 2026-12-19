import { handWidth, plainMaths } from '../anim/boardHand'
import type { Diagram } from './blob'
import { placeLabels } from './sketchLabels'
/** Blob drawing by hand: the AI describes a picture in a 0-100 box (x right, y down), and we turn it into
 * hand-drawn board elements. Pictures are for things boxes and arrows cannot show: a graph of y = x^2, a
 * triangle with its angles, a cell, a circuit, a heart. */

export type Pt = [number, number]
export type SketchPart =
  | { kind: 'line' | 'curve'; points: Pt[]; closed?: boolean; color?: string; fill?: boolean }
  | { kind: 'arrow'; points: Pt[]; color?: string }
  | { kind: 'circle'; x: number; y: number; r: number; ry?: number; color?: string; fill?: boolean }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; color?: string; fill?: boolean }
  | { kind: 'text'; x: number; y: number; text: string; color?: string; anchor?: 'middle' | 'end' }
export interface StepScene { caption: string; parts: SketchPart[] }
export interface Drawing { parts: SketchPart[]; steps?: StepScene[]; size?: number } // size: px on the board for the 0-100 box (labelled svg diagrams get more room)

export const INKS: Record<string, string> = { blue: '#1d3fe0', black: '#1e1e1e', red: '#e03131', green: '#2f9e44', orange: '#f08c00', purple: '#7048e8' }
// Filled shapes get a flat pale wash of their ink (Excalidraw's own light shades), so outlines and labels stay readable
// and a shape inside another one still shows. Hachure lines were unreadable on cells and other nested pictures.
export const TINTS: Record<string, string> = { blue: '#a5d8ff', black: '#dee2e6', red: '#ffc9c9', green: '#b2f2bb', orange: '#ffd8a8', purple: '#d0bfff' }
const INK_HEX: Record<string, string> = Object.fromEntries(Object.entries(INKS).map(([k, v]) => [v.toLowerCase(), k]))
const MAX_PARTS = 50
const MAX_POINTS = 60
const MIN_STEPS = 2
const MAX_STEPS = 6
const MAX_CAPTION = 60
const MAX_STEP_PARTS = 120
const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(-10, Math.min(110, n)) : null)
const pt = (p: unknown): Pt | null => {
  if (!Array.isArray(p)) return null
  const x = num(p[0]), y = num(p[1])
  return x === null || y === null ? null : [x, y]
}

function cleanParts(parts: unknown, limit = MAX_PARTS): SketchPart[] {
  if (!Array.isArray(parts)) return []
  const out: SketchPart[] = []
  for (const raw of parts.slice(0, limit)) {
    if (!raw || typeof raw !== 'object') continue
    const p = { ...(raw as Record<string, unknown>) }
    const k = typeof p.kind === 'string' ? p.kind.toLowerCase() : typeof p.type === 'string' ? (p.type as string).toLowerCase() : ''
    p.kind = k === 'polygon' ? 'line' : k === 'polyline' || k === 'path' ? 'line' : k === 'ellipse' || k === 'dot' || k === 'point' ? 'circle'
      : k === 'rectangle' || k === 'box' || k === 'square' ? 'rect' : k === 'label' ? 'text' : k
    if (k === 'polygon' && p.closed === undefined) p.closed = true
    if (k === 'ellipse' && p.r === undefined) { p.r = p.rx; p.ry = p.ry ?? p.rx }
    if ((k === 'dot' || k === 'point') && p.r === undefined) { p.r = 1.5; p.fill = true }
    const color = typeof p.color === 'string' && Object.hasOwn(INKS, p.color) ? p.color : undefined
    if (p.kind === 'arrow') {
      const points = (Array.isArray(p.points) ? p.points : []).slice(0, MAX_POINTS).map(pt).filter((x): x is Pt => !!x)
      if (points.length >= 2) out.push({ kind: 'arrow', points, color })
    } else if (p.kind === 'line' || p.kind === 'curve') {
      const points = (Array.isArray(p.points) ? p.points : []).slice(0, MAX_POINTS).map(pt).filter((x): x is Pt => !!x)
      const closed = p.closed === true
      const fill = closed && p.fill === true && points.length >= 3
      if (points.length >= 2) out.push({ kind: p.kind, points, closed, ...(fill ? { fill: true } : {}), color })
    } else if (p.kind === 'circle') {
      const x = num(p.x), y = num(p.y), r = num(p.r), ry = num(p.ry)
      if (x !== null && y !== null && r !== null && r > 0) out.push({ kind: 'circle', x, y, r, ...(ry && ry > 0 ? { ry } : {}), ...(p.fill === true ? { fill: true } : {}), color })
    } else if (p.kind === 'rect') {
      const x = num(p.x), y = num(p.y), w = num(p.w), h = num(p.h)
      if (x !== null && y !== null && w && h && w > 0 && h > 0) out.push({ kind: 'rect', x, y, w, h, ...(p.fill === true ? { fill: true } : {}), color })
    } else if (p.kind === 'text' && typeof p.text === 'string' && p.text.trim()) {
      const x = num(p.x), y = num(p.y)
      if (x !== null && y !== null) out.push({ kind: 'text', x, y, text: p.text.trim().slice(0, 40), color })
    }
  }
  return out
}

/** Keep only well-formed parts (or step scenes), clamped to the box, so a bad reply can never break the board. */
export function cleanDrawing(d: unknown): Drawing | undefined {
  if (!d || typeof d !== 'object') return undefined
  const obj = d as Record<string, unknown>
  if (Array.isArray(obj.steps)) {
    const steps: StepScene[] = []
    let left = MAX_STEP_PARTS
    for (const raw of obj.steps) {
      if (steps.length >= MAX_STEPS || left <= 0) break
      if (!raw || typeof raw !== 'object') continue
      const s = raw as Record<string, unknown>
      const parts = cleanParts(s.parts, Math.min(MAX_PARTS, left))
      if (!parts.length) continue
      const caption = typeof s.caption === 'string' ? s.caption.trim().slice(0, MAX_CAPTION) : ''
      steps.push({ caption, parts })
      left -= parts.length
    }
    if (steps.length >= MIN_STEPS) return { parts: [], steps }
    if (steps.length === 1) return { parts: steps[0].parts }
  }
  const out = cleanParts(obj.parts, MAX_PARTS)
  return out.length ? { parts: out } : undefined
}

const samePt = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1]

function partsSkeleton(parts: SketchPart[], x: number, y: number, size: number): Record<string, unknown>[] {
  const s = size / 100
  const X = (v: number) => x + v * s, Y = (v: number) => y + v * s
  const ink = (c?: string) => INKS[c ?? 'blue']
  const base = (c?: string, fill?: boolean, dot?: boolean) => ({
    strokeColor: ink(c), strokeWidth: 2, roughness: 1,
    ...(fill ? { backgroundColor: dot ? ink(c) : TINTS[c ?? 'blue'], fillStyle: 'solid' } : {}),
  })
  const labels = parts.flatMap(p => {
    if (p.kind !== 'text') return []
    const text = plainMaths(p.text).replace(/\(\s*,\s*\)/g, '(?, ?)') // never an empty point label
    const lines = text.split('\n')
    const w = Math.max(...lines.map(line => typeof document !== 'undefined' && typeof document.createElement === 'function'
      ? handWidth(line, 16) : line.length * 8.6))
    const left = X(p.x) - (p.anchor === 'end' ? w : p.anchor === 'middle' ? w / 2 : 0)
    return [{ x: left, y: Y(p.y) - 10, w, h: 20 * lines.length, text }]
  })
  placeLabels(parts, labels, x, y, size)
  let label = 0
  return parts.map((p) => {
    if (p.kind === 'text') {
      const { x, y, text } = labels[label++]
      return { type: 'text', x, y, text, fontSize: 16, strokeColor: ink(p.color) }
    }
    if (p.kind === 'circle') { const ry = p.ry ?? p.r; return { type: 'ellipse', x: X(p.x - p.r), y: Y(p.y - ry), width: 2 * p.r * s, height: 2 * ry * s, ...base(p.color, p.fill, p.r <= 2.5) } }
    if (p.kind === 'rect') return { type: 'rectangle', x: X(p.x), y: Y(p.y), width: p.w * s, height: p.h * s, ...base(p.color, p.fill) }
    const closed = p.kind !== 'arrow' && p.closed === true
    const pts = closed && !samePt(p.points[0], p.points[p.points.length - 1]) ? [...p.points, p.points[0]] : p.points
    const [ox, oy] = pts[0]
    return {
      type: p.kind === 'arrow' ? 'arrow' : 'line', x: X(ox), y: Y(oy),
      points: pts.map(([px, py]) => [(px - ox) * s, (py - oy) * s]),
      ...(p.kind === 'curve' ? { roundness: { type: 2 } } : {}),
      ...base(p.color, closed && p.fill),
    }
  })
}

function wrapCaption(text: string, max: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of text.split(/\s+/)) {
    if (!w) continue
    if (cur && cur.length + 1 + w.length > max) { out.push(cur); cur = w }
    else cur = cur ? `${cur} ${w}` : w
  }
  return cur ? [...out, cur] : []
}

/** Board element skeletons for a drawing (or step-by-step scenes in reading order), top-left at (x, y). */
export function drawingSkeleton(d: Drawing, x: number, y: number, size = 380): Record<string, unknown>[] {
  if (!d.steps?.length) return partsSkeleton(d.parts, x, y, size)
  const steps = d.steps
  const perRow = 3
  const cell = Math.min(size, 240)
  const gap = Math.round(cell * 0.3)
  const capMax = Math.max(16, Math.round(cell / 10))
  const caps = steps.map((st) => wrapCaption(plainMaths(st.caption), capMax))
  const row0Lines = Math.max(1, ...caps.slice(0, perRow).map((ls) => ls.length))
  const capTop = cell + 14
  const gutterTop = capTop + row0Lines * 22 + 10
  const rowStep = gutterTop + 46
  const at = (i: number) => ({ sx: x + (i % perRow) * (cell + gap), sy: y + Math.floor(i / perRow) * rowStep })
  const out: Record<string, unknown>[] = []
  steps.forEach((st, i) => {
    const { sx, sy } = at(i)
    out.push(...partsSkeleton(st.parts, sx, sy, cell))
    const lines = caps[i]
    if (lines.length) {
      const widest = Math.max(...lines.map((l) => (typeof document !== 'undefined' ? handWidth(l, 16) : l.length * 7.2)))
      out.push({
        type: 'text',
        x: sx + Math.max(0, (cell - widest) / 2),
        y: sy + capTop,
        text: lines.join('\n'),
        fontSize: 16,
        textAlign: 'center',
        strokeColor: INKS.black,
      })
    }
    if (i < steps.length - 1) {
      if (Math.floor(i / perRow) === Math.floor((i + 1) / perRow)) {
        const pad = Math.min(12, Math.floor(gap / 4))
        out.push({
          type: 'arrow',
          x: sx + cell + pad,
          y: sy + cell / 2,
          points: [[0, 0], [gap - 2 * pad, 0]],
          strokeColor: INKS.black,
          strokeWidth: 2,
          roughness: 1,
        })
      } else {
        const next = at(i + 1)
        const fromX = sx + cell / 2
        const dx = next.sx + cell / 2 - fromX
        out.push({
          type: 'arrow',
          x: fromX,
          y: sy + gutterTop,
          points: [[0, 0], [0, 18], [dx, 18], [dx, rowStep - gutterTop - 8]],
          strokeColor: INKS.black,
          strokeWidth: 2,
          roughness: 1,
        })
      }
    }
  })
  return out
}

// Blob can also draw real things (a plant cell, the heart, a circuit) as SVG, which AI writes far better than raw points.
// Each SVG shape becomes a hand-drawn line on the board, so the pen can trace it and the student can edit it.
const NS = 'http://www.w3.org/2000/svg'
const SHAPES = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'text'])
const ATTRS = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points', 'transform', 'stroke', 'fill', 'font-size', 'text-anchor']
const HUES: [number, string][] = [[228, 'blue'], [0, 'red'], [360, 'red'], [130, 'green'], [34, 'orange'], [55, 'orange'], [270, 'purple'], [300, 'purple']]

/** Nearest of our inks for any CSS colour: dark greys and black become black, white/transparent ignored, everything else by hue. */
function inkFor(css: string): string | undefined {
  const raw = css.trim().toLowerCase()
  if (!raw || raw === 'none' || raw === 'transparent') return undefined
  if (Object.hasOwn(INKS, raw)) return raw
  if (Object.hasOwn(INK_HEX, raw)) return INK_HEX[raw]
  const m = raw.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (!m || (m[4] !== undefined && +m[4] === 0)) return undefined
  const [r, g, b] = [+m[1] / 255, +m[2] / 255, +m[3] / 255]
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  if (max - min < 0.15) return max > 0.75 ? undefined : 'black'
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
  const rootFill = root.getAttribute('fill')
  svg.setAttribute('fill', rootFill && !/url|\(\s*javascript/i.test(rootFill) ? rootFill : 'none')
  const rootStroke = root.getAttribute('stroke')
  if (rootStroke && !/url|\(\s*javascript/i.test(rootStroke)) svg.setAttribute('stroke', rootStroke)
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
    let budget = 9000 // points in all, so a huge reply can't stall the board
    for (const el of Array.from(svg.querySelectorAll<SVGGraphicsElement>('path, circle, ellipse, rect, line, polyline, polygon, text'))) {
      if (parts.length >= 260 || budget <= 0) break
      const ctm = el.getCTM()
      if (!ctm) continue
      const at = (x: number, y: number): Pt => { const p = new DOMPoint(x, y).matrixTransform(ctm); return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10] }
      const style = getComputedStyle(el)
      const strokeColor = inkFor(style.stroke)
      const fillColor = inkFor(style.fill)
      if (el.localName === 'text') {
        const text = el.textContent ?? ''
        const x = parseFloat(el.getAttribute('x') ?? '0'), y = parseFloat(el.getAttribute('y') ?? '0')
        const anchor = style.textAnchor === 'end' ? 'end' : style.textAnchor === 'middle' ? 'middle' : undefined
        if (text) parts.push({ kind: 'text', ...(([px, py]) => ({ x: px, y: py }))(at(x, y)), text, color: strokeColor ?? fillColor, ...(anchor ? { anchor } : {}) })
        continue
      }
      if (!strokeColor && !fillColor) continue
      const open = el.localName === 'line' || el.localName === 'polyline'
      const filled = !open && !!fillColor
      const color = filled ? fillColor : strokeColor
      let runs: Pt[][]
      if (el.localName === 'line') {
        const l = el as SVGLineElement
        runs = [[at(l.x1.baseVal.value, l.y1.baseVal.value), at(l.x2.baseVal.value, l.y2.baseVal.value)]]
      } else if (el.localName === 'rect' && !(((el as SVGRectElement).rx?.baseVal.value ?? 0) > 0)) { // a rounded rect walks its outline below
        const r = el as SVGRectElement
        const { x, y, width: w, height: h } = { x: r.x.baseVal.value, y: r.y.baseVal.value, width: r.width.baseVal.value, height: r.height.baseVal.value }
        runs = [[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]]
      } else if (el.localName === 'polyline' || el.localName === 'polygon') {
        const pl = el as SVGPolylineElement | SVGPolygonElement
        const pts = Array.from(pl.points).map((p) => at(p.x, p.y))
        runs = [el.localName === 'polygon' && pts.length ? [...pts, pts[0]] : pts]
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
      for (const points of runs) if (points.length >= 2) {
        const fill = filled && points.length >= 3
        parts.push({ kind: 'line', points, ...(fill ? { closed: true, fill: true } : {}), color })
        budget -= points.length
      }
    }
    return parts.length ? { parts, size: 470 } : undefined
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
