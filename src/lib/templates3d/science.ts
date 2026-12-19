import { add, ball, dimension, fmt, link, model, only, part, path, type Color, type Example, type Point, type Request3d } from './parts'
import type { Model3d } from '../model3d'

// First 20 elements: name and the mass number of the commonest isotope.
const elements: [string, string, number][] = [
  ['H', 'Hydrogen', 1], ['He', 'Helium', 4], ['Li', 'Lithium', 7], ['Be', 'Beryllium', 9], ['B', 'Boron', 11],
  ['C', 'Carbon', 12], ['N', 'Nitrogen', 14], ['O', 'Oxygen', 16], ['F', 'Fluorine', 19], ['Ne', 'Neon', 20],
  ['Na', 'Sodium', 23], ['Mg', 'Magnesium', 24], ['Al', 'Aluminium', 27], ['Si', 'Silicon', 28], ['P', 'Phosphorus', 31],
  ['S', 'Sulfur', 32], ['Cl', 'Chlorine', 35], ['Ar', 'Argon', 40], ['K', 'Potassium', 39], ['Ca', 'Calcium', 40],
]

export function element(raw: unknown) {
  if (typeof raw !== 'string') return
  const s = raw.trim().toLowerCase().replace('aluminum', 'aluminium').replace('sulphur', 'sulfur')
  const i = elements.findIndex(([symbol, name]) => symbol.toLowerCase() === s || name.toLowerCase() === s)
  if (i >= 0) return { symbol: elements[i][0], name: elements[i][1], protons: i + 1, neutrons: elements[i][2] - i - 1 }
}

/** IGCSE shell filling for the first 20 elements: 2, then 8, then 8, then the rest. */
export function shellCounts(protons: number) {
  const shells: number[] = []
  for (const cap of [2, 8, 8, 2]) {
    const n = Math.min(cap, protons - shells.reduce((a, b) => a + b, 0))
    if (n > 0) shells.push(n)
  }
  return shells
}

/** Rotations in degrees that turn a cone's +y tip towards direction d (Euler XYZ). */
export function towards([x, y, z]: Point): Point {
  const len = Math.hypot(x, y, z)
  const [dx, dy, dz] = [x / len, y / len, z / len]
  return [Math.atan2(dz, dy) * 180 / Math.PI, 0, Math.atan2(-dx, Math.hypot(dy, dz)) * 180 / Math.PI]
}
export function arrowHead(m: Model3d, at: Point, d: Point, color: Color, label = '') {
  m.parts.push(part('cone', at, [.3, .7], color, label, towards(d)))
}

function atomModel(input: Request3d, nucleus: boolean): Example {
  only(input, 'element')
  const e = element(input.element)
  if (!e) throw Error('Only the first 20 elements are available.')
  const shells = shellCounts(e.protons)
  const m = model(e.name + ' · ' + shells.join(','))
  if (nucleus) {
    // Pack protons and neutrons on a small spiral ball.
    const n = e.protons + e.neutrons, R = .32 * Math.cbrt(n) * 1.25
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996
      const depth = R * Math.cbrt((i % 3 + 1) / 3)
      // Spread exactly e.protons reds evenly through the n nucleons.
      const proton = Math.floor((i + 1) * e.protons / n) > Math.floor(i * e.protons / n)
      m.parts.push(ball([depth * r * Math.cos(a), depth * y, depth * r * Math.sin(a)], .32, proton ? 'red' : 'grey'))
    }
    const nuc = m.parts.slice(-n)
    nuc.find(p => p.color === 'red')!.label = e.protons + ' protons'
    const firstNeutron = nuc.find(p => p.color === 'grey')
    if (firstNeutron) firstNeutron.label = e.neutrons + ' neutrons'
  } else {
    m.parts.push(ball([0, 0, 0], .9, 'red', 'Nucleus'))
  }
  shells.forEach((count, s) => {
    const r = 2.4 + 1.7 * s
    m.parts.push(part('torus', [0, 0, 0], [r, .035], 'grey', '', [0, 0, 0]))
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * i / count + s * .4
      m.parts.push(ball([r * Math.cos(a), r * Math.sin(a), 0], .26, 'blue', i === 0 ? 'Shell ' + (s + 1) + ': ' + count : ''))
    }
  })
  const text = e.name + ' has ' + e.protons + ' protons' + (nucleus ? ' and ' + e.neutrons + ' neutrons' : '') +
    '.\nElectron arrangement: ' + shells.join(', ') + '.'
  return { model3d: m, text }
}
export const shells = (input: Request3d) => atomModel(input, false)
export const atom = (input: Request3d) => atomModel(input, true)

