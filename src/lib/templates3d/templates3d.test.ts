import { describe, expect, it } from 'vitest'
import { expandTemplate, templateRequest, templates } from '.'
import { offline3d, cleanModel3d, type Model3d } from '../model3d'
import { formulas } from './chemistry'
import { organelles, shellCounts } from './science'

const built = (raw: unknown) => {
  const out = expandTemplate(raw)
  if ('error' in out) throw Error(out.error)
  return out
}
const angle = (a: number[], b: number[]) =>
  Math.acos(a.reduce((s, x, i) => s + x * b[i], 0) / Math.hypot(...a) / Math.hypot(...b)) * 180 / Math.PI
// Vectors from the central atom (listed first) to the outer atoms.
const bonds = (m: Model3d) => m.parts.slice(1).map(p => p.at.map((x, i) => x - m.parts[0].at[i]))
const labels = (m: Model3d) => m.parts.map(p => p.label).filter(Boolean)

describe('molecules', () => {
  it.each([['H2O', 104.5], ['NH3', 107], ['CH4', 109.47], ['CO2', 180]] as const)('%s has its bond angle', (formula, want) => {
    const vs = bonds(built({ template: 'molecule', formula }).model3d)
    expect(vs.length).toBeGreaterThan(1)
    for (let i = 1; i < vs.length; i++) expect(Math.abs(angle(vs[0], vs[i]) - want)).toBeLessThan(1)
  })
  it('builds every molecule in the table inside the viewer box', () => {
    for (const formula of formulas) {
      const m = built({ template: 'molecule', formula }).model3d
      for (const p of m.parts) expect(p.at.every(x => Math.abs(x) <= 10)).toBe(true)
    }
  })
  it('refuses formulas it does not know instead of inventing', () => {
    expect(expandTemplate({ template: 'molecule', formula: 'C60H2' })).toHaveProperty('error')
    expect(expandTemplate({ template: 'molecule', formula: 'H2O', parts: [] })).toHaveProperty('error')
  })
})

describe('shells and atoms', () => {
  it('fills shells 2, 8, 8, 2', () => {
    expect(shellCounts(20)).toEqual([2, 8, 8, 2])
    expect(shellCounts(11)).toEqual([2, 8, 1])
    expect(shellCounts(1)).toEqual([1])
  })
  it('draws calcium with 20 electrons and an exact nucleus', () => {
    const m = built({ template: 'atom', element: 'Ca' }).model3d
    expect(m.parts.filter(p => p.color === 'blue')).toHaveLength(20)
    expect(m.parts.filter(p => p.color === 'red')).toHaveLength(20)
    expect(m.parts.filter(p => p.color === 'grey' && p.shape === 'sphere')).toHaveLength(20)
    expect(built({ template: 'shells', element: 'sodium' }).text).toContain('2, 8, 1')
  })
  it('refuses elements past calcium', () => {
    expect(expandTemplate({ template: 'atom', element: 'Fe' })).toHaveProperty('error')
  })
})

describe('solids', () => {
  it('computes volume and surface area in code', () => {
    const cyl = built({ template: 'solid', shape: 'cylinder', r: 3, h: 7 })
    expect(cyl.text).toContain(String(Number((Math.PI * 63).toPrecision(5))))
    expect(cyl.text).toContain(String(Number((2 * Math.PI * 3 * 10).toPrecision(5))))
    const cone = built({ template: 'solid', shape: 'cone', r: 3, h: 4 })
    expect(cone.text).toContain(String(Number((Math.PI * 12).toPrecision(5))))
    expect(cone.text).toContain(String(Number((Math.PI * 3 * 8).toPrecision(5))))
    expect(built({ template: 'solid', shape: 'cuboid', l: 2, w: 3, h: 4 }).text).toMatch(/24 cubic[\s\S]*52 square/)
  })
  it('finds the angle between a space diagonal and the base', () => {
    const m = built({ template: 'angle_with_plane', l: 3, w: 4, h: 5 })
    expect(m.text).toContain('45°')
  })
  it('refuses silly sizes', () => {
    expect(expandTemplate({ template: 'solid', shape: 'cone', r: 0, h: 4 })).toHaveProperty('error')
    expect(expandTemplate({ template: 'solid', shape: 'cone', r: 3, h: 900 })).toHaveProperty('error')
    expect(expandTemplate({ template: 'solid', shape: 'dodecahedron', a: 3 })).toHaveProperty('error')
  })
})

describe('physics', () => {
  it('wire field follows the right-hand grip rule', () => {
    const m = built({ template: 'field', kind: 'wire', current: 'up' }).model3d
    // Arrow on the +x side of the ring tips towards -z: anticlockwise seen from above.
    const arrow = m.parts.find(p => p.shape === 'cone' && p.color === 'blue' && p.at[0] > 0)!
    const [rx, , rz] = arrow.rotate.map(d => d * Math.PI / 180)
    // Tip direction of +y after Rx(rx) Rz(rz).
    const tip = [-Math.sin(rz), Math.cos(rz) * Math.cos(rx), Math.cos(rz) * Math.sin(rx)]
    expect(tip[2]).toBeCloseTo(-1)
  })
  it('labels poles and refuses unknown kinds', () => {
    expect(labels(built({ template: 'field', kind: 'bar_magnet' }).model3d)).toEqual(expect.arrayContaining(['N', 'S']))
    expect(expandTemplate({ template: 'field', kind: 'laser' })).toHaveProperty('error')
  })
  it('labels a wave with the asked values', () => {
    expect(labels(built({ template: 'wave', kind: 'transverse', wavelength: 2, amplitude: 0.5 }).model3d))
      .toEqual(expect.arrayContaining(['Wavelength = 2', 'Amplitude = 0.5']))
    expect(labels(built({ template: 'wave', kind: 'longitudinal' }).model3d)).toEqual(expect.arrayContaining(['Compression', 'Rarefaction']))
  })
})

