import { mathExpr } from './mathExpr'
import type { Curve, Range3d, Surface } from './model3d'

type XYZ = [number, number, number]
const mix = (a: number, b: number, u: number) => a + (b - a) * u

function atHeight(a: XYZ, b: XYZ, z: number): XYZ {
  const u = (z - a[2]) / (b[2] - a[2])
  return [mix(a[0], b[0], u), mix(a[1], b[1], u), z]
}

// Clip the polygon at the actual crossing instead of flattening peaks or leaving a staircase.
function clip(face: XYZ[], z: number, sign: number, ink: number[]) {
  const inside: XYZ[] = [], cut: XYZ[] = []
  let a = face[face.length - 1]
  for (const b of face) {
    const keep = (b[2] - z) * sign >= 0
    if (keep !== ((a[2] - z) * sign >= 0)) {
      const p = atHeight(a, b, z)
      inside.push(p)
      cut.push(p)
    }
    if (keep) inside.push(b)
    a = b
  }
  if (cut.length === 2) ink.push(...cut[0], ...cut[1])
  return inside
}

export function sampleSurface(surface: Surface, [lo, hi]: Range3d) {
  const triangles: number[] = [], ink: number[] = []
  const f = mathExpr(surface.z, 'xy')
  const x0 = Math.max(lo, surface.x[0]), x1 = Math.min(hi, surface.x[1])
  const y0 = Math.max(lo, surface.y[0]), y1 = Math.min(hi, surface.y[1])
  if (!f || x0 >= x1 || y0 >= y1) return { triangles, ink }
  const n = 64
  const grid = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): XYZ => {
    const x = mix(x0, x1, i / n), y = mix(y0, y1, j / n)
    return [x, y, f(x, y, 0)]
  }))
  function line(a: XYZ, b: XYZ) {
    if (a[2] > b[2]) [a, b] = [b, a]
    if (b[2] < lo || a[2] > hi) return
    ink.push(...(a[2] < lo ? atHeight(a, b, lo) : a), ...(b[2] > hi ? atHeight(a, b, hi) : b))
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i]
    const min = Math.min(a[2], b[2], c[2], d[2]), max = Math.max(a[2], b[2], c[2], d[2])
    if (!Number.isFinite(max - min) || min > hi || max < lo) continue
    // Opposite extremes can straddle a pole between samples. A steep plane still has a linear midpoint.
    if (min < lo && max > hi) {
      const mid = f((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0)
      if (!Number.isFinite(mid) || Math.abs(mid - (min + max) / 2) > hi - lo) continue
    }
    let face = [a, b, c, d]
    if (min < lo) face = clip(face, lo, 1, ink)
    if (max > hi) face = clip(face, hi, -1, ink)
    for (let k = 2; k < face.length; k++) triangles.push(...face[0], ...face[k - 1], ...face[k])
    if (i % 4 === 0) line(a, d)
    if (j % 4 === 0) line(a, b)
    if (i === n - 1) line(b, c)
    if (j === n - 1) line(d, c)
  }
  return { triangles, ink }
}

export function sampleCurve(curve: Curve, [lo, hi]: Range3d) {
  const paths: XYZ[][] = []
  const fx = mathExpr(curve.x, 't'), fy = mathExpr(curve.y, 't'), fz = mathExpr(curve.z, 't')
  if (!fx || !fy || !fz) return paths
  let path: XYZ[] = []
  for (let i = 0; i <= 512; i++) {
    const t = mix(curve.t[0], curve.t[1], i / 512)
    const p: XYZ = [fx(0, 0, t), fy(0, 0, t), fz(0, 0, t)]
    const last = path.at(-1)
    const distance = last ? Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) : 0
    const valid = p.every(v => v >= lo && v <= hi)
    if (!valid || distance > (hi - lo) / 3) {
      if (path.length > 1) paths.push(path)
      path = []
    }
    if (valid && (!path.length || distance > 1e-9)) path.push(p)
  }
  if (path.length > 1) paths.push(path)
  return paths
}
