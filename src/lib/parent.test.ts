import { describe, expect, test } from 'vitest'
import { gradeAdvice } from './actions'
import { addLocalDays, parentNote, parentWeekSummary, weeklyFocusDays } from './calendar'
import { emptyState, sampleState } from './sample'

// Wednesday, 16 Dec 2026 at 10:00 local time (Monday = 14 Dec, Sunday = 20 Dec)
const WED_NOW = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()

describe('Parent view pure helpers', () => {
  test('weeklyFocusDays buckets Monday to Sunday, marks today, and ignores sessions outside this week', () => {
    const log = [
      { subjectId: 'math', minutes: 45, planned: 45, completed: true, at: addLocalDays(WED_NOW, -4, 16) }, // Sat prev week -> ignored
      { subjectId: 'math', minutes: 30, planned: 30, completed: true, at: addLocalDays(WED_NOW, -2, 16) }, // Mon
      { subjectId: 'phy', minutes: 25, planned: 25, completed: true, at: addLocalDays(WED_NOW, -1, 15) }, // Tue #1
      { subjectId: 'bio', minutes: 20, planned: 30, completed: false, at: addLocalDays(WED_NOW, -1, 19) }, // Tue #2
      { subjectId: 'chem', minutes: 35, planned: 35, completed: true, at: addLocalDays(WED_NOW, 0, 9) }, // Wed (today)
    ]

    const days = weeklyFocusDays(log, WED_NOW)
    expect(days).toHaveLength(7)
    expect(days.map((d) => d.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(days.map((d) => d.minutes)).toEqual([30, 45, 35, 0, 0, 0, 0])
    expect(days.map((d) => d.sessions)).toEqual([1, 2, 1, 0, 0, 0, 0])
    expect(days.filter((d) => d.isToday).map((d) => d.label)).toEqual(['Wed'])
    expect(days[0].isFuture).toBe(false)
    expect(days[2].isFuture).toBe(false)
    expect(days[3].isFuture).toBe(true)
  })

  test('parentWeekSummary computes focus minutes, days studied, on-time work, and late or overdue work', () => {
    const s = sampleState(WED_NOW)
    const summary = parentWeekSummary(s, WED_NOW)

    // Sample on Wed Dec 16: Mon 40m, Tue 25+20=45m, Wed 35m -> 120m across 4 sessions and 3 days
    expect(summary.focusMinutes).toBe(120)
    expect(summary.focusSessions).toBe(4)
    expect(summary.daysStudied).toBe(3)
    expect(summary.workOnTime).toBe(1) // t5 done on its due day
    expect(summary.workLateOrOverdue).toBe(0)

    // Add one overdue open task and one task completed late
    const withLate = {
      ...s,
      tasks: [
        ...s.tasks,
        {
          id: 'late-open',
          subjectId: 'phy',
          title: 'Overdue lab sheet',
          kind: 'homework' as const,
          due: addLocalDays(WED_NOW, -2, 9),
          done: false,
        },
        {
          id: 'late-done',
          subjectId: 'chem',
          title: 'Late worksheet',
          kind: 'homework' as const,
          due: addLocalDays(WED_NOW, -3, 9),
          done: true,
          doneAt: addLocalDays(WED_NOW, -1, 18),
        },
      ],
    }
    const lateSummary = parentWeekSummary(withLate, WED_NOW)
    expect(lateSummary.workOnTime).toBe(1)
    expect(lateSummary.workLateOrOverdue).toBe(2)
  })

  test('sampleState has multiple focusLog sessions with planned/completed while emptyState stays empty', () => {
    const sample = sampleState(WED_NOW)
    expect(sample.focusLog.length).toBeGreaterThanOrEqual(5)
    for (const entry of sample.focusLog) {
      expect(entry.minutes).toBeGreaterThanOrEqual(15)
      expect(entry.minutes).toBeLessThanOrEqual(50)
      expect(typeof entry.planned).toBe('number')
      expect(typeof entry.completed).toBe('boolean')
    }

    const empty = emptyState(WED_NOW)
    expect(empty.focusLog).toEqual([])
    const emptySummary = parentWeekSummary(empty, WED_NOW)
    expect(emptySummary.focusMinutes).toBe(0)
    expect(emptySummary.daysStudied).toBe(0)
    expect(emptySummary.workOnTime).toBe(0)
    expect(emptySummary.workLateOrOverdue).toBe(0)
  })

  test('parentNote builds a plain data-driven note using gradeAdvice and upcoming tests', () => {
    const sample = sampleState(WED_NOW)
    const note = parentNote(sample, gradeAdvice(sample), WED_NOW)
    expect(note).toContain('Physics has gone from 71% to 64%.')
    expect(note).toContain('Quadratics test')
    expect(note).toContain('revision session')

    const empty = emptyState(WED_NOW)
    expect(parentNote(empty, gradeAdvice(empty), WED_NOW)).toBe(
      'No marks, deadlines, or focus sessions have been recorded yet.',
    )
  })
})

test('parentFacts gives Blob the real week, deadlines and marks, without study sessions', async () => {
  const { parentFacts } = await import('./blob')
  const s = sampleState(WED_NOW)
  const facts = parentFacts(s, WED_NOW)
  const week = parentWeekSummary(s, WED_NOW)
  expect(facts).toContain(`Focus this week: ${week.focusMinutes} minutes`)
  expect(facts).toMatch(/Mathematics: .*%/)
  expect(facts).toContain('Quadratics test')
  expect(facts).toContain('Half-yearly exam week')
  for (const t of s.tasks.filter((x) => x.kind === 'study')) expect(facts).not.toContain(`${t.title} (`)
  expect(parentFacts(emptyState(WED_NOW), WED_NOW)).toContain('nothing on the calendar')
})
