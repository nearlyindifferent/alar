import { add, ball, link, model, only, rad, type Color, type Example, type Point, type Request3d } from './parts'

const atoms = {
  H: ['Hydrogen', 'white', .72], C: ['Carbon', 'black', 1.03], N: ['Nitrogen', 'blue', 1.04],
  O: ['Oxygen', 'red', 1], Cl: ['Chlorine', 'green', 1.16], S: ['Sulfur', 'yellow', 1.15],
  F: ['Fluorine', 'green', .94],
} as const
type Symbol = keyof typeof atoms
type Layout = (m: ReturnType<typeof moleculeBuilder>) => void
const origin: Point = [0, 0, 0]
const polar = (degrees: number): Point => [Math.cos(degrees * rad), Math.sin(degrees * rad), 0]

// Multiple bonds use equally spaced parallel cylinders, perpendicular offset in the molecular plane.
function moleculeBuilder(title: string) {
  const m = model(title)
  function place(symbol: Symbol, at: Point = origin) {
    const [label, color, radius] = atoms[symbol]
    m.parts.push(ball(at, radius, color, label))
    return at
  }
  function attach(from: Point, symbol: Symbol, direction: Point, length = 3.35, order = 1) {
    const to = place(symbol, add(from, direction, length))
    const [x, y] = direction
    const normal: Point = [-y, x, 0]
    for (let i = 0; i < order; i++) {
      const d = (i - (order - 1) / 2) * .42
      m.links.push(link(add(from, normal, d), add(to, normal, d), 'grey', order === 1 ? .16 : .12))
    }
    return to
  }
  // Three tetrahedral sites around a carbon. The fourth bond points back along the axis.
  function methyl(at: Point, angle: number, phase: number, last?: 'C' | 'O') {
    const axis = polar(angle), side = polar(angle + 90)
    let end = at
    for (let i = 0; i < 3; i++) {
      const a = (phase + 120 * i) * rad
      const dir = add(add([0, 0, Math.sqrt(8) / 3 * Math.sin(a)], axis, 1 / 3), side, Math.sqrt(8) / 3 * Math.cos(a))
      end = i === 0 && last ? attach(at, last, dir, 3.65) : attach(at, 'H', dir, 2.8)
      if (i === 0 && last === 'C') methyl(end, angle + Math.acos(1 / 3) / rad, 180)
      if (i === 0 && last === 'O') attach(end, 'H', polar(angle + Math.acos(1 / 3) / rad - 72), 2.56)
    }
  }
  return { m, place, attach, methyl }
}

const two = (a: Symbol, b: Symbol, order = 1): Layout => ({ place, attach }) => {
  attach(place(a), b, polar(0), 3.5, order)
}
const bent = (centre: Symbol, end: Symbol, angle: number, order = 1): Layout => ({ place, attach }) => {
  const at = place(centre)
  for (const sign of [-1, 1]) attach(at, end, polar(90 + sign * angle / 2), 3.5, order)
}
const tetra = (end: Symbol, other: Symbol = end): Layout => ({ place, attach }) => {
  const at = place('C')
  const corners: Point[] = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]
  corners.forEach((p, i) => attach(at, i ? other : end, p, 2))
}
const chain = (next?: 'C' | 'O'): Layout => ({ place, attach, methyl }) => {
  const left = place('C', [-1.85, 0, 0])
  const right = attach(left, 'C', polar(0), 3.7)
  methyl(left, 180, 0)
  methyl(right, 0, 0, next)
}

