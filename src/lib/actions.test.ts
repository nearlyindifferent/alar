import { expect, test } from 'vitest'
import { parseTask, predict, grade, clozeTest } from './actions.testkit'

test('plain-English task: subject, date and kind', () => {
  const now = new Date('2026-12-17T08:00:00') // Thursday
  const p = parseTask('Physics worksheet due Friday', now)
  expect(p.subjectId).toBe('phy')
  expect(new Date(p.due).getDay()).toBe(5)
  expect(p.title).toBe('Physics worksheet')
  expect(p.kind).toBe('homework')
  expect(parseTask('Maths test on 22 Dec', now).kind).toBe('test')
  expect(parseTask('Maths test on 22 Dec', now).subjectId).toBe('math')
})

test('grade prediction follows the trend', () => {
  expect(predict([62, 68])).toBe(74)
  expect(predict([71, 64])).toBe(57)
  expect(predict([])).toBe(null)
  expect(grade(74)).toBe('B')
})

test('offline quiz builder makes valid questions from notes', () => {
  const qs = clozeTest()
  expect(qs.length).toBeGreaterThan(0)
  for (const q of qs) {
    expect(q.options).toHaveLength(4)
    expect(q.q).toContain('_____')
    expect(q.options[q.answer]).toBeTruthy()
  }
})
