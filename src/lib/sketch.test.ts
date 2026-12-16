import { expect, test } from 'vitest'
import { cleanDrawing, drawingSkeleton } from './sketch'

test('a messy drawing reply is cleaned, never trusted', () => {
  const d = cleanDrawing({ parts: [
    { kind: 'curve', points: [[0, 100], [50, 0], [100, 100]] },
    { kind: 'circle', x: 50, y: 50, r: 10, color: 'red' },
    { kind: 'line', points: [[1, 1]] }, // one point: dropped
    { kind: 'rect', x: 'a', y: 0, w: 5, h: 5 }, // bad number: dropped
    { kind: 'text', x: 500, y: 20, text: 'vertex' }, // clamped into the box
    { kind: 'blob', x: 1 }, // unknown kind: dropped
  ] })!
  expect(d.parts.map((p) => p.kind)).toEqual(['curve', 'circle', 'text'])
  expect(d.parts[2]).toMatchObject({ x: 110 })
  expect(cleanDrawing({ parts: [] })).toBeUndefined()
  expect(cleanDrawing('nope')).toBeUndefined()
})

test('a drawing becomes board elements in the right place and size', () => {
  const [curve, circle] = drawingSkeleton({ parts: [
    { kind: 'curve', points: [[0, 100], [50, 0], [100, 100]] },
    { kind: 'circle', x: 50, y: 50, r: 10, color: 'red' },
  ] }, 10, 20, 200)
  expect(curve).toMatchObject({ type: 'line', x: 10, y: 220, points: [[0, 0], [100, -200], [200, 0]], roundness: { type: 2 } })
  expect(circle).toMatchObject({ type: 'ellipse', x: 90, y: 100, width: 40, height: 40, strokeColor: '#e03131' })
})
