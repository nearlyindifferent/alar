import { expect, test } from 'vitest'
import { flowLevels } from '../lib/sketch'

test('a flow is laid out top to bottom, and a loop is not', () => {
  const nodes = ['top', 'mid', 'num', 'x', 'ans'].map((id) => ({ id, label: id }))
  const edges = [['top', 'mid'], ['mid', 'num'], ['mid', 'x'], ['num', 'ans'], ['x', 'ans']].map(([from, to]) => ({ from, to, label: '' }))
  expect(flowLevels({ nodes, edges })).toEqual([0, 1, 2, 2, 3])
  expect(flowLevels({ nodes, edges: [...edges, { from: 'ans', to: 'top', label: '' }] })).toBeNull()
})
