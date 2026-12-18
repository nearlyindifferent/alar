import { describe, expect, it, test } from 'vitest'
import { cleanPlan, wantsChapters, reuseChapters, sameChapter } from './organise'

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

import { cleanEvents, wantsCalendar } from './organise'

test('Blob hears exam dates for the calendar, but not a quiz request', () => {
  expect(wantsCalendar('hey Blob, my maths exam is on Monday and physics test on the 22nd')).toBe(true)
  expect(wantsCalendar('I have chemistry homework due tomorrow')).toBe(true)
  expect(wantsCalendar('plan my revision')).toBe(true)
  expect(wantsCalendar('test me on this')).toBe(false)
  expect(wantsCalendar('what comes up in the exam about osmosis')).toBe(false)
  expect(wantsCalendar('what will come in my test on this?')).toBe(false)
  expect(wantsCalendar('is my exam on monday hard?')).toBe(false)
})

test('calendar events keep only real subjects, dates and chapters', () => {
  const now = new Date(2026, 11, 17, 12).getTime()
  const subjects = [{ id: 'm', chapters: ['Algebra'] }, { id: 'p', chapters: [] }]
  const raw = { events: [
    { subjectId: 'm', title: 'Maths exam', kind: 'exam', date: '2026-12-21', chapters: ['Algebra', 'Made up'] },
    { subjectId: 'nope', title: 'Test', kind: 'test', date: '2026-12-22' },
    { subjectId: 'p', title: 'Old', kind: 'test', date: '2025-01-01' },
    { subjectId: 'p', title: 'Bad date', kind: 'test', date: 'Monday' },
  ] }
  const ev = cleanEvents(raw, subjects, 'p', now)
  expect(ev).toEqual([
    { subjectId: 'm', title: 'Maths exam', kind: 'exam', due: new Date(2026, 11, 21, 9).getTime(), chapters: ['Algebra'] },
    { subjectId: 'p', title: 'Test', kind: 'test', due: new Date(2026, 11, 22, 9).getTime() },
  ])
})

describe('reusing chapters', () => {
  const have = ['Chapter 1: Quadratics', 'Chapter 2: Simultaneous equations', 'Indices']
  it('matches the same topic under a new name', () => {
    expect(sameChapter('Simultaneous equations', have)).toBe('Chapter 2: Simultaneous equations')
    expect(sameChapter('Quadratic equations', have)).toBe('Chapter 1: Quadratics')
    expect(sameChapter('indices', have)).toBe('Indices')
    expect(sameChapter('Vectors', have)).toBeUndefined()
  })
  it('never makes two chapters for one topic, and new names lose the number', () => {
    const p = reuseChapters({ chapters: [{ name: 'Simultaneous equations', ids: ['a'] }, { name: 'Chapter 2: Simultaneous Equations', ids: ['b'] }, { name: 'Chapter 4: Vectors', ids: ['c'] }] }, have)
    expect(p.chapters).toEqual([{ name: 'Chapter 2: Simultaneous equations', ids: ['a', 'b'] }, { name: 'Vectors', ids: ['c'] }])
  })
})
