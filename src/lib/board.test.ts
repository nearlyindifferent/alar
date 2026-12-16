import { expect, test } from 'vitest'
import { boardRules, cleanDiagram } from './blob'
import { sampleState } from './sample'

const s = sampleState(Date.now())
const board = 'Mitochondria are where aerobic respiration releases energy.\nChloroplasts absorb light for photosynthesis.\n3 × 4 = 12\n5 + 5 = 11'

test('offline board answers respond to what is on the board', () => {
  expect(boardRules('Explain this board', board, s, 'bio')).toContain('Mitochondria')
  expect(boardRules('Check my working', board, s, 'bio')).toMatch(/3 × 4 = 12: correct[\s\S]*5 \+ 5 = 11: WRONG, it is 10/)
  const quiz = boardRules('Quiz me on this', board, s, 'bio')
  expect(quiz).toContain('Quick question:')
  expect(boardRules('answer', board + '\nBlob: ' + quiz, s, 'bio')).toMatch(/^The answer is [ABCD]\)/)
})

test('diagrams from the AI are kept small and only link real boxes', () => {
  expect(cleanDiagram({ nodes: [{ id: 'a', label: 'Sun' }, { id: 'b', label: 'Leaf' }], edges: [{ from: 'a', to: 'b' }, { from: 'a', to: 'zzz' }] }))
    .toEqual({ nodes: [{ id: 'a', label: 'Sun' }, { id: 'b', label: 'Leaf' }], edges: [{ from: 'a', to: 'b' }] })
  expect(cleanDiagram(null)).toBeUndefined()
  expect(cleanDiagram({ nodes: 'nope' })).toBeUndefined()
})
