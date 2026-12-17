import { expect, test } from 'vitest'
import { cleanUpdates, learnerSummary, withUpdates } from './understanding'
import type { AppState } from './types'

const DAY = 86_400_000

test('Blob remembers what the student showed, and checks solid ideas again later', () => {
  const ups = cleanUpdates([{ concept: 'Multiplying indices', state: 'shaky', note: 'adds the indices instead of multiplying' }, { concept: '', state: 'solid' }, { concept: 'x', state: 'maybe' }])
  expect(ups).toEqual([{ concept: 'Multiplying indices', state: 'shaky', note: 'adds the indices instead of multiplying' }])
  let map = withUpdates([], 'm', 'Algebra', ups, 0)
  expect(map[0]).toMatchObject({ state: 'shaky', due: 0, streak: 0 })
  // the same idea, named a little differently, gets fixed: due again in 1 day, then 3
  map = withUpdates(map, 'm', undefined, [{ concept: 'multiplying-indices', state: 'solid', note: '' }], 0)
  expect(map).toHaveLength(1)
  expect(map[0]).toMatchObject({ concept: 'Multiplying indices', state: 'solid', streak: 1, due: DAY, chapter: 'Algebra', note: 'adds the indices instead of multiplying' })
  map = withUpdates(map, 'm', undefined, [{ concept: 'Multiplying indices', state: 'solid', note: 'got (2x^3)^4 right' }], DAY)
  expect(map[0]).toMatchObject({ streak: 2, due: 4 * DAY })
  const s = { understanding: [...map, ...withUpdates([], 'm', undefined, [{ concept: 'Surds', state: 'shaky', note: 'mixes up √a × √b' }], 0)] } as AppState
  expect(learnerSummary(s, 'm', 2 * DAY)).toBe('Shaky: Surds (mixes up √a × √b).\nSolid: Multiplying indices.')
  expect(learnerSummary(s, 'm', 5 * DAY)).toContain('due for a quick check: Multiplying indices')
  expect(learnerSummary(s, 'other')).toBe('')
})