export function field(input: Request3d): Example {
  only(input, 'kind', 'current')
  const kind = input.kind ?? 'wire'
  if (kind !== 'wire' && kind !== 'solenoid' && kind !== 'bar_magnet') throw Error('Field kind must be wire, solenoid or bar_magnet.')
  if (input.current !== undefined && input.current !== 'up' && input.current !== 'down') throw Error('Current must be up or down.')
  const flip = input.current === 'down' ? -1 : 1
  if (kind === 'wire') {
    // Current along +y. B = I ŷ × r̂, so at (r, y, 0) the field points along -z (anticlockwise seen from above).
    const m = model('Magnetic field around a wire · current ' + (flip > 0 ? 'up' : 'down'))
    m.parts.push(part('cylinder', [0, 0, 0], [.22, 13], 'orange', 'Current'))
    arrowHead(m, [0, 6 * flip, 0], [0, flip, 0], 'orange')
    for (const [y, r] of [[-3.5, 1.6], [0, 2.8], [3.5, 4]]) {
      m.parts.push(part('torus', [0, y, 0], [r, .06], 'blue', '', [90, 0, 0]))
      arrowHead(m, [r, y, 0], [0, 0, -flip], 'blue', y === 0 ? 'Magnetic field' : '')
      arrowHead(m, [-r, y, 0], [0, 0, flip], 'blue')
    }
    return { model3d: m, text: 'The field lines are circles around the wire.\nRight-hand grip rule: thumb along the current, fingers curl the way the field goes.\nThe field is strongest close to the wire.' }
  }
  const magnet = kind === 'bar_magnet'
  const m = model(magnet ? 'Bar magnet · field lines from N to S' : 'Solenoid · field like a bar magnet')
  const end = magnet ? 3.2 : 4.6, nx = end * flip
  if (magnet) {
    m.parts.push(part('box', [1.6 * flip, 0, 0], [3.2, 1.4, 1.4], 'red'), part('box', [-1.6 * flip, 0, 0], [3.2, 1.4, 1.4], 'blue'))
  } else {
    // Current circulates y to z (anticlockwise seen from +x), so the field inside points +x.
    const coil: Point[] = []
    for (let i = 0; i <= 8 * 12; i++) {
      const t = i / 12 * 2 * Math.PI
      coil.push([-4 + i / 12, 1.5 * Math.cos(t), 1.5 * Math.sin(t)])
    }
    path(m, coil, 'orange', .07)
    arrowHead(m, [.5, 0, 1.5], [0, -flip, 0], 'orange', 'Current')
    for (const y of [-.6, 0, .6]) {
      m.links.push(link([-end - .6, y, 0], [end + .6, y, 0], 'blue', .05))
      arrowHead(m, [0, y, 0], [flip, 0, 0], 'blue', y === 0 ? 'Field inside' : '')
    }
  }
  m.parts.push(ball([nx + .9 * flip, 0, 0], .2, 'red', 'N'), ball([-nx - .9 * flip, 0, 0], .2, 'blue', 'S'))
  // Outside, lines leave N and loop round to S.
  for (const side of [-1, 1]) for (const [h0, H] of [[.4, 1.3], [.55, 2.6], [.7, 4]]) {
    const pts: Point[] = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16 * Math.PI
      pts.push([(end + .3) * Math.cos(t) * flip, side * (h0 + H * Math.sin(t)), 0])
    }
    path(m, pts, 'blue', .05)
    arrowHead(m, [0, side * (h0 + H), 0], [-flip, 0, 0], 'blue', side > 0 && H === 4 ? 'Field line' : '')
  }
  if (magnet) for (const s of [1, -1]) {
    m.links.push(link([s * (end + .3), 0, 0], [s * 8, 0, 0], 'blue', .05))
    arrowHead(m, [s * 6.5, 0, 0], [flip, 0, 0], 'blue')
  }
  return { model3d: m, text: magnet
    ? 'Field lines leave the N pole and enter the S pole.\nThey are closest together, so the field is strongest, at the poles.'
    : 'Inside the coil the field is strong and uniform.\nOutside it looks like the field of a bar magnet.\nRight-hand grip rule: fingers along the current, thumb points to N.' }
}

