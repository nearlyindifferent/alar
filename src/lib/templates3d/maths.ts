import { add, ball, dimension, fmt, link, model, only, part, path, rad, type Example, type Point, type Request3d } from './parts'

const shapes = {
  cuboid: 'Cuboid', cylinder: 'Cylinder', cone: 'Cone', sphere: 'Sphere', hemisphere: 'Hemisphere',
  square_pyramid: 'Square pyramid', triangular_pyramid: 'Triangular pyramid', triangular_prism: 'Triangular prism',
  angle_with_plane: 'Angle with base',
}
type Shape = keyof typeof shapes
const fields: Record<Shape, string[]> = {
  cuboid: ['l', 'w', 'h'], cylinder: ['r', 'h'], cone: ['r', 'h'], sphere: ['r'], hemisphere: ['r'],
  square_pyramid: ['a', 'h'], triangular_pyramid: ['a', 'h'], triangular_prism: ['l', 'w', 'h'],
  angle_with_plane: ['l', 'w', 'h'],
}

export function solid(input: Request3d): Example {
  const raw = input.template === 'angle_with_plane' ? 'angle_with_plane' : input.shape
  if (typeof raw !== 'string' || !Object.hasOwn(shapes, raw)) throw Error('Unknown solid.')
  const shape = raw as Shape
  only(input, ...(input.template === 'solid' ? ['shape'] : []), ...fields[shape])
  const values = fields[shape].map(k => dimension(input[k]))
  const m = model(shapes[shape])
  const marker = (at: Point, label: string) => m.parts.push(ball(at, .115, 'orange', label))
  function measure(a: Point, b: Point, label: string) {
    m.links.push(link(a, b, 'orange', .069))
    marker(add(a, add(b, a, -1), .5), label)
  }
  function result(vFormula: string, volume: number, aFormula: string, area: number, detail = '') {
    const v = vFormula + ' ≈ ' + fmt(volume), a = aFormula + ' ≈ ' + fmt(area)
    const text = [m.title + '.', detail, 'Volume = ' + v + ' cubic units.', 'Surface area = ' + a + ' square units.'].filter(Boolean).join('\n')
    m.title += ' · V=' + v.replaceAll(' ', '') + ' · SA=' + a.replaceAll(' ', '')
    return { model3d: m, text }
  }

  // Uniformly scale the drawing only. All labels and calculations use the original measurements.
  const pi = Math.PI
  if (shape === 'cone' || shape === 'cylinder') {
    const [r, h] = values, scale = 8 / Math.max(2 * r, h), R = r * scale, H = h * scale / 2
    m.parts.push(part(shape, [0, 0, 0], [R, 2 * H], 'blue'))
    // An external height gauge and a radius just clear of the opaque circular face.
    const x = R + .55
    measure([x, -H, 0], [x, H, 0], 'h = ' + h)
    for (const y of [-H, H]) m.links.push(link([x - .22, y, 0], [x + .22, y, 0], 'orange', .06))
    const y = shape === 'cone' ? -H - .65 : H + .18
    measure([0, y, 0], [-R, y, 0], 'r = ' + r)
    for (const u of [0, -R]) m.parts.push(ball([u, y, 0], .12, 'orange'))
    if (shape === 'cylinder') return result('πr²h', pi * r * r * h, '2πr(r+h)', 2 * pi * r * (r + h))
    const s = Math.hypot(r, h)
    return result('πr²h/3', pi * r * r * h / 3, 'πr(r+s)', pi * r * (r + s), 'Slant height s = √(r² + h²) ≈ ' + fmt(s) + '.')
  }
  if (shape === 'sphere' || shape === 'hemisphere') {
    const [r] = values, whole = shape === 'sphere'
    // Great circles and meridians leave the centre and the radius visible from either side.
    for (const degrees of whole ? [0, 60, 120] : [0, 30, 60, 90, 120, 150]) {
      if (whole) m.parts.push(part('torus', [0, 0, 0], [4, .055], 'blue', '', [0, degrees, 0]))
      else path(m, Array.from({ length: 19 }, (_, i): Point => {
        const x = 4 * Math.cos(i * pi / 18)
        return [x * Math.cos(degrees * rad), 4 * Math.sin(i * pi / 18), x * Math.sin(degrees * rad)]
      }), 'blue')
    }
    m.parts.push(part('torus', [0, 0, 0], [4, .09], 'blue', '', [90, 0, 0]))
    if (!whole) {
      for (const a of [pi / 6, pi / 3]) m.parts.push(part('torus', [0, 4 * Math.sin(a), 0], [4 * Math.cos(a), .05], 'blue', '', [90, 0, 0]))
    }
    measure([0, 0, 0], [4, 0, 0], 'r = ' + r)
    m.parts.push(ball([0, 0, 0], .16, 'orange'))
    return whole ? result('4πr³/3', 4 * pi * r ** 3 / 3, '4πr²', 4 * pi * r * r)
      : result('2πr³/3', 2 * pi * r ** 3 / 3, '3πr²', 3 * pi * r * r, 'The surface area includes the circular base.')
  }
  if (shape === 'square_pyramid' || shape === 'triangular_pyramid') {
    const square = shape === 'square_pyramid', n = square ? 4 : 3
    const [a, h] = values, scale = 7 / Math.max(a, h), H = h * scale / 2
    const inradius = a / (2 * Math.tan(pi / n)), R = a * scale / (2 * Math.sin(pi / n))
    const base = Array.from({ length: n }, (_, i): Point => {
      const t = (2 * i - 1) * pi / n
      return [R * Math.sin(t), -H, R * Math.cos(t)]
    })
    const top: Point = [0, H, 0], mid: Point = [0, -H, inradius * scale]
    path(m, [...base, base[0]], 'blue', .09)
    for (const v of base) m.links.push(link(v, top, 'blue', .09))
    measure([0, -H, 0], top, 'h = ' + h)
    measure(mid, top, 's ≈ ' + fmt(Math.hypot(h, inradius)))
    marker(mid, 'a = ' + a)
    const B = n * a * inradius / 2, s = Math.hypot(h, inradius)
    return result('Bh/3', B * h / 3, square ? 'B+2as' : 'B+3as/2', B + n * a * s / 2,
      (square ? 'Square base B = a²' : 'Equilateral base B = √3 a²/4') + ' ≈ ' + fmt(B) + '.\nSlant height s ≈ ' + fmt(s) + '.')
  }

  const [l, w, h] = values, scale = 8 / Math.max(l, w, h)
  const X = l * scale / 2, Z = w * scale / 2, Y = h * scale / 2
  if (shape === 'triangular_prism') {
    const face = (x: number): Point[] => [[x, -Y, Z], [x, -Y, -Z], [x, Y, Z]]
    const left = face(-X), right = face(X)
    for (const f of [left, right]) path(m, [...f, f[0]], 'blue', .09)
    left.forEach((a, i) => m.links.push(link(a, right[i], 'blue', .09)))
    marker([0, -Y, Z], 'l = ' + l)
    marker([X, -Y, 0], 'w = ' + w)
    marker([X, 0, Z], 'h = ' + h)
    const c = Math.hypot(w, h)
    marker([X, 0, 0], 'c ≈ ' + fmt(c))
    return result('lwh/2', l * w * h / 2, 'wh+l(w+h+c)', w * h + l * (w + h + c), 'Right triangle with hypotenuse c = √(w² + h²) ≈ ' + fmt(c) + '.')
  }
  const base: Point[] = [[-X, -Y, Z], [X, -Y, Z], [X, -Y, -Z], [-X, -Y, -Z]]
  const top = base.map(p => add(p, [0, 2 * Y, 0]))
  for (const f of [base, top]) path(m, [...f, f[0]], 'blue', .082)
  base.forEach((p, i) => m.links.push(link(p, top[i], 'blue', .082)))
  marker([0, -Y, Z], 'l = ' + l)
  marker([X, -Y, 0], 'w = ' + w)
  marker([X, 0, Z], 'h = ' + h)
  if (shape === 'cuboid') return result('lwh', l * w * h, '2(lw+lh+wh)', 2 * (l * w + l * h + w * h))

  const d = Math.hypot(l, w), theta = Math.atan2(h, d)
  const angle = fmt(theta / rad) + '°'
  const point = (a: number): Point => add(base[0], [l / d * Math.cos(a), Math.sin(a), -w / d * Math.cos(a)], d * scale * .22)
  m.links.push(link(base[0], base[2], 'green', .085), link(base[0], top[2], 'red', .105))
  path(m, Array.from({ length: 13 }, (_, i) => point(i * theta / 12)), 'orange')
  marker(point(theta / 2), angle)
  m.title += ' · θ = tan⁻¹(h/√(l²+w²)) ≈ ' + angle
  return { model3d: m, text: 'Project the red diagonal onto the base.\nThe green line has length √(l² + w²) ≈ ' + fmt(d) + '.\nThe angle to the base is ' + angle + '.' }
}

