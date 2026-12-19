import { describe, expect, it } from 'vitest'
import { biologyBuilders, bioRequest } from './biology'
import { chem2Builders, chem2Request } from './chem2'
import type { Request3d } from './parts'

const all = { ...biologyBuilders, ...chem2Builders } as Record<string, (i: Request3d) => ReturnType<typeof biologyBuilders.heart>>
const build = (template: string, input: Request3d = {}) => all[template]({ template, ...input }).model3d
const labels = (template: string, input: Request3d = {}) => build(template, input).parts.map(p => p.label).filter(Boolean)
const nearest = (pts: number[][]) => pts.map((p, i) => Math.min(...pts.filter((_, j) => j !== i).map(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))))
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const spread = (v: number[]) => Math.max(...v) - Math.min(...v)

describe('every T2 template', () => {
  const asks: [string, Request3d][] = [['heart', {}], ['heart', { valves: false }], ['leaf', {}], ['neuron', {}], ['rbc', {}], ['villus', {}], ['alveolus', {}], ['eye', {}],
    ['states', { state: 'solid' }], ['states', { state: 'liquid' }], ['states', { state: 'gas' }], ['sio2', {}], ['polyethene', { units: 6 }], ['isotopes', { element: 'Cl' }]]
  it.each(asks)('%s %j stays in bounds and inside the part limits', (template, input) => {
    const m = build(template, input)
    expect(m.parts.length).toBeLessThanOrEqual(80)
    expect(m.links.length).toBeLessThanOrEqual(120)
    for (const p of m.parts) {
      expect(p.at.every(x => Math.abs(x) <= 10)).toBe(true)
      expect(p.label.length).toBeLessThanOrEqual(24)
    }
    for (const l of m.links) expect([...l.from, ...l.to].every(x => Math.abs(x) <= 10)).toBe(true)
  })
  it('refuses unexpected fields', () => {
    for (const t of Object.keys(all)) expect(() => all[t]({ template: t, extra: 1 })).toThrow()
  })
})

describe('biology', () => {
  it('heart has exactly four chambers and the main vessels', () => {
    const l = labels('heart')
    expect(l.filter(x => /atrium|ventricle/.test(x))).toEqual(['Right atrium', 'Left atrium', 'Right ventricle', 'Left ventricle'])
    for (const v of ['Aorta', 'Pulmonary artery', 'Vena cava', 'Pulmonary vein', 'Septum']) expect(l).toContain(v)
    expect(l.filter(x => /valve/.test(x))).toHaveLength(4)
  })
  it('heart valves are optional, and the left wall is thicker', () => {
    expect(labels('heart', { valves: false }).some(x => /valve/.test(x))).toBe(false)
    const tori = build('heart').parts.filter(p => p.shape === 'torus')
    expect(tori).toHaveLength(2)
    const [right, left] = tori
    expect(left.size[1]).toBeGreaterThan(2 * right.size[1])
    expect(() => build('heart', { valves: 'yes' })).toThrow()
  })
  it('oxygenated blood is red and deoxygenated is blue', () => {
    const color = (name: string) => build('heart').parts.find(p => p.label === name)!.color
    for (const n of ['Left atrium', 'Left ventricle', 'Aorta', 'Pulmonary vein']) expect(color(n)).toBe('red')
    for (const n of ['Right atrium', 'Right ventricle', 'Vena cava', 'Pulmonary artery']) expect(color(n)).toBe('blue')
  })
  it('red blood cell has no nucleus', () => {
    const m = build('rbc')
    expect(labels('rbc').some(x => /nucleus/i.test(x))).toBe(false)
    expect(m.parts.some(p => p.color === 'purple')).toBe(false)
  })
  it('leaf has its layers, stoma, guard cells and both vein tissues', () => {
    expect(labels('leaf')).toEqual(expect.arrayContaining(['Upper epidermis', 'Palisade cells', 'Spongy mesophyll', 'Air space', 'Stoma', 'Guard cells', 'Xylem', 'Phloem']))
    const y = (name: string) => build('leaf').parts.find(p => p.label === name)!.at[1]
    expect(y('Upper epidermis')).toBeGreaterThan(y('Palisade cells'))
    expect(y('Palisade cells')).toBeGreaterThan(y('Spongy mesophyll'))
    expect(y('Xylem')).toBeGreaterThan(y('Phloem'))
  })
  it('neuron has myelin segments with gaps and nerve endings', () => {
    const m = build('neuron')
    expect(labels('neuron')).toEqual(expect.arrayContaining(['Dendrites', 'Cell body', 'Myelin sheath', 'Nerve endings']))
    expect(m.parts.filter(p => p.shape === 'capsule')).toHaveLength(4)
  })
  it('maps plain asks, and leaves other cells to the existing templates', () => {
    expect(bioRequest('show me the heart')).toEqual({ template: 'heart' })
    expect(bioRequest('red blood cell')).toEqual({ template: 'rbc' })
    expect(bioRequest('alveoli')).toEqual({ template: 'alveolus' })
    expect(bioRequest('a plant cell')).toBeUndefined()
    expect(bioRequest('a cone')).toBeUndefined()
  })
})