const molecules: Record<string, [string, string, Layout]> = {
  H2: ['Hydrogen', 'Single bond', two('H', 'H')],
  O2: ['Oxygen', 'Double bond', two('O', 'O', 2)],
  N2: ['Nitrogen', 'Triple bond', two('N', 'N', 3)],
  F2: ['Fluorine', 'Single bond', two('F', 'F')],
  Cl2: ['Chlorine', 'Single bond', two('Cl', 'Cl')],
  HF: ['Hydrogen fluoride', 'Single bond', two('H', 'F')],
  HCl: ['Hydrogen chloride', 'Single bond', two('H', 'Cl')],
  CO: ['Carbon monoxide', 'Triple bond', two('C', 'O', 3)],
  H2O: ['Water', 'Bent, 104.5°', bent('O', 'H', 104.5)],
  H2S: ['Hydrogen sulfide', 'Bent, 92°', bent('S', 'H', 92)],
  SO2: ['Sulfur dioxide', 'Bent, 119.5°', bent('S', 'O', 119.5, 2)],
  SO3: ['Sulfur trioxide', 'Trigonal planar, 120°', ({ place, attach }) => {
    const s = place('S')
    for (const a of [90, 210, 330]) attach(s, 'O', polar(a), 3.5, 2)
  }],
  NH3: ['Ammonia', 'Trigonal pyramidal, 107°', ({ place, attach }) => {
    const n = place('N')
    // Adjacent unit directions have dot product y² - (1 - y²)/2.
    const y = -Math.sqrt((1 + 2 * Math.cos(107 * rad)) / 3), r = Math.sqrt(1 - y * y)
    for (const a of [70, 190, 310]) attach(n, 'H', [r * Math.cos(a * rad), y, r * Math.sin(a * rad)], 3.7)
  }],
  CH4: ['Methane', 'Tetrahedral, 109.5°', tetra('H')],
  CCl4: ['Tetrachloromethane', 'Tetrahedral, 109.5°', tetra('Cl')],
  CH3Cl: ['Chloromethane', 'Tetrahedral carbon', tetra('Cl', 'H')],
  CO2: ['Carbon dioxide', 'Linear, 180°', bent('C', 'O', 180, 2)],
  HCN: ['Hydrogen cyanide', 'Linear, 180°', ({ place, attach }) => {
    const c = place('C')
    attach(c, 'H', polar(180), 2.8)
    attach(c, 'N', polar(0), 3.3, 3)
  }],
  C2H6: ['Ethane', 'Staggered, tetrahedral carbons', chain()],
  C3H8: ['Propane', 'Tetrahedral carbons', chain('C')],
  C2H5OH: ['Ethanol', 'Hydroxyl group', chain('O')],
  C2H4: ['Ethene', 'Planar, double bond', ({ place, attach }) => {
    const left = place('C', [-1.65, 0, 0]), right = attach(left, 'C', polar(0), 3.3, 2)
    for (const a of [-60, 60]) {
      attach(right, 'H', polar(a), 2.8)
      attach(left, 'H', polar(180 + a), 2.8)
    }
  }],
  C2H2: ['Ethyne', 'Linear, triple bond', ({ place, attach }) => {
    const left = place('C', [-1.55, 0, 0]), right = attach(left, 'C', polar(0), 3.1, 3)
    attach(left, 'H', polar(180), 2.7)
    attach(right, 'H', polar(0), 2.7)
  }],
  CH3OH: ['Methanol', 'Hydroxyl group', ({ place, attach, methyl }) => {
    const c = place('C')
    methyl(c, 180, 0)
    attach(attach(c, 'O', polar(0), 3.5), 'H', polar(72), 2.5)
  }],
  CH2O: ['Methanal', 'Planar, double bond', ({ place, attach }) => {
    const c = place('C')
    attach(c, 'O', polar(90), 3.2, 2)
    for (const a of [212, 328]) attach(c, 'H', polar(a), 2.8)
  }],
  CH3COOH: ['Ethanoic acid', 'Carboxyl group', ({ place, attach, methyl }) => {
    const left = place('C', [-1.8, 0, 0]), right = attach(left, 'C', polar(0), 3.6)
    methyl(left, 180, 0)
    attach(right, 'O', polar(54), 3.1, 2)
    attach(attach(right, 'O', polar(-64), 3.4), 'H', polar(10), 2.5)
  }],
}

export const formulas = Object.keys(molecules)

export function molecule(input: Request3d): Example {
  only(input, 'formula')
  const f = input.formula
  if (typeof f !== 'string' || !Object.hasOwn(molecules, f)) throw Error('Unknown molecular formula.')
  const [name, shape, layout] = molecules[f]
  const formula = f.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
  const builder = moleculeBuilder(name + ' · ' + formula + ' · ' + shape)
  layout(builder)
  return { model3d: builder.m, text: name + ' (' + formula + '). ' + shape + '.\nTurn the model to see how the atoms connect.' }
}

