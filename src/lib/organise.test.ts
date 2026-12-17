import { expect, test } from 'vitest'
import { cleanPlan, wantsChapters } from './organise'

test('Blob hears a request to sort notes into chapters, and nothing else', () => {
  expect(wantsChapters('hey blob, by checking my resources can you make all resources into specific chapters')).toBe(true)
  expect(wantsChapters('organise my notes')).toBe(true)
  expect(wantsChapters('sort these sources by topic')).toBe(true)
  expect(wantsChapters('quiz me on this chapter')).toBe(false)
  expect(wantsChapters('how do I solve x^2 = 9')).toBe(false)
})

test('a plan keeps only real notes, each in one chapter', () => {
  const raw = { chapters: [{ name: 'Algebra', ids: ['a', 'b', 'zz'] }, { name: 'algebra', ids: ['c'] }, { name: 'Geometry', ids: ['b', 'c'] }, { name: '', ids: ['d'] }, { name: 'Empty', ids: [] }] }
  expect(cleanPlan(raw, ['a', 'b', 'c', 'd'])).toEqual({ chapters: [{ name: 'Algebra', ids: ['a', 'b'] }, { name: 'Geometry', ids: ['c'] }] })
  expect(cleanPlan('nonsense', ['a'])).toEqual({ chapters: [] })
})
