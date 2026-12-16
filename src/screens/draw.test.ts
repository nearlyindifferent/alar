import { expect, test, vi } from 'vitest'
vi.mock('@excalidraw/excalidraw', () => ({}))
vi.mock('@excalidraw/excalidraw/index.css', () => ({}))
import { plainMaths } from './Draw'

test('maths becomes plain text the hand-drawn font can show', () => {
  expect(plainMaths('multiply to $6$ and $x = \\dfrac{5 \\pm \\sqrt{1}}{2}$')).toBe('multiply to 6 and x = (5 ± sqrt(1))/(2)')
  expect(plainMaths('x = (−b ± √(b² − 4ac)) / 2a')).toBe('x = (−b ± sqrt(b² − 4ac)) / 2a')
})
