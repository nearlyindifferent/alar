import { ball, fmt, link, model, only, part, path, rad, type Example, type Point, type Request3d } from './parts'
import { arrowHead } from './science'

const whole = (v: unknown, lo: number, hi: number, what: string) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw Error(what + ' must be from ' + lo + ' to ' + hi + '.')
  return v
}

/** Motor effect. Field N to S along +x, current along z. F = I x B (Fleming's left-hand rule). */
export function motor(input: Request3d): Example {
  only(input, 'current')
  const into = (input.current ?? 'in') === 'in'
  if (input.current !== undefined && input.current !== 'in' && input.current !== 'out') throw Error('Current must be in or out.')
  const m = model('Motor effect · force on a wire in a magnetic field')
  m.parts.push(part('box', [-5, 0, 0], [2, 4, 3], 'red', 'N'), part('box', [5, 0, 0], [2, 4, 3], 'blue', 'S'))
  for (const y of [-1.4, 1.4]) for (const z of [-.9, .9]) {
    m.links.push(link([-3.8, y, z], [3.4, y, z], 'blue', .04))
    arrowHead(m, [2.4, y, z], [1, 0, 0], 'blue', y > 0 && z > 0 ? 'Field' : '')
  }
  // The camera looks down -z, so "into the page" is -z. (-z) x (+x) = -y: the force is down.
  const iz = into ? -1 : 1, fy = into ? -1 : 1
  m.parts.push(part('cylinder', [0, 0, 0], [.2, 8], 'orange', '', [90, 0, 0]))
  arrowHead(m, [0, 0, 4.2 * iz], [0, 0, iz], 'orange', 'Current')
  m.links.push(link([0, 0, 0], [0, 3.2 * fy, 0], 'green', .12))
  arrowHead(m, [0, 3.6 * fy, 0], [0, fy, 0], 'green', 'Force')
  return { model3d: m, text: "Fleming's left-hand rule: First finger = Field, seCond finger = Current, thuMb = Motion (force).\nHere the current flows " +
    (into ? 'into' : 'out of') + ' the page, so the wire is pushed ' + (into ? 'down' : 'up') + '.\nReverse the current or the field and the force reverses.' }
}

/** Light entering a glass block (n = 1.5). Snell's law: sin i = n sin r. */
export function refraction(input: Request3d): Example {
  only(input, 'angle')
  const i = input.angle === undefined ? 40 : whole(input.angle, 5, 80, 'The angle of incidence')
  const n = 1.5, r = Math.asin(Math.sin(i * rad) / n) / rad
  const m = model('Refraction in a glass block · i = ' + fmt(i) + '°, r ≈ ' + fmt(Number(r.toFixed(1))) + '°')
  // Block edges as lines, so the ray inside stays visible.
  const X = 4.5, Y = 2, Z = 1.5
  for (const z of [-Z, Z]) path(m, [[-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z], [-X, -Y, z]], 'grey', .06)
  for (const [x, y] of [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]) m.links.push(link([x, y, -Z], [x, y, Z], 'grey', .06))
  m.parts.push(ball([-X, -Y, Z], .1, 'grey', 'Glass block'))
  const top: Point = [-1.5, Y, 0]
  const start: Point = [top[0] - 5 * Math.sin(i * rad), Y + 5 * Math.cos(i * rad), 0]
  const bottom: Point = [top[0] + 2 * Y * Math.tan(r * rad), -Y, 0]
  const out: Point = [bottom[0] + 3 * Math.sin(i * rad), -Y - 3 * Math.cos(i * rad), 0]
  m.links.push(link(start, top, 'red', .07), link(top, bottom, 'red', .07), link(bottom, out, 'red', .07))
  arrowHead(m, [(start[0] + top[0]) / 2, (start[1] + top[1]) / 2, 0], [top[0] - start[0], top[1] - start[1], 0], 'red', 'Ray')
  for (const [x, y] of [top, bottom]) path(m, [[x, y + 1.8, 0], [x, y - 1.8, 0]], 'black', .03)
  m.parts.push(ball([top[0], Y + 1.9, 0], .08, 'black', 'Normal'))
  m.parts.push(ball([top[0] - .9 * Math.sin(i / 2 * rad), Y + 1.4, 0], .1, 'orange', 'i = ' + fmt(i) + '°'))
  m.parts.push(ball([top[0] + .9 * Math.sin(r / 2 * rad) + .2, Y - 1.4, 0], .1, 'orange', 'r ≈ ' + r.toFixed(1) + '°'))
  return { model3d: m, text: 'Light slows down in glass, so it bends towards the normal.\nsin i = n sin r with n = 1.5 for glass: i = ' + fmt(i) + '° gives r ≈ ' + r.toFixed(1) + '°.\nIt leaves parallel to the way it came in.' }
}

