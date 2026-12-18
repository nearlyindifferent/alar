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
export type Model3d = { title: string; parts: Part[]; links: Link[] }

export function wants3d(question: string) {
  return /\b(3[ -]?d|three[ -]dimensional|holograms?|holographic|rotate|rotatable)\b/i.test(question)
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

/** Size is [radius], [width,height,depth], [radius,height] or [ring radius,tube radius]. */
export function cleanModel3d(raw: unknown): Model3d | undefined {
  try {
    const input = raw as Partial<Model3d> | null
    if (!Array.isArray(input?.parts)) return
    const parts: Part[] = [], links: Link[] = []
    for (const p of input.parts) {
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
    if (!parts.length) return
    for (const link of Array.isArray(input.links) ? input.links : []) {
      const from = point(link?.from), to = point(link?.to)
      if (!from || !to || from.every((x, i) => x === to[i])) continue
      links.push({ from, to, color: color(link.color, 'grey'), radius: Number.isFinite(link.radius) ? clamp(link.radius, .03, 2) : .14 })
      if (links.length === 120) break
    }
    return { title: name(input.title, 64) || '3D model', parts, links }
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