describe('chemistry', () => {
  it('states differ in order and spacing', () => {
    const gaps = Object.fromEntries((['solid', 'liquid', 'gas'] as const).map(state => {
      const parts = build('states', { state }).parts.filter(p => p.shape === 'sphere' && p.color === 'blue')
      return [state, { n: parts.length, near: nearest(parts.map(p => p.at)) }]
    }))
    expect(spread(gaps.solid.near)).toBeLessThan(1e-9) // regular lattice
    expect(spread(gaps.liquid.near)).toBeGreaterThan(.01) // random
    expect(mean(gaps.gas.near)).toBeGreaterThan(2 * mean(gaps.liquid.near))
    expect(mean(gaps.liquid.near)).toBeLessThan(1.6)
    expect(gaps.gas.n).toBeLessThan(gaps.liquid.n)
    expect(gaps.liquid.n).toBeLessThan(gaps.solid.n)
    expect(build('states', { state: 'gas' }).parts.map(p => p.at.join())).toEqual(build('states', { state: 'gas' }).parts.map(p => p.at.join()))
  })
  it('refuses a state that does not exist', () => {
    expect(() => build('states', { state: 'plasma' })).toThrow()
    expect(() => build('states')).toThrow()
  })
  it('silicon dioxide gives four oxygens to every silicon', () => {
    const m = build('sio2')
    const si = m.parts.filter(p => p.color === 'orange'), ox = m.parts.filter(p => p.color === 'red')
    expect(si).toHaveLength(5)
    const touching = (a: number[], b: number[]) => m.links.some(l => (l.from.join() === a.join() && l.to.join() === b.join()) || (l.to.join() === a.join() && l.from.join() === b.join()))
    // The centre silicon has four oxygens bonded; each outer silicon has all four (one shared with the centre).
    for (const s of si) expect(ox.filter(o => touching(s.at, o.at))).toHaveLength(4)
  })
  it.each([2, 4, 6])('poly(ethene) with %i units has that many repeat units and 2n carbons', n => {
    const m = build('polyethene', { units: n })
    const brackets = m.parts.filter(p => p.label === 'Repeat unit')
    expect(brackets).toHaveLength(1)
    expect(m.links.filter(l => l.color === 'orange' && l.from[1] === l.to[1])).toHaveLength(n)
    const chain = m.parts.filter(p => p.color === 'black' && p.at[1] < 2)
    expect(chain).toHaveLength(2 * n)
    expect(m.parts.filter(p => p.color === 'white' && p.at[1] < 2)).toHaveLength(4 * n)
  })
  it('refuses a bad number of repeat units', () => {
    for (const units of [1, 7, 2.5, '3']) expect(() => build('polyethene', { units })).toThrow()
  })
  it('isotopes share protons and differ in neutrons', () => {
    const counts = (element: string) => {
      const m = build('isotopes', { element })
      const nuclei: Record<number, { red: number; grey: number }> = {}
      for (const p of m.parts) {
        if (p.shape !== 'sphere' || p.size[0] !== .3) continue
        const k = Math.round(p.at[0] / 5.6 * 2)
        nuclei[k] ??= { red: 0, grey: 0 }
        nuclei[k][p.color === 'red' ? 'red' : 'grey']++
      }
      return Object.entries(nuclei).sort((a, b) => +a[0] - +b[0]).map(e => e[1])
    }
    expect(counts('C').map(n => [n.red, n.grey])).toEqual([[6, 6], [6, 7], [6, 8]])
    expect(counts('Cl').map(n => [n.red, n.grey])).toEqual([[17, 18], [17, 20]])
    expect(counts('hydrogen').map(n => [n.red, n.grey])).toEqual([[1, 0], [1, 1], [1, 2]])
    expect(() => build('isotopes', { element: 'Na' })).toThrow()
  })
  it('maps plain asks', () => {
    expect(chem2Request('states of matter, gas')).toEqual({ template: 'states', state: 'gas' })
    expect(chem2Request('draw silicon dioxide')).toEqual({ template: 'sio2' })
    expect(chem2Request('poly(ethene) with 3 repeat units')).toEqual({ template: 'polyethene', units: 3 })
    expect(chem2Request('isotopes of chlorine')).toEqual({ template: 'isotopes', element: 'chlorine' })
    expect(chem2Request('water')).toBeUndefined()
  })
})
