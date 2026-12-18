import { describe, expect, it } from 'vitest'
import { mathExpr } from './mathExpr'

describe('mathExpr', () => {
  it.each([
    ['x² − y²', -5], ['2xy + 3sin(pi/2)', 15], ['sin(x) cos(y)', Math.sin(2) * Math.cos(3)],
    ['(x+1)(y-1)t', 24], ['2^-2', .25], ['-x^2', -4], ['(-x)^2', 4], ['2^3^2', 512],
    ['.5 + 1e-2 + 2e', .51 + 2 * Math.E], ['sqrt(abs(-9)) + floor(2.7)', 5],
    ['ln(exp(t))+log(100)', 6], ['asin(1)+acos(0)+atan(1)', Math.PI * 1.25],
    ['tan(π/4)', 1], ['2*3/4-1+3', 3.5],
  ] as const)('computes %s', (expr, expected) => {
    expect(mathExpr(expr)!(2, 3, 4)).toBeCloseTo(expected, 10)
  })
  it('limits the variables to the plot type and leaves domain holes for the sampler', () => {
    expect(mathExpr('t', 'xy')).toBeNull()
    expect(mathExpr('x', 't')).toBeNull()
    expect(mathExpr('sqrt(x)', 'xy')!(-1, 0, 0)).toBeNaN()
    expect(mathExpr('1/t', 't')!(0, 0, 0)).toBe(Infinity)
  })
  it.each(['', ' ', 'z', 'constructor', 'alert(1)', 'sin.constructor(1)', '__proto__',
    'Math.sin(x)', 'window.x', '1;fetch(0)', 'x=1', 'x[1]', '1,2', 'x**2', '2^^3', '2..3',
    '1 2', '1e999', '()', 'sin()', 'sin', 'x+', '(x', 'x)', 'sqrt(4,1)', 'x'.repeat(10000),
    '-'.repeat(150) + 'x', '('.repeat(150) + 'y' + ')'.repeat(150), null, {}])('rejects %s', input => {
    expect(mathExpr(input)).toBeNull()
  })
})
