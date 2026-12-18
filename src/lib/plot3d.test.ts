import { expect, it } from 'vitest'
import { sampleCurve, sampleSurface } from './plot3d'
import type { Surface } from './model3d'

const plane: Surface = { z: 'x + 2y', x: [-4, 4], y: [-3, 3], color: 'red' }

it('clips the faces and ink to the same box, preserving the plane equation at the cuts', () => {
  const { triangles, ink } = sampleSurface(plane, [-1, 1])
  for (const vertices of [triangles, ink]) {
    expect(vertices.length).toBeGreaterThan(1000)
    expect(vertices.every(v => Math.abs(v) <= 1)).toBe(true)
    expect(vertices.every((v, i) => i % 3 !== 2 || Math.abs(v - vertices[i - 2] - 2 * vertices[i - 1]) < 1e-8)).toBe(true)
  }
})

it('samples 64 by 64 cells and leaves holes for undefined values and poles', () => {
  expect(sampleSurface({ ...plane, z: '0' }, [-2, 2]).triangles.length).toBe(64 * 64 * 6 * 3)
  expect(sampleSurface({ ...plane, z: 'sqrt(-1)' }, [-2, 2]).triangles).toEqual([])
  const { triangles } = sampleSurface({ ...plane, z: '1/x' }, [-2, 2])
  expect(triangles.length).toBeGreaterThan(0)
  expect(triangles.every((v, i) => i % 3 !== 0 || Math.abs(v) >= .5)).toBe(true)
})

it('splits parametric curves where they leave the plot without connecting across the gap', () => {
  const paths = sampleCurve({ x: 't', y: '0', z: '1/t', t: [-2, 2], color: 'black' }, [-2, 2])
  expect(paths).toHaveLength(2)
  expect(paths[0].at(-1)).toEqual([-.5, 0, -2])
  expect(paths[1][0]).toEqual([.5, 0, 2])
})
