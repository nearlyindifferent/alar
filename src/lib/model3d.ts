import { mathExpr } from './mathExpr'

export const colors3d = {
  blue: '#1d3fe0', black: '#1e1e1e', red: '#e03131', green: '#2f9e44', orange: '#f08c00',
  purple: '#7048e8', grey: '#adb5bd', white: '#ffffff', yellow: '#fab005',
}
const dimensions = { sphere: 1, box: 3, cylinder: 2, cone: 2, torus: 2, capsule: 2 }
type Color = keyof typeof colors3d
type Shape = keyof typeof dimensions
type Point = [number, number, number]
type Part = { shape: Shape; at: Point; size: number[]; rotate: Point; color: Color; label: string }
type Link = { from: Point; to: Point; color: Color; radius: number }
export type Range3d = [number, number]
export type Surface = { z: string; x: Range3d; y: Range3d; color: Color }
export type Curve = { x: string; y: string; z: string; t: Range3d; color: Color }
export type Model3d = {
  title: string; parts: Part[]; links: Link[]
  axes?: true | { range: Range3d }
  surfaces?: Surface[]
  curves?: Curve[]
  vectors?: { from: Point; to: Point; color: Color; label: string }[]
  points?: { at: Point; label: string }[]
}

export function wants3d(question: string) {
  return /\b(3[ -]?d|three[ -]dimension(?:al|s)|holograms?|holographic|rotat\w*\s+(?:a|an|the)\s+(?:cube|cuboid|cylinder|cone|sphere|pyramid|prism|model|molecule)|paraboloids?|saddles?|helix|(?<!inclined\s)planes?(?!\s+mirrors?)|surfaces?(?!\s+(?:area|tension|temperature)))\b|\b(?:plot|graph|draw)\s+z\s*=/i.test(question)
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const name = (s: unknown, length: number) => typeof s === 'string'
  ? s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F]/gu, '').replace(/—/g, ', ').replace(/\s+/g, ' ').trim().slice(0, length)
  : ''
const color = (c: unknown, fallback: Color): Color =>
  typeof c === 'string' && Object.hasOwn(colors3d, c) ? c as Color : fallback

function point(raw: unknown, limit = 10): Point | undefined {
  if (!Array.isArray(raw) || raw.length !== 3) return
  const [x, y, z] = raw
  if ([x, y, z].every(Number.isFinite)) return [clamp(x, -limit, limit), clamp(y, -limit, limit), clamp(z, -limit, limit)]
}

function range(raw: unknown, limit = 10): Range3d | undefined {
  if (!Array.isArray(raw) || raw.length !== 2 || !Number.isFinite(raw[0]) || !Number.isFinite(raw[1])) return
  const lo = Math.max(raw[0], -limit), hi = Math.min(raw[1], limit)
  if (hi - lo >= .001) return [lo, hi]
}

function cleanPlots(input: Partial<Model3d>) {
  const plots: Partial<Model3d> = {}
  if (input.axes === true) plots.axes = true
  else {
    const bounds = range(input.axes?.range)
    if (bounds) plots.axes = { range: bounds }
  }
  const bounds: Range3d = plots.axes && plots.axes !== true ? plots.axes.range : [-5, 5]
  const surfaces: Surface[] = [], curves: Curve[] = []
  const vectors: NonNullable<Model3d['vectors']> = [], points: NonNullable<Model3d['points']> = []
  for (const s of Array.isArray(input.surfaces) ? input.surfaces : []) {
    const x = s?.x === undefined ? bounds : range(s.x), y = s?.y === undefined ? bounds : range(s.y)
    if (!x || !y || !mathExpr(s?.z, 'xy')) continue
    surfaces.push({ z: s.z.trim(), x, y, color: color(s.color, 'blue') })
    if (surfaces.length === 3) break
  }
  for (const c of Array.isArray(input.curves) ? input.curves : []) {
    const t = range(c?.t, 1000)
    if (!t || ![c.x, c.y, c.z].every(expr => mathExpr(expr, 't'))) continue
    curves.push({ x: c.x.trim(), y: c.y.trim(), z: c.z.trim(), t, color: color(c.color, 'blue') })
    if (curves.length === 4) break
  }
  for (const v of Array.isArray(input.vectors) ? input.vectors : []) {
    const from = point(v?.from), to = point(v?.to)
    if (!from || !to || from.every((n, i) => n === to[i])) continue
    vectors.push({ from, to, label: name(v.label, 24), color: color(v.color, 'red') })
    if (vectors.length === 8) break
  }
  for (const p of Array.isArray(input.points) ? input.points : []) {
    const at = point(p?.at)
    if (at) points.push({ at, label: name(p.label, 24) })
    if (points.length === 20) break
  }
  if (surfaces.length) plots.surfaces = surfaces
  if (curves.length) plots.curves = curves
  if (vectors.length) plots.vectors = vectors
  if (points.length) plots.points = points
  return plots
}

