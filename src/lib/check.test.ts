import { expect, test } from 'vitest'
import { checkMaths } from './check'

test('substitutes x values into the question equation', () => {
  expect(checkMaths('Solve x^2 - 5x + 6 = 0', 'So $x = 2$ or $x = 3$')).toEqual(['x = 2: works', 'x = 3: works'])
  expect(checkMaths('Solve x² − 5x + 6 = 0', 'x = 1')[0]).toMatch(/does NOT work/)
})

test('checks plain arithmetic in the answer', () => {
  expect(checkMaths('force?', 'F = ma\n$2 \\times 3 = 6$')).toEqual(['2 \\times 3 = 6: correct'])
  expect(checkMaths('?', '$12 / 4 = 4$')[0]).toMatch(/WRONG, it is 3/)
})
