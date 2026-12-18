import { expect, test } from 'vitest'
import { cleanGraph, compile, graphDrawing } from './graph'

const at = (src: string, x: number) => compile(src)!(x)

test('reads school maths safely', () => {
  expect(at('x^2 - 4', 2)).toBeCloseTo(0)
  expect(at('-x^2', 3)).toBeCloseTo(-9)
  expect(at('2x + 1', 3)).toBeCloseTo(7)
  expect(at('2(x+1)', 1)).toBeCloseTo(4)
  expect(at('sin(x)', Math.PI / 2)).toBeCloseTo(1)
  expect(at('3sin(x)', -Math.PI / 2)).toBeCloseTo(-3)
  expect(at('x^-1', 4)).toBeCloseTo(0.25)
  expect(at('2^-1', 0)).toBeCloseTo(0.5)
  expect(at('y = x² − 4', 1)).toBeCloseTo(-3)
  expect(at('1/x', 2)).toBeCloseTo(0.5)
  expect(compile('alert(1)')).toBeNull()
  expect(compile('x +* )')).toBeNull()
})

const labels = (src: string[], x: [number, number]) => graphDrawing({ functions: src, x }).parts.filter((p) => p.kind === 'text').map((p) => (p as { text: string }).text)

test('y = x^2 - 4 crosses at (-2, 0), (2, 0) and (0, -4), computed, not guessed', () => {
  const l = labels(['x^2 - 4'], [-4, 4])
  expect(l).toEqual(expect.arrayContaining(['(-2, 0)', '(2, 0)', '(0, -4)', 'y = x^2 - 4']))
})

test('sin x is the right way up and its crossing with x^2 is found', () => {
  const d = graphDrawing({ functions: ['sin(x)', 'x^2'], x: [-3, 3] })
  const sinCurve = { points: d.parts.filter((p) => p.kind === 'curve' && p.color === 'blue').flatMap((p) => (p as { points: [number, number][] }).points) }
  // just right of 0, sin x is positive: higher on the board means a smaller y in the 0 to 100 box
  const mid = sinCurve.points.find(([x]) => x > 55 && x < 65)!
  const zero = sinCurve.points.reduce((a, b) => (Math.abs(b[0] - 50) < Math.abs(a[0] - 50) ? b : a))
  expect(mid[1]).toBeLessThan(zero[1])
  expect(labels(['sin(x)', 'x^2'], [-3, 3])).toEqual(expect.arrayContaining(['(0.88, 0.77)']))
})

test('a bad graph spec is ignored', () => {
  expect(cleanGraph({ functions: ['rm -rf'] })).toBeUndefined()
  expect(cleanGraph({ functions: ['x^2'], x: [3, 1] })?.x).toBeUndefined()
})