/** Size is [radius], [width,height,depth], [radius,height] or [ring radius,tube radius]. */
export function cleanModel3d(raw: unknown): Model3d | undefined {
  try {
    const input = raw as Partial<Model3d> | null
    if (!input || typeof input !== 'object') return
    const plots = cleanPlots(input)
    const parts: Part[] = [], links: Link[] = []
    for (const p of Array.isArray(input.parts) ? input.parts : []) {
      if (typeof p?.shape !== 'string' || !Object.hasOwn(dimensions, p.shape)) continue
      const at = point(p.at)
      const n = dimensions[p.shape]
      if (!at || !Array.isArray(p.size) || p.size.length < n) continue
      const size = Array.from({ length: n }, (_, i) => p.size[i])
      if (!size.every(x => Number.isFinite(x) && x > 0)) continue
      parts.push({
        shape: p.shape, at, size: size.map(x => clamp(x, .05, 10)),
        rotate: point(p.rotate, 360) ?? [0, 0, 0], color: color(p.color, 'blue'), label: name(p.label, 32),
      })
      if (parts.length === 80) break
    }
    if (!parts.length && !plots.surfaces && !plots.curves && !plots.vectors && !plots.points &&
      (!plots.axes || input.surfaces || input.curves || input.vectors || input.points)) return
    for (const link of Array.isArray(input.links) ? input.links : []) {
      const from = point(link?.from), to = point(link?.to)
      if (!from || !to || from.every((x, i) => x === to[i])) continue
      links.push({ from, to, color: color(link.color, 'grey'), radius: Number.isFinite(link.radius) ? clamp(link.radius, .03, 2) : .14 })
      if (links.length === 120) break
    }
    return { title: name(input.title, 64) || '3D model', parts, links, ...plots }
  } catch {
    return undefined
  }
}

function atom(at: Point, radius: number, color: Color, label = ''): Part {
  return { shape: 'sphere', at, color, label, size: [radius], rotate: [0, 0, 0] }
}
function bond(from: Point, to: Point, color: Color = 'grey'): Link {
  return { from, to, color, radius: .16 }
}

