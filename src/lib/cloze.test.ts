import { expect, test } from 'vitest'
import { clozeQuiz, sameStem } from './blob'
import { LIBRARY } from './library'

const allQuestions = () => LIBRARY.flatMap((n) => clozeQuiz(n.text, 'x', n.title).map((q) => ({ note: n.title, ...q })))

test('wrong options are never a variant of the answer, of each other, or a word already in the sentence', () => {
  const qs = allQuestions()
  expect(qs.length).toBeGreaterThan(50)
  for (const q of qs) {
    const said = q.why.toLowerCase().match(/[a-z0-9²]+/g) ?? []
    q.options.forEach((o, i) => {
      q.options.forEach((p, j) => { if (i < j) expect(sameStem(o, p), `${q.note}: "${o}" vs "${p}" in ${q.q}`).toBe(false) })
      if (i !== q.answer) expect(said.some((w) => sameStem(w, o)), `${q.note}: "${o}" is in "${q.why}"`).toBe(false)
    })
  }
  expect(sameStem('simultaneous', 'simultaneously')).toBe(true)
  expect(sameStem('cell', 'cells')).toBe(true)
  expect(sameStem('digest', 'digestion')).toBe(true)
  expect(sameStem('diffusion', 'digestion')).toBe(false)
})

test('wrong options are subject terms, never everyday or one-off words', () => {
  const quad = LIBRARY.find((n) => n.title === 'Quadratic equations')!
  const generic = ['courtyard', 'requested', 'multiply', 'because', 'instead', 'something', 'without', 'through', 'forgetting', 'example']
  for (const q of [...clozeQuiz(quad.text, 'math', quad.title), ...allQuestions()])
    for (const o of q.options) expect(generic, `"${o}" offered in ${q.q}`).not.toContain(o)
})

test('too few good wrong options: the question is skipped, not padded', () => {
  expect(clozeQuiz('Mitochondria release energy during aerobic respiration in every cell.', 'bio', 'Cells')).toEqual([])
})

test('options keep the same order on every reload', () => {
  const strip = () => allQuestions().map(({ q, options, answer }) => ({ q, options, answer }))
  expect(strip()).toEqual(strip())
})
