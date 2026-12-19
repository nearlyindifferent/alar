import { add, ball, link, model, only, part, rad, type Example, type Point, type Request3d } from './parts'
import { element } from './science'

/** Same numbers every time, so a model never changes between builds. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Scatter points that never come closer than `gap`, inside the given box. */
function scatter(count: number, gap: number, [x, , z]: [number, number, number], [y0, y1]: [number, number], seed: number) {
  const rnd = random(seed), out: Point[] = []
  for (let tries = 0; out.length < count && tries < 20000; tries++) {
    const p: Point = [(rnd() * 2 - 1) * x, y0 + rnd() * (y1 - y0), (rnd() * 2 - 1) * z]
    if (out.every(q => dist(p, q) >= gap)) out.push(p)
  }
  return out
}

const WALL = 3.3 // half-width of the container

export function states(input: Request3d): Example {
  only(input, 'state')
  const state = input.state
  if (state !== 'solid' && state !== 'liquid' && state !== 'gas') throw Error('State must be solid, liquid or gas.')
  const m = model(state === 'solid' ? 'Solid · particles in a lattice' : state === 'liquid' ? 'Liquid · particles close and random' : 'Gas · particles far apart')
  const box: Point[] = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map((z): Point => [x * WALL, y * WALL, z * WALL])))
  for (const a of box) for (const b of box)
    if (a < b && a.filter((v, i) => v !== b[i]).length === 1) m.links.push(link(a, b, 'grey', .04))
  let points: Point[]
  if (state === 'solid') {
    points = []
    for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) for (let y = 0; y < 3; y++) points.push([(x - 2) * 1.2, -2.6 + y * 1.2, (z - 2) * 1.2])
  } else if (state === 'liquid') points = scatter(45, 1.08, [2.75, 0, 2.75], [-2.75, -.1], 7)
  else points = scatter(12, 3.2, [2.75, 0, 2.75], [-2.75, 2.75], 3)
  points.forEach((p, i) => m.parts.push(ball(p, .5, 'blue', i === 0 ? (state === 'solid' ? 'Regular pattern' : state === 'liquid' ? 'Close, random' : 'Far apart') : '')))
  if (state === 'gas') points.slice(0, 5).forEach((p, i) => {
    const a = i * 1.7, d: Point = [Math.cos(a), Math.sin(a * 1.3) * .6, Math.sin(a)], tip = add(p, d, 1.5)
    m.links.push(link(add(p, d, .5), tip, 'orange', .05))
    m.parts.push(ball(tip, .12, 'orange', i === 0 ? 'Moving fast' : ''))
  })
  const text = {
    solid: 'Solid: particles are packed in a regular pattern and only vibrate about fixed positions.\nA solid keeps its shape and its volume.',
    liquid: 'Liquid: particles are close together but in a random arrangement, and they slide past each other.\nA liquid has a fixed volume and takes the shape of its container.',
    gas: 'Gas: particles are far apart and move quickly in random directions.\nA gas fills its container and can be squashed.',
  }[state]
  return { model3d: m, text }
}

/** Giant covalent SiO2: each silicon has four oxygens, each oxygen joins two silicons. A piece of the structure is shown. */
export function sio2(input: Request3d): Example {
  only(input)
  const m = model('Silicon dioxide · giant covalent')
  const dirs: Point[] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(d => d.map(x => x / Math.sqrt(3)) as Point)
  const si = (at: Point, label = '') => m.parts.push(ball(at, .8, 'orange', label))
  const o = (at: Point, label = '') => m.parts.push(ball(at, .5, 'red', label))
  const centre: Point = [0, 0, 0]
  si(centre, 'Silicon')
  dirs.forEach((d, i) => {
    const mid = add(centre, d, 1.65), outer = add(centre, d, 3.3)
    o(mid, i === 0 ? 'Oxygen' : '')
    si(outer)
    m.links.push(link(centre, mid, 'grey', .1), link(mid, outer, 'grey', .1))
    // The outer silicon has three more bonds. Each stops at an oxygen, which carries on in the real crystal.
    dirs.forEach((e, j) => {
      if (j === i) return
      const stub = add(outer, e, -1.65)
      o(stub)
      m.links.push(link(outer, stub, 'grey', .1))
    })
  })
  return { model3d: m, text: 'Silicon dioxide is a giant covalent structure. Every silicon bonds to four oxygens, and every oxygen bonds to two silicons.\n' +
    'So there are two oxygens for each silicon, SiO₂. Many strong covalent bonds give it a very high melting point.' }
}

