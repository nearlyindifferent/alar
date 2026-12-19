import { ball, dimension, fmt, link, model, only, part, path, type Color, type Example, type Point, type Request3d } from './parts'

const pi = Math.PI

/** Two solids stacked: a cone or a hemisphere on a cylinder. Volume and outside surface area worked out here. */
export function composite(input: Request3d): Example {
  only(input, 'kind', 'r', 'h', 'cone_h')
  const kind = input.kind ?? 'cone_on_cylinder'
  if (kind !== 'cone_on_cylinder' && kind !== 'hemisphere_on_cylinder') throw Error('Kind must be cone_on_cylinder or hemisphere_on_cylinder.')
  const r = dimension(input.r ?? 3), h = dimension(input.h ?? 6)
  const cone = kind === 'cone_on_cylinder'
  const ch = cone ? dimension(input.cone_h ?? 4) : r
  const scale = 8 / Math.max(2 * r, h + ch), R = r * scale, H = h * scale, C = ch * scale
  const y0 = -(H + C) / 2
  const m = model(cone ? 'Cone on a cylinder' : 'Hemisphere on a cylinder')
  m.parts.push(part('cylinder', [0, y0 + H / 2, 0], [R, H], 'blue'))
  if (cone) m.parts.push(part('cone', [0, y0 + H + C / 2, 0], [R, C], 'purple'))
  else for (const a of [0, 45, 90, 135]) {
    path(m, Array.from({ length: 13 }, (_, i): Point => {
      const t = i / 12 * pi
      return [R * Math.cos(t) * Math.cos(a * pi / 180), y0 + H + R * Math.sin(t), R * Math.cos(t) * Math.sin(a * pi / 180)]
    }), 'purple', .06)
  }
  const x = R + .6
  m.links.push(link([x, y0, 0], [x, y0 + H, 0], 'orange', .06))
  m.parts.push(ball([x, y0 + H / 2, 0], .11, 'orange', 'h = ' + h))
  if (cone) {
    m.links.push(link([x, y0 + H, 0], [x, y0 + H + C, 0], 'orange', .06))
    m.parts.push(ball([x, y0 + H + C / 2, 0], .11, 'orange', 'cone h = ' + ch))
  }
  m.links.push(link([0, y0 - .4, 0], [-R, y0 - .4, 0], 'orange', .06))
  m.parts.push(ball([-R / 2, y0 - .4, 0], .11, 'orange', 'r = ' + r))
  const vCyl = pi * r * r * h, vTop = cone ? pi * r * r * ch / 3 : 2 * pi * r ** 3 / 3
  const s = Math.hypot(r, ch)
  const aTop = cone ? pi * r * s : 2 * pi * r * r
  const V = vCyl + vTop, A = pi * r * r + 2 * pi * r * h + aTop
  m.title += ' · V ≈ ' + fmt(V) + ' · SA ≈ ' + fmt(A)
  return { model3d: m, text: 'Add the parts.\nVolume = πr²h + ' + (cone ? 'πr²h/3' : '2πr³/3') + ' ≈ ' + fmt(V) + ' cubic units.\nOutside surface = base πr² + side 2πrh + ' +
    (cone ? 'cone πrs (s ≈ ' + fmt(s) + ')' : 'dome 2πr²') + ' ≈ ' + fmt(A) + ' square units.\nThe circle where they join is inside, so it is not counted.' }
}

/** A cube net, half folded. open: 0 is a closed cube, 1 is flat. */
export function net(input: Request3d): Example {
  only(input, 'open')
  const open = input.open === undefined ? .55 : input.open
  if (typeof open !== 'number' || !(open >= 0 && open <= 1)) throw Error('Open must be from 0 to 1.')
  const th = (1 - open) * 90 // 0 flat, 90 closed
  const c = Math.cos(th * pi / 180), s = Math.sin(th * pi / 180)
  const S = 2.4, F = [S, .07, S]
  const m = model('Net of a cube · 6 square faces')
  const face = (at: Point, rotate: Point, color: Color, label = '') => m.parts.push(part('box', at, F, color, label, rotate))
  face([0, 0, 0], [0, 0, 0], 'blue', 'Base')
  face([S / 2 + c * S / 2, s * S / 2, 0], [0, 0, th], 'purple')
  face([-S / 2 - c * S / 2, s * S / 2, 0], [0, 0, -th], 'purple')
  face([0, s * S / 2, S / 2 + c * S / 2], [-th, 0, 0], 'green')
  face([0, s * S / 2, -S / 2 - c * S / 2], [th, 0, 0], 'green')
  // The lid hangs off the far edge of the right-hand side and turns twice as far.
  const far: Point = [S / 2 + c * S, s * S, 0]
  const c2 = Math.cos(2 * th * pi / 180), s2 = Math.sin(2 * th * pi / 180)
  face([far[0] + c2 * S / 2, far[1] + s2 * S / 2, 0], [0, 0, 2 * th], 'orange', 'Top')
  return { model3d: m, text: 'A cube has 6 square faces, 12 edges and 8 vertices.\nThis net folds up into a cube: each side swings up around an edge of the base, and the top closes the lid.' }
}