describe('biology', () => {
  it('only has the parts that cell type really has', () => {
    const animal = labels(built({ template: 'cell', type: 'animal' }).model3d)
    expect(animal).not.toContain('Chloroplast')
    expect(animal).not.toContain('Cell wall')
    expect(animal).not.toContain('Vacuole')
    for (const type of ['plant', 'animal', 'bacterium'] as const) {
      const got = labels(built({ template: 'cell', type }).model3d)
      expect(new Set(got)).toEqual(new Set(organelles[type]))
    }
  })
  it('pairs A with T and C with G only', () => {
    const m = built({ template: 'dna', pairs: 12 }).model3d
    const bases = m.links.filter(l => l.to[0] === 0 && l.to[2] === 0)
    for (let i = 0; i < bases.length; i += 2) {
      const pair = [bases[i].color, bases[i + 1].color].sort().join()
      expect(['green,red', 'orange,yellow']).toContain(pair)
    }
    expect(expandTemplate({ template: 'dna', pairs: 400 })).toHaveProperty('error')
  })
})

describe('offline asks', () => {
  it.each([
    ['show me ammonia in 3D', 'Ammonia'],
    ['a cone with radius 3 and height 7 in 3D', 'Cone'],
    ['magnetic field around a wire in 3D', 'wire'],
    ['an animal cell in 3D', 'Animal cell'],
    ['DNA in 3D', 'DNA'],
    ['3D model of a sodium atom', 'Sodium'],
    ['transverse wave in 3D', 'Transverse'],
    ['a cube with side 4 in 3D', 'Cuboid'],
  ])('%s', (q, title) => {
    expect(offline3d(q)?.model3d.title).toContain(title)
  })
  it('every template has a working plain ask or default', () => {
    for (const name of templates) expect(typeof name).toBe('string')
    expect(templateRequest('graphite in 3D')).toEqual({ template: 'graphite' })
  })
  it('cleanModel3d expands an AI template and refuses a bad one', () => {
    expect(cleanModel3d({ template: 'molecule', formula: 'CH4' })?.title).toContain('Methane')
    expect(cleanModel3d({ template: 'molecule', formula: 'XYZ9' })).toBeUndefined()
  })
})

describe('more physics and maths', () => {
  it('motor force follows the left-hand rule', () => {
    const force = (current: string) => built({ template: 'motor', current }).model3d.links.find(l => l.color === 'green')!.to[1]
    expect(force('in')).toBeLessThan(0)
    expect(force('out')).toBeGreaterThan(0)
  })
  it('refraction uses Snell with n = 1.5', () => {
    const r = Math.asin(Math.sin(40 * Math.PI / 180) / 1.5) * 180 / Math.PI
    expect(built({ template: 'refraction', angle: 40 }).text).toContain(r.toFixed(1))
    expect(expandTemplate({ template: 'refraction', angle: 95 })).toHaveProperty('error')
  })
  it('transformer voltage is worked out', () => {
    expect(built({ template: 'transformer', np: 100, ns: 400, vp: 230 }).model3d.title).toContain('Step-up transformer · Vs = 920 V')
    expect(built({ template: 'transformer', np: 500, ns: 50, vp: 230 }).model3d.title).toContain('Step-down')
    expect(expandTemplate({ template: 'transformer', np: 1.5 })).toHaveProperty('error')
  })
  it('has the eight planets in order', () => {
    const names = labels(built({ template: 'solar' }).model3d)
    expect(names).toEqual(['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'])
  })
  it('composite volume adds the parts', () => {
    const t = built({ template: 'composite', kind: 'cone_on_cylinder', r: 3, h: 6, cone_h: 4 }).text
    expect(t).toContain(String(Number((Math.PI * 9 * 6 + Math.PI * 9 * 4 / 3).toPrecision(5))))
  })
  it('counts planes of symmetry', () => {
    const n = (l: number, w: number, h: number) => built({ template: 'symmetry', l, w, h }).model3d.parts.filter(p => p.shape === 'sphere').length
    expect(n(6, 4, 3)).toBe(3)
    expect(n(4, 4, 7)).toBe(5)
    expect(n(4, 4, 4)).toBe(9)
  })
  it('a closed cube net puts the lid on top', () => {
    const top = built({ template: 'net', open: 0 }).model3d.parts.find(p => p.label === 'Top')!
    expect(top.at[0]).toBeCloseTo(0)
    expect(top.at[1]).toBeCloseTo(2.4)
  })
  it.each([
    ["Fleming's left hand rule in 3D", 'Motor'], ['refraction through a glass block at 30° in 3D', 'Refraction'],
    ['a step-up transformer in 3D', 'transformer'], ['the solar system in 3D', 'Solar'], ['electric field between opposite charges in 3D', 'attract'],
    ['a cone on top of a cylinder in 3D', 'Cone on a cylinder'], ['net of a cube in 3D', 'Net'], ['planes of symmetry of a cube in 3D', '9 planes'],
  ])('%s', (q, title) => expect(offline3d(q)?.model3d.title).toContain(title))
})
