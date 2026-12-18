import { expect, test, vi } from 'vitest'
vi.mock('@excalidraw/excalidraw', () => ({}))
vi.mock('@excalidraw/excalidraw/index.css', () => ({}))
import { plainMaths } from './Draw'

test('maths is written as maths, not code', () => {
  expect(plainMaths('multiply to $6$ and $x = \\dfrac{5 \\pm \\sqrt{1}}{2}$')).toBe('multiply to 6 and x = (5 ± √(1))/(2)')
  expect(plainMaths('x = (−b ± sqrt(b^2 − 4ac)) / 2a')).toBe('x = (−b ± √(b² − 4ac)) / 2a')
  expect(plainMaths('16a^5b^2 / 24a^3b^2')).toBe('16a⁵b² / 24a³b²') // a power ends at the next letter
  expect(plainMaths('4x^4 / 12x^5 y, x^n, x^-1, 2^10')).toBe('4x⁴ / 12x⁵ y, xⁿ, x⁻¹, 2¹⁰')
  expect(plainMaths('x^2 + y^(n+1) = 10^-3 and a^{2m}')).toBe('x² + yⁿ⁺¹ = 10⁻³ and a²ᵐ')
  expect(plainMaths('\\frac{3}{4} of 1/2, but a \\ne 0')).toBe('³⁄₄ of ¹⁄₂, but a ≠ 0')
  expect(plainMaths('three quarters is 3/4. Half is 1/2, then 2.5/5 stays')).toBe('three quarters is ³⁄₄. Half is ¹⁄₂, then 2.5/5 stays')
})

test('things that only look like maths are left alone', () => {
  expect(plainMaths('speed in m/s on 17/12/2026, 0.5/2.5 and x^{too long here}')).toBe('speed in m/s on 17/12/2026, 0.5/2.5 and x^{too long here}')
  expect(plainMaths('aᵐ × aⁿ = aᵐ⁺ⁿ')).toBe('aᵐ × aⁿ = aᵐ⁺ⁿ')
})