/** Transformer. Vs / Vp = Ns / Np, worked out here, never by the AI. */
export function transformer(input: Request3d): Example {
  only(input, 'np', 'ns', 'vp')
  const np = whole(input.np ?? 100, 1, 100000, 'Primary turns'), ns = whole(input.ns ?? 400, 1, 100000, 'Secondary turns')
  const vp = whole(input.vp ?? 230, .1, 1e6, 'Primary voltage')
  if (!Number.isInteger(np) || !Number.isInteger(ns)) throw Error('Turns must be whole numbers.')
  const vs = vp * ns / np
  const kind = ns > np ? 'Step-up' : ns < np ? 'Step-down' : 'Equal-turns'
  const m = model(kind + ' transformer · Vs = ' + fmt(vs) + ' V')
  const S = 3.5
  m.parts.push(part('box', [0, S, 0], [2 * S + 1, 1, 1], 'grey', 'Iron core'), part('box', [0, -S, 0], [2 * S + 1, 1, 1], 'grey'),
    part('box', [-S, 0, 0], [1, 2 * S - 1, 1], 'grey'), part('box', [S, 0, 0], [1, 2 * S - 1, 1], 'grey'))
  const most = Math.max(np, ns), rings = (t: number) => Math.max(2, Math.round(10 * t / most))
  for (const [x, turns, label] of [[-S, np, 'Primary: ' + np + ' turns'], [S, ns, 'Secondary: ' + ns + ' turns']] as const) {
    const k = rings(turns)
    for (let j = 0; j < k; j++) m.parts.push(part('torus', [x, -2.4 + 4.8 * (j + .5) / k, 0], [.85, .09], 'orange', j === k - 1 ? label : '', [90, 0, 0]))
  }
  m.parts.push(ball([-S - 2.2, 0, 0], .1, 'black', 'Vp = ' + fmt(vp) + ' V'), ball([S + 2.2, 0, 0], .1, 'black', 'Vs = ' + fmt(vs) + ' V'))
  return { model3d: m, text: 'Vs / Vp = Ns / Np.\nVs = ' + fmt(vp) + ' × ' + ns + ' / ' + np + ' = ' + fmt(vs) + ' V.\nA transformer only works with alternating current.' }
}

const planets: [string, number, number][] = [
  ['Mercury', .22, 2.2], ['Venus', .34, 3], ['Earth', .36, 3.8], ['Mars', .26, 4.6],
  ['Jupiter', .8, 6], ['Saturn', .68, 7.3], ['Uranus', .48, 8.4], ['Neptune', .46, 9.4],
]
export function solar(input: Request3d): Example {
  only(input)
  const m = model('Solar system · order of the planets, not to scale')
  m.parts.push(ball([0, 0, 0], 1.25, 'yellow', 'Sun'))
  const colour = ['grey', 'orange', 'blue', 'red', 'orange', 'yellow', 'blue', 'blue'] as const
  planets.forEach(([name, size, orbit], i) => {
    m.parts.push(part('torus', [0, 0, 0], [orbit, .025], 'grey'))
    const a = i * 1.9
    const at: Point = [orbit * Math.cos(a), orbit * Math.sin(a), 0]
    m.parts.push(ball(at, size, colour[i], name))
    if (name === 'Saturn') m.parts.push(part('torus', at, [size * 1.6, .07], 'yellow', '', [60, 0, 0]))
  })
  return { model3d: m, text: 'Order from the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.\nThe four inner planets are rocky; the four outer ones are gas giants.\nSizes and distances are not to scale.' }
}