// Adjacent sites only. The two graphite sheets are offset by one bond (AB stacking).
function carbonLattice(diamond: boolean) {
  const m = model(diamond ? 'Diamond · Tetrahedral lattice' : 'Graphite · Hexagonal layers')
  function site(at: Point, distance: number) {
    for (const p of m.parts) {
      if (Math.abs(Math.hypot(...add(at, p.at, -1)) - distance) < .001)
        m.links.push(link(at, p.at, 'grey', .1))
    }
    m.parts.push(ball(at, .43, 'black', m.parts.length ? '' : 'Carbon'))
  }
  if (diamond) {
    // Two interpenetrating face-centred cubic lattices, displaced by 1/4 of a body diagonal.
    for (const shift of [0, 1]) for (let x = -2; x <= 2; x += 2)
      for (let y = -2; y <= 2; y += 2) for (let z = -2; z <= 2; z += 2) {
        if ((x + y + z) % 4 === 0) site([(x + shift) * 1.4, (y + shift) * 1.4, (z + shift) * 1.4], Math.sqrt(3) * 1.4)
      }
  } else {
    for (const layer of [-1, 1]) for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) for (const offset of [0, 1]) {
        const a = 1.5 * x + offset, b = Math.sqrt(3) * (z + x / 2)
        if (Math.hypot(a, b) <= 2.66) site([(a + layer / 2) * 1.65, layer * 1.95, b * 1.65], 1.65)
      }
  }
  m.parts[0].label = ''
  m.parts.reduce((a, b) => a.at[2] > b.at[2] ? a : b).label = 'Carbon'
  return m
}

export const lattices = ['nacl', 'diamond', 'graphite', 'metal']
export function lattice(input: Request3d): Example {
  only(input)
  if (input.template === 'diamond') return { model3d: carbonLattice(true), text: 'Inside diamond, each carbon bonds to four others in a tetrahedral arrangement.' }
  if (input.template === 'graphite') return { model3d: carbonLattice(false), text: 'Each carbon bonds to three others in its layer. Weak forces between layers let them slide.' }
  const salt = input.template === 'nacl'
  const m = model(salt ? 'NaCl · Ionic lattice' : 'Metal · Positive ions and free electrons')
  for (let i = 0; i < (salt ? 4 : 3); i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    const at: Point = [(i - (salt ? 1.5 : 1)) * 2.35, (j - 1) * 2.35, (k - 1) * 2.35]
    const sodium = (i + j + k) % 2 === 0
    const color: Color = salt ? (sodium ? 'purple' : 'green') : 'blue'
    const label = salt ? (sodium ? 'Na⁺' : 'Cl⁻') : 'Metal ion'
    m.parts.push(ball(at, salt ? (sodium ? .78 : 1.27) : .91, color, j === 2 && k === 2 && i < (salt ? 2 : 1) ? label : ''))
    if (!salt) m.parts.push(ball(add(at, [1.03, .85, .68]), .22, 'yellow', i === 2 && j === 0 && k === 2 ? 'Free electron' : ''))
  }
  return { model3d: m, text: salt ? 'Each ion inside the crystal has six neighbours of the opposite charge.'
    : 'Delocalised electrons can move between the positive metal ions. That lets the metal conduct electricity.' }
}

export function chemistryRequest(q: string): Request3d | undefined {
  const lattice = q.match(/\b(nacl|sodium chloride|diamond|graphite|metal(?:lic)?)\b/i)?.[0].toLowerCase()
  if (lattice) return { template: lattice === 'sodium chloride' ? 'nacl' : lattice === 'metallic' ? 'metal' : lattice }
  const words = q.toLowerCase().replace(/\bsulph/g, 'sulf').replace(/acetic acid/g, 'ethanoic acid')
    .replace(/ethylene\b/g, 'ethene').replace(/acetylene\b/g, 'ethyne')
  const explicit = q.match(/\b[A-Za-z]+\d[\da-zA-Z]*\b/)?.[0]
  if (explicit) return { template: 'molecule', formula: formulas.find(f => f.toLowerCase() === explicit.toLowerCase()) ?? explicit }
  const formula = formulas.find(f => new RegExp('\\b' + f + '\\b').test(q)) ??
    [...formulas].sort((a, b) => molecules[b][0].length - molecules[a][0].length)
      .find(f => new RegExp('\\b' + molecules[f][0].toLowerCase() + '\\b').test(words))
  if (formula || /\b(molecule|formula)\b/i.test(q)) return { template: 'molecule', formula }
}