export function wave(input: Request3d): Example {
  only(input, 'kind', 'wavelength', 'amplitude')
  const kind = input.kind ?? 'transverse'
  if (kind !== 'transverse' && kind !== 'longitudinal') throw Error('Wave kind must be transverse or longitudinal.')
  const lambda = input.wavelength === undefined ? 4 : dimension(input.wavelength)
  const amp = input.amplitude === undefined ? 1 : dimension(input.amplitude)
  const L = 6, k = 2 * Math.PI / L // draw two wavelengths across 12 units
  const m = model((kind === 'transverse' ? 'Transverse' : 'Longitudinal') + ' wave · λ = ' + fmt(lambda))
  if (kind === 'transverse') {
    const A = 2
    path(m, Array.from({ length: 97 }, (_, i): Point => [-6 + i / 8, A * Math.sin(k * (i / 8 - 6) + Math.PI / 2 * 3), 0]), 'blue', .08)
    m.links.push(link([-6.5, 0, 0], [6.5, 0, 0], 'grey', .03))
    // Crests where sin(...) = 1: x = -6 + L/2 and x = -6 + 3L/2.
    const c1 = -6 + L / 2, c2 = c1 + L
    m.links.push(link([c1, A + .7, 0], [c2, A + .7, 0], 'orange', .05))
    m.parts.push(ball([(c1 + c2) / 2, A + .7, 0], .12, 'orange', 'Wavelength = ' + fmt(lambda)))
    m.links.push(link([c2 + .5, 0, 0], [c2 + .5, A, 0], 'orange', .05))
    m.parts.push(ball([c2 + .5, A / 2, 0], .12, 'orange', 'Amplitude = ' + fmt(amp)))
    arrowHead(m, [6.6, 0, 0], [1, 0, 0], 'grey', 'Direction of travel')
    return { model3d: m, text: 'Transverse wave: the particles move at right angles to the direction the wave travels.\nWavelength ' + fmt(lambda) + ', amplitude ' + fmt(amp) + '.' }
  }
  // Particle u is displaced to u + a sin(ku). Density peaks (compressions) where ku = π (mod 2π).
  const a = .6 / k
  for (let i = 0; i <= 48; i++) {
    const u = -6 + i / 4, x = u + a * Math.sin(k * (u + 6))
    m.parts.push(part('cylinder', [x, 0, 0], [.05, 3.2], 'blue'))
  }
  const c1 = -6 + L / 2, c2 = c1 + L
  m.parts.push(ball([c1, 2.2, 0], .12, 'orange', 'Compression'), ball([c1 + L / 2, -2.2, 0], .12, 'orange', 'Rarefaction'))
  m.links.push(link([c1, -2.9, 0], [c2, -2.9, 0], 'orange', .05))
  m.parts.push(ball([(c1 + c2) / 2, -2.9, 0], .12, 'orange', 'Wavelength = ' + fmt(lambda)))
  arrowHead(m, [6.8, 0, 0], [1, 0, 0], 'grey', 'Direction of travel')
  return { model3d: m, text: 'Longitudinal wave: the particles move back and forth along the direction the wave travels.\nOne wavelength runs from one compression to the next: ' + fmt(lambda) + '.' }
}

// Fixed parts lists. Only what that cell type really has.
export const organelles = {
  plant: ['Cell wall', 'Cell membrane', 'Nucleus', 'Cytoplasm', 'Chloroplast', 'Vacuole', 'Mitochondrion', 'Ribosomes'],
  animal: ['Cell membrane', 'Nucleus', 'Cytoplasm', 'Mitochondrion', 'Ribosomes'],
  bacterium: ['Cell wall', 'Cell membrane', 'Cytoplasm', 'Circular DNA', 'Plasmid', 'Ribosomes', 'Flagellum'],
} as const