/** Local teaching examples, only used when a 3D request cannot reach the brain. */
export function offline3d(question: string): { text: string; model3d: Model3d } | undefined {
  if (!wants3d(question)) return
  const q = question.normalize('NFKC')
  const origin: Point = [0, 0, 0]
  const formula = question.toLowerCase().replace(/²/g, '^2').replace(/[\s*×]/g, '').replace(/−/g, '-')
  const equation = formula.split('z=')[1]?.replace(/(?:in3d)?[?.!]*$/, '')
  const saddle = equation === undefined ? /\bsaddle\b/i.test(q) : equation === 'x^2-y^2'
  const bowl = equation === undefined ? /\bparaboloid\b/i.test(q) : equation === 'x^2+y^2'
  const wave = equation === undefined ? /\bwaves?\b/i.test(q) : equation === 'sin(x)cos(y)'
  if (saddle || bowl || wave) {
    const z = saddle ? 'x^2 - y^2' : bowl ? 'x^2 + y^2' : 'sin(x) cos(y)'
    const title = saddle ? 'Saddle · z = x² − y²' : bowl ? 'Paraboloid · z = x² + y²' : 'Wave · z = sin(x) cos(y)'
    const text = saddle ? 'The saddle rises along x and falls along y. The origin is neither a peak nor a valley.'
      : bowl ? 'The lowest point is (0, 0, 0). Slice the bowl horizontally above it and you get a circle.'
        : 'The surface rises to 1 and dips to −1. Along y = 0, the cross-section is z = sin(x).'
    const domain: Range3d = saddle ? [-1.5, 1.5] : bowl ? [-1.8, 1.8] : [-4, 4]
    return { text, model3d: { title, parts: [], links: [], axes: { range: saddle ? [-2.5, 2.5] : bowl ? [-2, 3] : [-4, 4] },
      surfaces: [{ z, x: domain, y: domain, color: saddle ? 'blue' : bowl ? 'purple' : 'green' }] } }
  }
  if (/\bhelix\b/i.test(q) && !/\b(dna|double helix)\b/i.test(q)) {
    return { text: 'The helix circles the z-axis at radius 2. Each full turn raises z by π/2.',
      model3d: { title: 'Helix · (2 cos t, 2 sin t, t/4)', parts: [], links: [], axes: { range: [-3, 3] },
        curves: [{ x: '2cos(t)', y: '2sin(t)', z: 't/4', t: [-3 * Math.PI, 3 * Math.PI], color: 'blue' }] } }
  }
  const water = /\b(water|h2o)\b/i.test(q)
  if (water || /\b(methane|ch4)\b/i.test(q)) {
    const half = 104.5 * Math.PI / 360
    const x = 3.6 * Math.sin(half), y = 3.6 * Math.cos(half)
    // Alternate corners of a cube give the four vertices of a regular tetrahedron.
    const tips: Point[] = water ? [[-x, y, 0], [x, y, 0]] : [[2, 2, 2], [-2, -2, 2], [-2, 2, -2], [2, -2, -2]]
    return {
      text: water ? 'Water (H₂O) is bent. The two O-H bonds meet at about 104.5°.'
        : 'Methane (CH₄) is tetrahedral. Its four C-H bonds point towards the corners of a tetrahedron, about 109.5° apart.',
      model3d: {
        title: water ? 'Water · H₂O' : 'Methane · CH₄',
        parts: [water ? atom(origin, 1.36, 'red', 'Oxygen') : atom(origin, 1.36, 'black', 'Carbon'),
          ...tips.map(p => atom(p, .86, 'white', 'Hydrogen'))],
        links: tips.map(p => bond(origin, p)),
      },
    }
  }
  if (/\b(dna|double helix)\b/i.test(q)) {
    const parts: Part[] = [], links: Link[] = []
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5
      const x = 2.35 * Math.cos(a), z = -2.35 * Math.sin(a), y = (i - 4.5) * 1.25
      const left: Point = [x, y, z], right: Point = [-x, y, -z]
      if (i) links.push(bond(parts.at(-2)!.at, left, 'blue'), bond(parts.at(-1)!.at, right, 'purple'))
      parts.push(atom(left, .38, 'blue', i === 9 ? 'Backbone' : ''), atom(right, .38, 'purple'))
      const pair = ['AT', 'CG', 'GC', 'AT', 'TA', 'GC', 'CG', 'TA', 'AT', 'GC'][i]
      const bases: Record<string, Color> = { A: 'green', T: 'red', C: 'orange', G: 'yellow' }
      links.push(bond(left, [0, y, 0], bases[pair[0]]), bond(right, [0, y, 0], bases[pair[1]]))
    }
    return { text: 'DNA twists into a double helix. Each rung is a pair of bases. A pairs with T, and C pairs with G.',
      model3d: { title: 'DNA double helix', parts, links } }
  }
}