/** Planes of symmetry of a cuboid: 3, plus 2 for each pair of equal sides (a cube has 9). */
export function symmetry(input: Request3d): Example {
  only(input, 'l', 'w', 'h')
  const l = dimension(input.l ?? 6), w = dimension(input.w ?? 4), h = dimension(input.h ?? 3)
  const scale = 7 / Math.max(l, w, h), X = l * scale / 2, Y = h * scale / 2, Z = w * scale / 2
  const m = model('')
  const b: Point[] = [[-X, -Y, Z], [X, -Y, Z], [X, -Y, -Z], [-X, -Y, -Z]], t = b.map(([x, , z]): Point => [x, Y, z])
  for (const f of [b, t]) path(m, [...f, f[0]], 'black', .06)
  b.forEach((p, i) => m.links.push(link(p, t[i], 'black', .06)))
  // Each plane as its outline, so nine of them can still be read through each other.
  const planes: Point[][] = [
    [[0, -Y, -Z], [0, Y, -Z], [0, Y, Z], [0, -Y, Z]],
    [[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]],
    [[-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0]],
  ]
  const eq = (a: number, b2: number) => Math.abs(a - b2) < 1e-9
  // Diagonal planes through opposite edges exist only where the two sides across them are equal.
  if (eq(l, w)) for (const k of [1, -1]) planes.push([[-X, -Y, k * Z], [X, -Y, -k * Z], [X, Y, -k * Z], [-X, Y, k * Z]])
  if (eq(l, h)) for (const k of [1, -1]) planes.push([[-X, k * Y, -Z], [X, -k * Y, -Z], [X, -k * Y, Z], [-X, k * Y, Z]])
  if (eq(w, h)) for (const k of [1, -1]) planes.push([[-X, -Y, k * Z], [X, -Y, k * Z], [X, Y, -k * Z], [-X, Y, -k * Z]])
  const colours: Color[] = ['red', 'green', 'orange', 'purple', 'blue', 'yellow', 'red', 'green', 'orange']
  planes.forEach((q, i) => {
    path(m, [...q, q[0]], colours[i], .05)
    m.parts.push(ball(q[2], .14, colours[i], i === 0 ? planes.length + ' planes' : ''))
  })
  const cube = eq(l, w) && eq(w, h)
  m.title = (cube ? 'Cube' : 'Cuboid') + ' · ' + planes.length + ' planes of symmetry'
  return { model3d: m, text: 'A plane of symmetry cuts a solid into two mirror-image halves.\nThis ' + (cube ? 'cube' : 'cuboid') + ' has ' + planes.length + '.' +
    (cube ? '\n3 cut through the middles of faces and 6 cut diagonally through opposite edges.' : planes.length === 3 ? '\nWith three different side lengths there are only the 3 through the middles of the faces.' : '') }
}

export function maths2Request(q: string): Request3d | undefined {
  const s = q.toLowerCase()
  if (/\bnet\b/.test(s) && /\bcube\b/.test(s)) return { template: 'net' }
  if (/\bplanes? of symmetry\b/.test(s)) {
    if (/\bcube\b/.test(s)) return { template: 'symmetry', l: 4, w: 4, h: 4 }
    if (/\bsquare\b/.test(s)) return { template: 'symmetry', l: 4, w: 4, h: 7 }
    return { template: 'symmetry' }
  }
  const cone = /\bcone\b/.test(s) && /\bcylinder\b/.test(s), hemi = /\bhemisphere\b/.test(s) && /\bcylinder\b/.test(s)
  if (cone || hemi) {
    const n = (re: RegExp) => { const v = s.match(re)?.[1]; return v ? Number(v) : undefined }
    const r = n(/radius\s*(?:of|is|=)?\s*(\d+(?:\.\d+)?)/), h = n(/(?:cylinder|height)[^\d]{0,24}(\d+(?:\.\d+)?)/)
    return { template: 'composite', kind: cone ? 'cone_on_cylinder' : 'hemisphere_on_cylinder', ...(r ? { r } : {}), ...(h ? { h } : {}) }
  }
}
