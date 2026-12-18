import { afterEach, describe, expect, it, vi } from 'vitest'
import { askBoard } from './blob'
import { cleanModel3d, offline3d, wants3d } from './model3d'

const sphere = { shape: 'sphere', at: [0, 0, 0], size: [1], color: 'red', label: ' Oxygen ' }

describe('board requests', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('asks the drawing model only for requested models, and ignores unsolicited or invalid ones', async () => {
    const reply = (parts: unknown[]) => Response.json({
      brain: 'openrouter', text: JSON.stringify({ text: 'A normal answer', model3d: { parts } }),
    })
    const mock = vi.fn().mockResolvedValueOnce(reply([sphere])).mockResolvedValueOnce(reply([sphere]))
      .mockResolvedValueOnce(reply([{}])).mockRejectedValueOnce(new Error('Offline'))
    vi.stubGlobal('fetch', mock)
    const normal = await askBoard('What is methane?', '')
    expect(normal.model3d).toBeUndefined()
    const regular = JSON.parse(mock.mock.calls[0][1].body)
    expect(regular.draw).toBe(false)
    expect(regular.system).not.toContain('"model3d"')
    const q = 'Methane in 3D'
    const model = await askBoard(q, '')
    expect(model.model3d).toEqual(cleanModel3d({ parts: [sphere] }))
    const requested = JSON.parse(mock.mock.calls[1][1].body)
    expect(requested.draw).toBe(true)
    expect(requested.system).toContain('"model3d"')
    const invalid = await askBoard(q, '')
    expect(invalid.text).toBe('A normal answer')
    expect(invalid.model3d).toBeUndefined()
    expect(await askBoard(q, '')).toEqual({ ...offline3d(q), brain: 'rules' })
  })
})

describe('3D requests', () => {
  it.each(['3D', 'show me a 3-D model of a cell', 'Rotate a cylinder', 'hologram of DNA',
    'What does the solar system look like in 3d?', 'three dimensional methane'])('recognises %s', q => {
    expect(wants3d(q)).toBe(true)
  })
  it.each(['draw a cell', 'H2O', 'quiz me on methane', '3days', 'does the Earth spin around its axis?'])('leaves %s alone', q => {
    expect(wants3d(q)).toBe(false)
    expect(offline3d(q)).toBeUndefined()
  })
})

describe('model sanitising', () => {
  it('accepts every primitive, rotations and links', () => {
    const parts = ['box', 'capsule', 'cylinder', 'cone', 'torus'].map(shape =>
      ({ ...sphere, shape, size: [2, 1, 3], rotate: [90, 0, -45] }))
    const link = { from: [0, 0, 0], to: [0, 3, 0], radius: .2, color: 'green' }
    const m = cleanModel3d({ title: ' Demo ', parts: [sphere, ...parts], links: [link] })!
    expect(m.title).toBe('Demo')
    expect(m.parts).toHaveLength(6)
    expect(m.parts[0]).toEqual({ ...sphere, label: 'Oxygen', rotate: [0, 0, 0] })
    expect(m.parts[1].rotate).toEqual([90, 0, -45])
    expect(m.links).toEqual([link])
  })
  it('ignores unusable models without throwing', () => {
    for (const value of [null, undefined, 3, {}, 'oops', { parts: true }, { parts: [] },
      { get parts() { throw Error() } }, { parts: [null, 7, {}, { ...sphere, shape: 'constructor' },
        { ...sphere, size: [-1] }, { ...sphere, size: [Infinity] }, { ...sphere, at: [0, NaN, 0] },
        { ...sphere, at: [1, '3', 4] }, { ...sphere, shape: 'box' }] }])
      expect(cleanModel3d(value)).toBeUndefined()
  })
  it('bounds coordinates, dimensions, labels, counts and radii after filtering', () => {
    const part = { ...sphere, at: [45, -99, 2], rotate: [900, 0, 0], size: [200], color: '__proto__', label: 'a'.repeat(90) }
    const link = { from: [0, 0, 0], to: [0, 30, 0], radius: 30 }
    const m = cleanModel3d({ parts: [null, ...Array(101).fill(part)],
      links: [null, {}, { ...link, from: link.to }, ...Array(200).fill(link)] })!
    expect(m.parts).toHaveLength(80)
    expect(m.parts[0]).toMatchObject({ at: [10, -10, 2], size: [10], rotate: [360, 0, 0], color: 'blue' })
    expect(m.parts[0].label.length).toBe(32)
    expect(m.links).toHaveLength(120)
    expect(m.links[0]).toEqual({ ...link, to: [0, 10, 0], radius: 2, color: 'grey' })
  })
})

describe('offline models', () => {
  it.each([['H₂O', 2, 104.5], ['methane', 4, 109.47]] as const)('builds %s with the right angles', (name, count, angle) => {
    const model = offline3d(name + ' in 3D')!.model3d
    expect(cleanModel3d(model)).toEqual(model)
    expect(model.links).toHaveLength(count)
    model.links.forEach(({ to: a }, i) => {
      for (const { to: b } of model.links.slice(i + 1)) {
        const dot = a.reduce((sum, x, k) => sum + x * b[k], 0)
        expect(Math.acos(dot / Math.hypot(...a) / Math.hypot(...b)) * 180 / Math.PI).toBeCloseTo(angle, 1)
      }
    })
  })
  it('has two backbones and ten paired rungs, with no substitute for unknown subjects', () => {
    const dna = offline3d('DNA hologram')!.model3d
    expect(cleanModel3d(dna)).toEqual(dna)
    expect(dna.parts).toHaveLength(20)
    expect(dna.links).toHaveLength(38)
    expect(offline3d('3D model of Jupiter')).toBeUndefined()
  })
})
