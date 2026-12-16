import { expect, test } from 'vitest'
import { boardRules, cleanDiagram } from './blob'
import { sampleState } from './sample'

const s = sampleState(Date.now())
const board = 'Mitochondria are where aerobic respiration releases energy.\nChloroplasts absorb light for photosynthesis.\n3 × 4 = 12\n5 + 5 = 11'

test('offline board answers respond to what is on the board', async () => {
  expect(await boardRules('Explain this board', board, s, 'bio')).toContain('Mitochondria')
  expect(await boardRules('Check my working', board, s, 'bio')).toMatch(/3 × 4 = 12: correct[\s\S]*5 \+ 5 = 11: WRONG, it is 10/)
  const quiz = await boardRules('Quiz me on this', board, s, 'bio')
  expect(quiz).toContain('Quick question:')
  expect(await boardRules('answer', board + '\nBlob: ' + quiz, s, 'bio')).toMatch(/^The answer is [ABCD]\)/)
})

test('diagrams from the AI are kept small and only link real boxes', () => {
  expect(cleanDiagram({ nodes: [{ id: 'a', label: 'Sun' }, { id: 'b', label: 'Leaf' }], edges: [{ from: 'a', to: 'b' }, { from: 'a', to: 'zzz' }] }))
    .toEqual({ nodes: [{ id: 'a', label: 'Sun' }, { id: 'b', label: 'Leaf' }], edges: [{ from: 'a', to: 'b' }] })
  expect(cleanDiagram(null)).toBeUndefined()
  expect(cleanDiagram({ nodes: 'nope' })).toBeUndefined()
})

test('the board wraps long lines; offline answers read them as whole sentences and skip Blob talk', async () => {
  const wrapped = 'When you multiply powers of the same base, add the indices: a^m\n× a^n = a^m+n.\n\nBlob: Here is a long answer that\nwraps onto a second line.'
  const out = await boardRules('Explain this board', wrapped, s, 'math')
  expect(out).toContain('add the indices: a^m × a^n = a^m+n.')
  expect(out).not.toContain('wraps onto')
})

test('quiz JSON from the CLI keeps only sound questions', async () => {
  const { parseQuiz } = await import('./blob')
  const good = { q: 'What is 2 + 2?', options: ['3', '4', '5', '6'], answer: 1, why: '2 + 2 = 4.', hard: true }
  const text = '```json\n' + JSON.stringify({ questions: [good, { ...good }, { q: 'Two options', options: ['a', 'b'], answer: 0 }, { q: 'Same options', options: ['a', 'a', 'b', 'c'], answer: 0 }, { q: 'Bad answer', options: ['a', 'b', 'c', 'd'], answer: 4 }] }) + '\n```'
  const qs = parseQuiz(text, 'math', 'Chapter 1')
  expect(qs).toHaveLength(1)
  expect(qs[0]).toMatchObject({ q: 'What is 2 + 2?', answer: 1, hard: true, origin: 'ai', topic: 'Chapter 1', subjectId: 'math' })
  expect(parseQuiz('not json', 'math', 'x')).toEqual([])
})