/** Poly(ethene): n repeat units of -CH2-CH2-, drawn above the ethene they are made from. */
export function polyethene(input: Request3d): Example {
  only(input, 'units')
  const n = input.units === undefined ? 4 : input.units
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 2 || n > 6) throw Error('Repeat units must be a whole number from 2 to 6.')
  const m = model('Poly(ethene) · ' + n + ' repeat units')
  const step = 1.5 * Math.sin(54.75 * rad), rise = 1.5 * Math.cos(54.75 * rad)
  const carbons = 2 * n
  const cs: Point[] = Array.from({ length: carbons }, (_, i) => [(i - (carbons - 1) / 2) * step, (i % 2 ? .5 : -.5) * rise, 0])
  cs.forEach((c, i) => {
    m.parts.push(ball(c, .45, 'black', i === 0 ? 'Carbon' : ''))
    if (i) m.links.push(link(cs[i - 1], c, 'grey', .1))
    const out = i % 2 ? 1 : -1
    for (const z of [-1, 1]) {
      const h = add(c, [0, out * .58, z * .82], 1)
      m.parts.push(ball(h, .3, 'white', i === 1 && z === 1 ? 'Hydrogen' : ''))
      m.links.push(link(c, h, 'grey', .07))
    }
  })
  // Single bonds run on beyond both ends: the chain is much longer than the picture.
  m.links.push(link(cs[0], add(cs[0], [-step, rise, 0], .9), 'grey', .1), link(cs[carbons - 1], add(cs[carbons - 1], [step, -rise, 0], .9), 'grey', .1))
  for (let k = 0; k < n; k++) {
    const a = cs[2 * k][0] - .6, b = cs[2 * k + 1][0] + .6
    m.links.push(link([a, 2.3, 0], [b, 2.3, 0], 'orange', .06), link([a, 2.3, 0], [a, 1.9, 0], 'orange', .06), link([b, 2.3, 0], [b, 1.9, 0], 'orange', .06))
    if (k === 0) m.parts.push(ball([(a + b) / 2, 2.6, 0], .1, 'orange', 'Repeat unit'))
  }
  // The monomer, ethene, with its double bond.
  const left: Point = [-.75, 5.4, 0], right: Point = [.75, 5.4, 0]
  m.parts.push(ball(left, .45, 'black'), ball(right, .45, 'black', 'Ethene'))
  for (const d of [-.1, .1]) m.links.push(link([-.75, 5.4 + d, 0], [.75, 5.4 + d, 0], 'grey', .07))
  for (const [c, sx] of [[left, -1], [right, 1]] as const) for (const sy of [-1, 1]) {
    const h = add(c, [sx * .55, sy * .85, 0])
    m.parts.push(ball(h, .3, 'white'))
    m.links.push(link(c, h, 'grey', .07))
  }
  m.parts.push(part('cone', [0, 3.7, 0], [.3, .8], 'orange', 'Polymerises', [180, 0, 0]))
  return { model3d: m, text: 'Ethene molecules join to make poly(ethene). Each double bond opens up and bonds to the next molecule.\n' +
    'The chain here has ' + n + ' repeat units, each -CH₂-CH₂-. Real chains have thousands.' }
}

// Isotopes: protons (the same for every isotope of an element) and the neutrons of each.
const isotopes: Record<string, number[]> = { H: [0, 1, 2], C: [6, 7, 8], Cl: [18, 20] }

export function isotopesModel(input: Request3d): Example {
  only(input, 'element')
  const e = element(input.element)
  if (!e || !Object.hasOwn(isotopes, e.symbol)) throw Error('Isotopes are available for hydrogen, carbon and chlorine.')
  const list = isotopes[e.symbol]
  const m = model(e.name + ' · isotopes')
  list.forEach((neutrons, k) => {
    const cx = (k - (list.length - 1) / 2) * 5.6
    const total = e.protons + neutrons, R = .3 * Math.cbrt(total) * 1.25
    for (let i = 0; i < total; i++) {
      const y = 1 - 2 * (i + .5) / total, r = Math.sqrt(1 - y * y), a = i * 2.39996
      const depth = R * Math.cbrt((i % 3 + 1) / 3)
      const proton = Math.floor((i + 1) * e.protons / total) > Math.floor(i * e.protons / total)
      m.parts.push(ball([cx + depth * r * Math.cos(a), depth * y, depth * r * Math.sin(a)], .3, proton ? 'red' : 'grey'))
    }
    const nuc = m.parts.slice(-total)
    nuc.find(p => p.color === 'red')!.label = e.protons + ' protons'
    const first = nuc.find(p => p.color === 'grey')
    if (first) first.label = neutrons + ' neutrons'
    m.parts.push(ball([cx, -3.4, 0], .1, 'grey', e.name + '-' + (e.protons + neutrons)))
  })
  return { model3d: m, text: 'Isotopes are atoms of the same element with the same number of protons (' + e.protons + ') but different numbers of neutrons.\n' +
    'They have the same electrons, so the same chemical properties, but different masses.' }
}

export const chem2Builders = { states, sio2, polyethene, isotopes: isotopesModel }

export function chem2Request(q: string): Request3d | undefined {
  const s = q.toLowerCase()
  if (/\bpoly\(?ethene\)?|\bpolythene\b|\bpolyethylene\b|\bpoly\(ethylene\)/.test(s)) {
    const n = s.match(/\b(\d)\s*(?:repeat|units?|monomers?)|\bn\s*=\s*(\d)/)
    return { template: 'polyethene', ...(n ? { units: Number(n[1] ?? n[2]) } : {}) }
  }
  if (/\bsilicon\s*(?:dioxide|\(iv\) oxide)|\bsio2\b|\bsilica\b/.test(s)) return { template: 'sio2' }
  if (/\bisotopes?\b/.test(s)) {
    const found = ['hydrogen', 'carbon', 'chlorine'].find(w => s.includes(w))
    return { template: 'isotopes', element: found ?? 'carbon' }
  }
  if (/\bstates? of matter\b|\bparticle model\b|\b(solid|liquid|gas)\b.*\bparticles?\b|\bparticles?\b.*\b(solid|liquid|gas)\b/.test(s))
    return { template: 'states', state: s.match(/\b(solid|liquid|gas)\b/)?.[1] ?? 'solid' }
}