export function solidRequest(q: string): Request3d | undefined {
  const cube = /\bcube\b/i.test(q) && !/\bcuboid\b/i.test(q)
  const phrase = q.toLowerCase().replace(/[- ]based /g, ' ').replace(/[- ]base /g, ' ').replace(/\bcube\b/g, 'cuboid')
  const shape = /\b(angle|diagonal)\b/.test(phrase) && /\b(cuboid|plane|base)\b/.test(phrase)
    ? 'angle_with_plane'
    : (Object.keys(shapes) as Shape[]).find(s => new RegExp('\\b' + s.replaceAll('_', '[ _-]') + '\\b').test(phrase))
  if (!shape) return
  const request: Request3d = shape === 'angle_with_plane' ? { template: shape } : { template: 'solid', shape }
  const defaults: Record<string, number> = { l: 6, w: 4, h: 5, r: 3, a: 5 }
  const keys = fields[shape]
  const aliases: Record<string, string> = { radius: 'r', diameter: 'd', length: 'l', width: 'w', depth: 'w', height: 'h', side: 'a', base: 'a' }
  const matches = [...phrase.matchAll(/\b(radius|diameter|length|width|depth|height|side|base|[rlwha])\s*(?:of|is|=|:)?\s*([+-]?(?:\d+\.?\d*|\.\d+))/g)]
  const numbers = phrase.replace(/\b3[ -]?d\b/g, '').match(/[+-]?(?:\d+\.?\d*|\.\d+)/g) ?? []
  if (cube && shape === 'cuboid') {
    const side = numbers.length === 1 ? Number(numbers[0]) : 4
    return { ...request, l: side, w: side, h: side }
  }
  if (!numbers.length && !/\b(radius|diameter|length|width|height|side)\b/.test(phrase)) {
    for (const k of keys) request[k] = defaults[k]
  } else if (!matches.length && numbers.length === keys.length && /\d\s*(?:x|×|by)\s*\d/.test(phrase)) {
    keys.forEach((k, i) => { request[k] = Number(numbers[i]) })
  } else if (matches.length === numbers.length) {
    for (const [, key, value] of matches) {
      const k = aliases[key] ?? key
      const field = k === 'd' ? 'r' : k
      if (Object.hasOwn(request, field)) return { template: 'solid' }
      request[field] = Number(value) / (k === 'd' ? 2 : 1)
    }
  }
  return request
}