export function cell(input: Request3d): Example {
  only(input, 'type')
  const type = input.type ?? 'animal'
  if (type !== 'plant' && type !== 'animal' && type !== 'bacterium') throw Error('Cell type must be plant, animal or bacterium.')
  const m = model(type === 'plant' ? 'Plant cell' : type === 'animal' ? 'Animal cell' : 'Bacterial cell')
  const marker = (at: Point, label: string) => m.parts.push(ball(at, .14, 'grey', label))
  const ribosomes = (spots: Point[]) => spots.forEach((p, i) => m.parts.push(ball(p, .12, 'black', i ? '' : 'Ribosomes')))
  if (type === 'plant') {
    const box = (X: number, Y: number, Z: number, color: Color, r: number) => {
      const b: Point[] = [[-X, -Y, Z], [X, -Y, Z], [X, -Y, -Z], [-X, -Y, -Z]], t = b.map(p => add(p, [0, 2 * Y, 0]))
      for (const f of [b, t]) path(m, [...f, f[0]], color, r)
      b.forEach((p, i) => m.links.push(link(p, t[i], color, r)))
    }
    box(6, 4, 3, 'green', .14)
    box(5.6, 3.6, 2.6, 'grey', .05)
    marker([6, 4, 3], 'Cell wall')
    marker([-5.6, 3.6, 2.6], 'Cell membrane')
    m.parts.push(part('capsule', [1, 0, 0], [1.6, 3.4], 'white', 'Vacuole', [0, 0, 90]))
    m.parts.push(ball([-3.6, 1.8, 0], 1.1, 'purple', 'Nucleus'))
    for (const [i, p] of ([[-4.4, -2.4, 1], [3.8, 2.6, -1], [4.4, -2.6, 1], [-1.6, 2.8, 1.2], [-1, -2.8, -1]] as Point[]).entries())
      m.parts.push(part('capsule', p, [.35, .7], 'green', i ? '' : 'Chloroplast', [0, 0, 60 * i]))
    m.parts.push(part('capsule', [-4.2, -0.4, -1.2], [.3, .6], 'orange', 'Mitochondrion', [0, 0, 30]))
    ribosomes([[-2.2, -1.2, 1.5], [3.4, 0.8, 1.8], [-0.4, 2.9, -1.5], [2.4, -3, 0]])
    marker([-4.6, 0.6, 2], 'Cytoplasm')
  } else if (type === 'animal') {
    for (const turn of [0, 60, 120]) m.parts.push(part('torus', [0, 0, 0], [5.5, .05], 'grey', '', [0, turn, 0]))
    m.parts.push(part('torus', [0, 0, 0], [5.5, .05], 'grey', '', [90, 0, 0]))
    marker([0, 5.5, 0], 'Cell membrane')
    m.parts.push(ball([0, 0, 0], 1.6, 'purple', 'Nucleus'))
    for (const [i, p] of ([[3, 1.6, 1], [-2.8, -2, .6], [1.2, -3.2, -1.4]] as Point[]).entries())
      m.parts.push(part('capsule', p, [.35, .8], 'orange', i ? '' : 'Mitochondrion', [0, 0, 50 * i + 20]))
    ribosomes([[2.4, -1.4, 2], [-2.2, 2.4, -1], [-3.4, .4, 1.6], [.8, 3.2, 1]])
    marker([-3.2, -.6, -2.6], 'Cytoplasm')
  } else {
    // Rod shape drawn as a stadium outline in two planes, contents visible inside.
    const stadium = (plane: 'xy' | 'xz', r: number, color: Color, w: number) => {
      const pts: Point[] = []
      for (let i = 0; i <= 48; i++) {
        const t = i / 48 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t)
        const x = (c >= 0 ? 3.5 : -3.5) + r * c, v = r * s
        pts.push(plane === 'xy' ? [x, v, 0] : [x, 0, v])
      }
      path(m, pts, color, w)
    }
    stadium('xy', 2.4, 'green', .12); stadium('xz', 2.4, 'green', .12)
    stadium('xy', 2.05, 'grey', .05); stadium('xz', 2.05, 'grey', .05)
    marker([0, 2.4, 0], 'Cell wall')
    marker([0, 0, -2.05], 'Cell membrane')
    m.parts.push(part('torus', [-.5, 0, 0], [1.2, .09], 'purple', 'Circular DNA', [20, 30, 0]))
    m.parts.push(part('torus', [3.4, .6, 0], [.35, .06], 'red', 'Plasmid', [0, 0, 0]))
    ribosomes([[2, -1, .8], [-3, .8, -.6], [1.4, 1.2, -1], [-2, -1.2, 1]])
    marker([3, -1, -.8], 'Cytoplasm')
    path(m, Array.from({ length: 30 }, (_, i): Point => [5.9 + i * .12, .5 * Math.sin(i / 3), 0]), 'black', .05)
    m.parts.push(ball([9.4, .5 * Math.sin(29 / 3), 0], .1, 'black', 'Flagellum'))
  }
  const list = organelles[type]
  const missing = type === 'animal' ? '\nAnimal cells have no cell wall, chloroplasts or large vacuole.'
    : type === 'bacterium' ? '\nBacteria have no nucleus. Their DNA is a loop in the cytoplasm.' : ''
  return { model3d: m, text: m.title + ': ' + list.join(', ') + '.' + missing }
}

