import type { Pt, SketchPart } from './sketch'

type Box = { x: number; y: number; w: number; h: number }
type Edge = { a: Pt; b: Pt; nx: number; ny: number; start: boolean; end: boolean }
const gap = 5 // includes the ink width and the wobble of a rough outline

function outline(part: SketchPart, scale: number): Pt[] {
  if (part.kind === 'text') return []
  if (part.kind === 'rect') {
    const { x, y, w, h } = part
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]
  }
  if (part.kind === 'circle') {
    const pts: Pt[] = Array.from({ length: 64 }, (_, i) => {
      const t = i * Math.PI / 32
      return [part.x + part.r * Math.cos(t), part.y + (part.ry ?? part.r) * Math.sin(t)]
    })
    return [...pts, pts[0]]
  }
  const pts = part.points.slice()
  const first = pts[0], last = pts.at(-1)!
  if (part.kind === 'arrow') {
    const prev = pts.at(-2)!
    const angle = Math.atan2(prev[1] - last[1], prev[0] - last[0])
    const length = Math.min(25 / scale, Math.hypot(prev[0] - last[0], prev[1] - last[1]) / 2)
    const wing = (a: number): Pt => [last[0] + length * Math.cos(a), last[1] + length * Math.sin(a)]
    return [...pts, wing(angle + .36), last, wing(angle - .36)]
  }
  if (part.closed && (first[0] !== last[0] || first[1] !== last[1])) pts.push(first)
  if (part.kind !== 'curve' || pts.length < 3) return pts
  // Sample the rounded line between its control points, including the bows
  // that a test against the straight chords alone would miss.
  const curve: Pt[] = [first]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 2] ?? first, b = pts[i - 1], c = pts[i], d = pts[i + 1] ?? last
    for (let j = 1; j <= 8; j++) {
      const t = j / 8, u = 1 - t
      const at = (k: number) => b[k] * u * u * (1 + 2 * t) + c[k] * t * t * (1 + 2 * u)
        + .5 * u * t * (u * (c[k] - a[k]) - t * (d[k] - b[k]))
      curve.push([at(0), at(1)])
    }
  }
  return curve
}

// Separating axes for a finite segment and a padded, axis-aligned label.
function touches({ x, y, w, h }: Box, { a, b, nx, ny }: Edge) {
  if (Math.max(a[0], b[0]) < x - gap || Math.min(a[0], b[0]) > x + w + gap ||
      Math.max(a[1], b[1]) < y - gap || Math.min(a[1], b[1]) > y + h + gap) return false
  const distance = (x + w / 2 - a[0]) * nx + (y + h / 2 - a[1]) * ny
  return Math.abs(distance) <= (w / 2 + gap) * Math.abs(nx) + (h / 2 + gap) * Math.abs(ny)
}

/** Work in final board units, shared by SVG paths, plain drawings and each step.
 * Only the label origins change. In particular leader targets stay fixed. */
export function placeLabels(parts: SketchPart[], labels: Box[], x: number, y: number, size: number) {
  if (!labels.length) return
  const scale = size / 100
  const paths = parts.map(part => outline(part, scale).map(([u, v]): Pt => [x + u * scale, y + v * scale]))
  const points = paths.flat()
  if (!points.length) return
  const mx = points.reduce((sum, p) => sum + p[0], 0) / points.length
  const my = points.reduce((sum, p) => sum + p[1], 0) / points.length
  const edges: Edge[] = []
  for (const pts of paths) {
    if (pts.length < 2) continue
    const closed = pts[0][0] === pts.at(-1)![0] && pts[0][1] === pts.at(-1)![1]
    const area = closed ? pts.slice(1).reduce((sum, p, i) => sum + pts[i][0] * p[1] - pts[i][1] * p[0], 0) : 0
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
      if (!length) continue
      // Winding gives the outside even on a concave polygon. For separate
      // sides, prefer the normal pointing away from the drawing centre.
      const sign = Math.sign(area || (a[0] - mx) * dy - (a[1] - my) * dx) || 1
      edges.push({ a, b, nx: sign * dy / length, ny: -sign * dx / length,
        start: !closed && i === 1, end: !closed && i === pts.length - 1 })
    }
  }
  for (const box of labels) {
    const hit = edges.find(edge => touches(box, edge))
    if (!hit || box.w > size || box.h > size) continue
    const { nx, ny, a, b } = hit
    const tryOffset = (dx: number, dy: number) => {
      const left = Math.min(x + size - box.w, Math.max(x, box.x + dx))
      const top = Math.min(y + size - box.h, Math.max(y, box.y + dy))
      if (labels.some(l => l !== box && left < l.x + l.w + gap && left + box.w + gap > l.x &&
          top < l.y + l.h + gap && top + box.h + gap > l.y)) return false
      const candidate = { ...box, x: left, y: top }
      if (edges.some(edge => touches(candidate, edge))) return false
      box.x = left
      box.y = top
      return true
    }
    // If just the end of a leader intrudes, keep its label beside that end.
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2
    const along = (cx - a[0]) * (b[0] - a[0]) + (cy - a[1]) * (b[1] - a[1])
    const end = hit.start && along <= 0 ? a : hit.end && along >= (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 ? b : null
    if (end) {
      const dx = cx - end[0], dy = cy - end[1]
      if (Math.abs(dx) / box.w > Math.abs(dy) / box.h
        ? tryOffset(Math.sign(dx) * (box.w / 2 + gap + 1) - dx, 0)
        : tryOffset(0, Math.sign(dy) * (box.h / 2 + gap + 1) - dy)) continue
    }
    let placed = false
    for (let d = 2; d <= Math.hypot(box.w, box.h) + 2 * gap + 4; d += 2) {
      if (tryOffset(nx * d, ny * d)) { placed = true; break }
    }
    // A neighbour or the frame may block the normal. Search nearby first,
    // keeping every other label (including ones not visited yet) reserved.
    for (let d = 4; !placed && d <= size; d += 4) {
      for (let k = -d; k <= d && !placed; k += 4) {
        placed = tryOffset(k, -d) || tryOffset(k, d) || tryOffset(-d, k) || tryOffset(d, k)
      }
    }
  }
}