/** Electric field lines: out of +, into -. */
export function charges(input: Request3d): Example {
  only(input, 'signs')
  const signs = input.signs ?? '+'
  if (!['+', '-', '+-', '++', '--'].includes(signs as string)) throw Error('Signs must be +, -, +-, ++ or --.')
  const s = signs as string
  const m = model('Electric field · ' + (s.length === 1 ? 'a single ' + (s === '+' ? 'positive' : 'negative') + ' charge' : s === '+-' ? 'opposite charges attract' : 'like charges repel'))
  const at = s.length === 1 ? [[0, 0, 0] as Point] : [[-3, 0, 0] as Point, [3, 0, 0] as Point]
  at.forEach((p, k) => m.parts.push(ball(p, .55, s[k] === '+' ? 'red' : 'blue', s[k] === '+' ? 'Positive' : 'Negative')))
  if (s === '+-') {
    // Arcs from + to -, arrows pointing towards the negative charge.
    for (const h of [0, 1.2, 2.6, 4.2, -1.2, -2.6, -4.2]) {
      const pts: Point[] = []
      for (let j = 0; j <= 16; j++) {
        const t = j / 16, x = -3 + 6 * t
        pts.push([x, h * Math.sin(Math.PI * t), 0])
      }
      path(m, pts, 'black', .035)
      arrowHead(m, [0, h, 0], [1, 0, 0], 'black', h === 2.6 ? 'Field line' : '')
    }
    return { model3d: m, text: 'Field lines start on the positive charge and end on the negative charge.\nThe charges attract.' }
  }
  for (const [k, c] of at.entries()) {
    const out = s[k] === '+' ? 1 : -1
    for (let j = 0; j < 12; j++) {
      const a = j * 30 * rad, d: Point = [Math.cos(a), Math.sin(a), 0]
      // With two like charges, skip the lines that would run into each other: that gap is the neutral point.
      if (at.length === 2 && d[0] * (k === 0 ? 1 : -1) > .8) continue
      const from: Point = [c[0] + .8 * d[0], c[1] + .8 * d[1], 0], to: Point = [c[0] + 4 * d[0], c[1] + 4 * d[1], 0]
      m.links.push(link(from, to, 'black', .035))
      arrowHead(m, [c[0] + 2.6 * d[0], c[1] + 2.6 * d[1], 0], [d[0] * out, d[1] * out, 0], 'black', j === 3 && k === 0 ? 'Field line' : '')
    }
  }
  if (at.length === 2) m.parts.push(ball([0, 0, 0], .12, 'grey', 'Neutral point'))
  return { model3d: m, text: at.length === 1 ? 'Field lines point away from a positive charge and towards a negative one.'
    : 'Like charges repel. Between them is a neutral point where the fields cancel.' }
}

export function physics2Request(q: string): Request3d | undefined {
  const s = q.toLowerCase()
  if (/\b(motor effect|fleming|left[- ]hand rule|force on a (?:current[- ]carrying )?(?:wire|conductor))\b/.test(s)) return { template: 'motor', ...(/\bout\b/.test(s) ? { current: 'out' } : {}) }
  if (/\b(refraction|refract\w*|glass block|snell)\b/.test(s)) {
    const a = s.match(/(\d+(?:\.\d+)?)\s*(?:°|deg)/)?.[1]
    return { template: 'refraction', ...(a ? { angle: Number(a) } : {}) }
  }
  if (/\btransformer\b/.test(s)) {
    const r: Request3d = { template: 'transformer' }
    const np = s.match(/(\d+)\s*(?:turns\s*)?(?:on the\s*)?primary|primary[^\d]{0,20}(\d+)/), ns = s.match(/(\d+)\s*(?:turns\s*)?(?:on the\s*)?secondary|secondary[^\d]{0,20}(\d+)/)
    const vp = s.match(/(\d+(?:\.\d+)?)\s*v\b/)
    if (np) r.np = Number(np[1] ?? np[2])
    if (ns) r.ns = Number(ns[1] ?? ns[2])
    if (vp) r.vp = Number(vp[1])
    return r
  }
  if (/\b(solar system|planets)\b/.test(s)) return { template: 'solar' }
  if (/\b(electric field|charges?)\b/.test(s) && /\b(field|charges)\b/.test(s)) {
    const signs = /\b(opposite|unlike|positive and negative|attract)\b/.test(s) ? '+-' : /\b(two positive|like charges|repel)\b/.test(s) ? '++'
      : /\btwo negative\b/.test(s) ? '--' : /\bnegative\b/.test(s) ? '-' : '+'
    return { template: 'charges', signs }
  }
}
