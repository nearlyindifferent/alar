import { expect, test } from 'vitest'
import { checkOrder, orderQuestions, shuffledOrder } from './journeyOrder'
import { buildJourneyLevels } from './journey'
import { sampleState } from './sample'
import type { Source } from './types'

const note = (text: string, title = 'Notes'): Source =>
  ({ id: 'n', subjectId: 'bio', title, kind: 'text', text, addedAt: 0 })

test('checkOrder accepts only the exact sequence of four', () => {
  expect(checkOrder([0, 1, 2, 3])).toBe(true)
  expect(checkOrder([1, 0, 2, 3])).toBe(false)
  expect(checkOrder([0, 1, 3, 2])).toBe(false)
  expect(checkOrder([0, 1, 2])).toBe(false)
})

test('shuffledOrder is a permutation of four that never starts solved', () => {
  for (let i = 0; i < 200; i++) {
    const order = shuffledOrder()
    expect([...order].sort()).toEqual([0, 1, 2, 3])
    expect(checkOrder(order)).toBe(false)
  }
})

test('numbered steps become a put-in-order question', () => {
  const [q] = orderQuestions(note('Making a slide:\n1. Cut a thin piece of onion skin.\n2. Place it on a slide.\n3. Add a drop of iodine.\n4. Lower a cover slip.', 'Microscope slides'))
  expect(q.steps).toEqual(['Cut a thin piece of onion skin', 'Place it on a slide', 'Add a drop of iodine', 'Lower a cover slip'])
  expect(q.q).toContain('Microscope slides')
})

test('"first, then, finally" prose becomes four steps', () => {
  const [q] = orderQuestions(note('First, food is chewed, then it is swallowed, then it is churned, and finally nutrients are absorbed.'))
  expect(q.steps).toEqual(['food is chewed', 'it is swallowed', 'it is churned', 'nutrients are absorbed'])
})

test('named processes: the water cycle and digestion', () => {
  const water = orderQuestions(note('The water cycle: precipitation falls, collection in seas, evaporation by the Sun, condensation into clouds.'))
  expect(water[0].steps).toEqual(['Evaporation', 'Condensation', 'Precipitation', 'Collection'])
  const gut = orderQuestions(note('Digestion: the stomach churns food after the mouth and oesophagus; the small intestine absorbs.'))
  expect(gut[0].steps).toEqual(['Mouth', 'Oesophagus', 'Stomach', 'Small intestine'])
})

test('arrow chains count, but plain facts and too-short lists do not', () => {
  expect(orderQuestions(note('Food chain: grass → rabbit → fox → eagle'))[0].steps).toEqual(['grass', 'rabbit', 'fox', 'eagle'])
  expect(orderQuestions(note('Ribosomes make proteins.\nChloroplasts absorb light.'))).toEqual([])
  expect(orderQuestions(note('1. Heat it.\n2. Stir it.\n3. Cool it.'))).toEqual([])
})

test('answers, worked sums and symbol fragments are not mistaken for steps', () => {
  expect(orderQuestions(note('Answers\n1. Scalar has magnitude only.\n2. Weight is a force.\n3. Mass stays the same.\n4. Speed has no direction.'))).toEqual([])
  expect(orderQuestions(note('Method\n1. n = 1.44 ÷ 24\n2. n = 0.06 mol\n3. ratio is 1 : 2\n4. mass = 2.65 g'))).toEqual([])
  expect(orderQuestions(note('Vectors: AB → = OB → − OA → (end minus start)'))).toEqual([])
  expect(orderQuestions(note('Trace: stimulus changes → sensor R changes → share of R changes → p.d. across sensor changes.'))[0].steps[3])
    .toBe('p.d. across sensor changes')
})

test('a level gets one put-in-order question when the notes have a sequence', () => {
  const s = sampleState(Date.now())
  s.sources.push({ ...note('1. Cut a thin piece of onion skin.\n2. Place it on a slide.\n3. Add a drop of iodine.\n4. Lower a cover slip.', 'Microscope slides'), chapter: 'Chapter 1: Cells' })
  for (const level of buildJourneyLevels(s, 'bio')) {
    expect(level.questions).toHaveLength(3)
    expect(level.questions.filter(q => 'steps' in q)).toHaveLength(1)
  }
})