const complement: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' }
const baseColor: Record<string, Color> = { A: 'green', T: 'red', C: 'orange', G: 'yellow' }

export function dna(input: Request3d): Example {
  only(input, 'pairs')
  const pairs = input.pairs === undefined ? 10 : input.pairs
  if (typeof pairs !== 'number' || !Number.isInteger(pairs) || pairs < 4 || pairs > 16) throw Error('Base pairs must be a whole number from 4 to 16.')
  const m = model('DNA double helix · ' + pairs + ' base pairs')
  const seq = 'ACGTTGCAAGCTTACG'
  let prev: [Point, Point] | undefined
  for (let i = 0; i < pairs; i++) {
    const a = i * Math.PI / 5, y = (i - (pairs - 1) / 2) * 1.1
    const x = 2.35 * Math.cos(a), z = -2.35 * Math.sin(a)
    const left: Point = [x, y, z], right: Point = [-x, y, -z]
    if (prev) m.links.push(link(prev[0], left, 'blue', .16), link(prev[1], right, 'purple', .16))
    prev = [left, right]
    m.parts.push(ball(left, .38, 'blue', i === pairs - 1 ? 'Sugar-phosphate backbone' : ''), ball(right, .38, 'purple'))
    const b1 = seq[i], b2 = complement[b1]
    const mid1: Point = [x / 2, y, z / 2], mid2: Point = [-x / 2, y, -z / 2]
    m.links.push(link(left, [0, y, 0], baseColor[b1], .16), link(right, [0, y, 0], baseColor[b2], .16))
    m.parts.push(ball(mid1, .26, baseColor[b1], i < 2 ? b1 : ''), ball(mid2, .26, baseColor[b2], i < 2 ? b2 : ''))
  }
  return { model3d: m, text: 'DNA is a double helix. Each rung is a pair of bases.\nA always pairs with T, and C always pairs with G.' }
}

export function scienceRequest(q: string): Request3d | undefined {
  const s = q.toLowerCase()
  if (/\bsolenoid|coil\b/.test(s)) return { template: 'field', kind: 'solenoid' }
  if (/\bbar magnet|magnet\b/.test(s)) return { template: 'field', kind: 'bar_magnet' }
  if (/\b(wire|conductor)\b/.test(s) && /\bfield\b/.test(s)) return { template: 'field', kind: 'wire', ...(/\bdown/.test(s) ? { current: 'down' } : {}) }
  if (/\b(dna|double helix)\b/.test(s)) return { template: 'dna' }
  const type = s.match(/\b(plant|animal|bacteri(?:um|al|a))\s+cell\b|\b(bacteri(?:um|a))\b/)
  if (type) return { template: 'cell', type: (type[1] ?? type[2]).startsWith('bacteri') ? 'bacterium' : type[1] }
  if (/\b(transverse|longitudinal|wavelength|amplitude)\b/.test(s)) {
    const req: Request3d = { template: 'wave', kind: /longitudinal/.test(s) ? 'longitudinal' : 'transverse' }
    const wl = s.match(/wavelength\s*(?:of|is|=)?\s*(\d+\.?\d*)/)?.[1], am = s.match(/amplitude\s*(?:of|is|=)?\s*(\d+\.?\d*)/)?.[1]
    if (wl) req.wavelength = Number(wl)
    if (am) req.amplitude = Number(am)
    return req
  }
  const shell = /\b(electron (?:shells?|configuration|arrangement)|shells?)\b/.test(s)
  const atomic = /\b(atom|atomic structure|nucleus)\b/.test(s)
  if (shell || atomic) {
    const found = elements.find(([sym, name]) => new RegExp('\\b' + name.toLowerCase() + '\\b').test(s) || new RegExp('\\b' + sym + '\\b').test(q))
      ?? (/\balumin(?:i)?um\b/.test(s) ? elements[12] : /\bsulphur\b/.test(s) ? elements[15] : undefined)
    if (found) return { template: shell ? 'shells' : 'atom', element: found[0] }
  }
}
