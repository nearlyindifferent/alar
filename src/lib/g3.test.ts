import { describe, expect, test } from 'vitest'
import { addCalendarTask, removeTask, setTaskBlob, taskXp, toggleTask } from './actions'
import {
  addLocalDays,
  blobPlannerSummary,
  buildTodayPlan,
  dayKey,
  formatDateBlock,
  formatDefaultTitle,
  formatDurationWords,
  formatReadableTitle,
  formatTodaySummary,
  monthGrid,
  planBlobSessions,
  startOfLocalDay,
  syncBlobSessions,
  tasksForDay,
  taskSpansDay,
  upcomingDeadlines,
} from './calendar'
import { makePlan } from './planner'
import { DEFAULT_RATING } from './journey'
import { cardTier, overallFromRating, profileStats, studyStreak } from './profile'
import { emptyState, sampleState } from './sample'
import { getState, resetToSample } from './store'
import type { Task } from './types'

const NOW = new Date('2026-12-16T10:00:00').getTime()

describe('Blob revision session planner (pure rules)', () => {
  test('plans spaced study sessions 5, 3 and 1 days before a test and links chapters', () => {
    const due = addLocalDays(NOW, 7, 9)
    const testTask: Task = {
      id: 'math-t1',
      subjectId: 'math',
      title: 'Mathematics test: Quadratics',
      kind: 'test',
      due,
      done: false,
      chapter: 'Chapter 1: Quadratics',
      chapters: ['Chapter 1: Quadratics', 'Chapter 2: Simultaneous equations'],
      sourceIds: ['src-math'],
      blob: true,
    }

    const sessions = planBlobSessions(testTask, NOW)
    expect(sessions).toHaveLength(3)
    expect(sessions.map((s) => dayKey(s.due))).toEqual([
      dayKey(addLocalDays(due, -5, 9)),
      dayKey(addLocalDays(due, -3, 9)),
      dayKey(addLocalDays(due, -1, 9)),
    ])
    expect(sessions.every((s) => s.kind === 'study' && s.fromTask === 'math-t1')).toBe(true)
    expect(sessions[0].chapter).toBe('Chapter 1: Quadratics')
    expect(sessions[1].chapter).toBe('Chapter 2: Simultaneous equations')
    expect(sessions[2].chapter).toBe('Chapter 1: Quadratics')
    expect(sessions[0].sourceIds).toEqual(['src-math'])
  })

  test('plans more sessions for an exam and half-yearly than for a test', () => {
    const due = addLocalDays(NOW, 20, 9)
    const mk = (kind: Task['kind']): Task => ({
      id: `k-${kind}`,
      subjectId: 'phy',
      title: 'Forces',
      kind,
      due,
      done: false,
      chapters: ['Chapter 1: Forces'],
      blob: true,
    })

    const testSessions = planBlobSessions(mk('test'), NOW)
    const examSessions = planBlobSessions(mk('exam'), NOW)
    const hySessions = planBlobSessions(mk('halfyearly'), NOW)

    expect(testSessions).toHaveLength(3)
    expect(examSessions.length).toBeGreaterThan(testSessions.length)
    expect(hySessions.length).toBeGreaterThan(examSessions.length)
  })

  test('skips past days and returns empty when Blob is off', () => {
    const soonTest: Task = {
      id: 'soon',
      subjectId: 'math',
      title: 'Quadratics test',
      kind: 'test',
      due: addLocalDays(NOW, 3, 9),
      done: false,
      chapters: ['Chapter 1: Quadratics'],
      blob: true,
    }
    const sessions = planBlobSessions(soonTest, NOW)
    const today = startOfLocalDay(NOW)
    expect(sessions.length).toBe(2) // 3 days before (today) and 1 day before; 5 days before is past
    expect(sessions.every((s) => startOfLocalDay(s.due) >= today)).toBe(true)

    expect(planBlobSessions({ ...soonTest, blob: false }, NOW)).toEqual([])
  })

  test('syncBlobSessions and setTaskBlob remove sessions when turned off and restore when turned on', () => {
    const due = addLocalDays(NOW, 7, 9)
    const parent: Task = {
      id: 'p1',
      subjectId: 'math',
      title: 'Quadratics test',
      kind: 'test',
      due,
      done: false,
      chapters: ['Chapter 1: Quadratics'],
      blob: true,
    }
    const withSessions = syncBlobSessions([parent], parent, NOW)
    expect(withSessions.filter((t) => t.fromTask === 'p1')).toHaveLength(3)

    const removed = syncBlobSessions(withSessions, { ...parent, blob: false }, NOW)
    expect(removed.filter((t) => t.fromTask === 'p1')).toHaveLength(0)
    expect(removed).toHaveLength(1)

    // Store integration
    resetToSample()
    const created = addCalendarTask(
      {
        subjectId: 'math',
        title: 'Mathematics test: Quadratics',
        kind: 'test',
        due: addLocalDays(Date.now(), 6, 9),
        chapters: ['Chapter 1: Quadratics'],
      },
      Date.now(),
    )
    expect(created?.blob).toBe(true)
    expect(getState().tasks.filter((t) => t.fromTask === created!.id)).toHaveLength(3)

    setTaskBlob(created!.id, false)
    expect(getState().tasks.filter((t) => t.fromTask === created!.id)).toHaveLength(0)

    setTaskBlob(created!.id, true)
    expect(getState().tasks.filter((t) => t.fromTask === created!.id)).toHaveLength(3)

    removeTask(created!.id)
    expect(getState().tasks.some((t) => t.id === created!.id || t.fromTask === created!.id)).toBe(false)
  })
})

describe('Calendar helpers and legacy task compatibility', () => {
  test('monthGrid builds full Monday-first weeks covering the whole month', () => {
    const cells = monthGrid(2026, 11) // December 2026
    expect(cells.length % 7).toBe(0)
    expect(cells[0].date.getDay()).toBe(1) // Monday
    expect(cells[cells.length - 1].date.getDay()).toBe(0) // Sunday
    const inMonth = cells.filter((c) => c.inMonth)
    expect(inMonth).toHaveLength(31)
    expect(inMonth[0].dayNumber).toBe(1)
    expect(inMonth[30].dayNumber).toBe(31)
  })

  test('multi-day ranges span every day between due and endDue inclusive', () => {
    const start = addLocalDays(NOW, 5, 9)
    const end = addLocalDays(NOW, 8, 9)
    const examWeek: Task = {
      id: 'exw',
      subjectId: 'phy',
      title: 'Half-yearly week',
      kind: 'halfyearly',
      due: start,
      endDue: end,
      done: false,
    }
    expect(taskSpansDay(examWeek, addLocalDays(NOW, 4, 9))).toBe(false)
    expect(taskSpansDay(examWeek, start)).toBe(true)
    expect(taskSpansDay(examWeek, addLocalDays(NOW, 6, 9))).toBe(true)
    expect(taskSpansDay(examWeek, end)).toBe(true)
    expect(taskSpansDay(examWeek, addLocalDays(NOW, 9, 9))).toBe(false)
    expect(tasksForDay([examWeek], addLocalDays(NOW, 7, 9))).toHaveLength(1)
  })

  test('formatDefaultTitle generates clean student-friendly titles', () => {
    expect(formatDefaultTitle('Mathematics', 'test', ['Chapter 1: Quadratics'])).toBe('Mathematics test: Quadratics')
    expect(formatDefaultTitle('Physics', 'halfyearly', [])).toBe('Physics half-yearly')
    expect(formatDefaultTitle('Biology', 'custom', ['Chapter 1: Cells'], 'Lab practical')).toBe('Biology Lab practical: Cells')
  })

  test('legacy Task objects without new fields keep working and award expected XP', () => {
    const legacy: Task = { id: 'old1', subjectId: 'phy', title: 'Old hw', kind: 'homework', due: NOW, done: false }
    expect(taskXp(legacy.kind)).toBe(20)
    expect(taskXp('study')).toBe(15)
    expect(taskXp('exam')).toBe(60)
    expect(taskXp('halfyearly')).toBe(80)
    expect(tasksForDay([legacy], NOW)).toHaveLength(1)

    // Sample state has a test, an exam week, homework, and Blob sessions
    const sample = sampleState(NOW)
    expect(sample.tasks.some((t) => t.kind === 'test')).toBe(true)
    expect(sample.tasks.some((t) => t.kind === 'halfyearly' && Boolean(t.endDue))).toBe(true)
    expect(sample.tasks.some((t) => t.kind === 'homework')).toBe(true)
    expect(sample.tasks.some((t) => t.kind === 'study' && Boolean(t.fromTask))).toBe(true)

    resetToSample()
    const studyTask = getState().tasks.find((t) => t.kind === 'study')!
    const res = toggleTask(studyTask.id)
    expect(res).toEqual({ done: true, xpDelta: 15 })
  })

  test('plain-word duration, summary, readable titles, and date blocks have no cryptic abbreviations', () => {
    expect(formatDurationWords(20)).toBe('20 minutes')
    expect(formatDurationWords(60)).toBe('1 hour')
    expect(formatDurationWords(70)).toBe('1 hour 10 minutes')
    expect(formatDurationWords(121)).toBe('2 hours 1 minute')

    expect(formatTodaySummary(3, 70, 0)).toBe('3 things to do, about 1 hour 10 minutes in total.')
    expect(formatTodaySummary(1, 20, 0)).toBe('1 thing to do, about 20 minutes in total.')
    expect(formatTodaySummary(0, 0, 2)).toBe('All done for today.')
    expect(formatTodaySummary(0, 0, 0)).toBe('Nothing scheduled for today.')

    expect(formatReadableTitle('Forces worksheet (Q1–8)')).toBe('Forces worksheet (questions 1–8)')
    expect(formatReadableTitle('Quadratics test')).toBe('Quadratics test')

    const fri = formatDateBlock(addLocalDays(NOW, 2, 9)) // Friday 18 Dec 2026
    expect(fri).toEqual({ weekday: 'FRI', day: '18' })
  })

  test('buildTodayPlan and blobPlannerSummary explain why in plain English for the sample student', () => {
    const s = sampleState(NOW)
    const plan = buildTodayPlan(s.tasks, makePlan(s, NOW), NOW, undefined, s.subjects)
    const upcoming = upcomingDeadlines(s.tasks, NOW, 4)

    expect(plan).toHaveLength(3)
    expect(plan.reduce((sum, item) => sum + item.minutes, 0)).toBe(70)
    expect(plan[0].context).toBe('Revision for the Quadratics test (Saturday)')
    expect(plan[2].title).toBe('Forces worksheet (questions 1–8)')
    expect(plan[2].context).toBe('Physics homework, due Friday')

    // Names the soon test and weekday
    expect(blobPlannerSummary(3, 0, upcoming, NOW)).toBe(
      'These get you ready for the Quadratics test on Saturday.',
    )
    expect(blobPlannerSummary(1, 0, upcoming, NOW)).toBe(
      'This gets you ready for the Quadratics test on Saturday.',
    )

    // No sentence when there is no test or exam soon (homework only, or far-away exam)
    const homeworkOnly = upcoming.filter((u) => u.task.kind === 'homework')
    expect(blobPlannerSummary(3, 0, homeworkOnly, NOW)).toBe('')
    expect(blobPlannerSummary(0, 3, upcoming, NOW)).toBe('')
  })
})

describe('Profile overall rating, card tiers and stats', () => {
  test('overallFromRating maps 800 to 50, stays in 1..99, is monotonic, and makes 90+ take real work', () => {
    expect(overallFromRating(DEFAULT_RATING)).toBe(50)
    expect(overallFromRating(NaN)).toBe(50)
    expect(overallFromRating(100)).toBeGreaterThanOrEqual(1)
    expect(overallFromRating(100)).toBeLessThan(30)
    expect(overallFromRating(0)).toBeGreaterThanOrEqual(1)

    // Strictly non-decreasing across ratings
    let prev = overallFromRating(100)
    for (let r = 150; r <= 4000; r += 50) {
      const cur = overallFromRating(r)
      expect(cur).toBeGreaterThanOrEqual(prev)
      expect(cur).toBeLessThanOrEqual(99)
      prev = cur
    }

    // Reaching 90+ takes substantial progress above 800 (not 1 or 2 levels)
    expect(overallFromRating(1000)).toBeLessThan(70)
    expect(overallFromRating(1400)).toBeLessThan(80)
    expect(overallFromRating(2200)).toBeGreaterThanOrEqual(90)
    expect(overallFromRating(10000)).toBeLessThanOrEqual(99)
  })

  test('cardTier matches bronze (<65), silver (65-74), gold (75-84), special (85+)', () => {
    expect(cardTier(1)).toBe('bronze')
    expect(cardTier(50)).toBe('bronze')
    expect(cardTier(64)).toBe('bronze')
    expect(cardTier(65)).toBe('silver')
    expect(cardTier(74)).toBe('silver')
    expect(cardTier(75)).toBe('gold')
    expect(cardTier(84)).toBe('gold')
    expect(cardTier(85)).toBe('special')
    expect(cardTier(99)).toBe('special')
  })

  test('profileStats returns 6 real 1-99 stats for sample and empty states', () => {
    const s = sampleState(NOW)
    const stats = profileStats(s, NOW)
    expect(stats).toHaveLength(6)
    expect(stats.slice(0, 4).map((x) => x.code)).toEqual(['MAT', 'PHY', 'CHE', 'BIO'])
    expect(stats.slice(4).map((x) => x.code)).toEqual(['STREAK', 'DONE'])
    for (const st of stats) {
      expect(st.value).toBeGreaterThanOrEqual(1)
      expect(st.value).toBeLessThanOrEqual(99)
    }

    // Empty state still produces 6 clean stats
    const empty = emptyState(NOW)
    const emptyStats = profileStats(empty, NOW)
    expect(emptyStats).toHaveLength(6)
    expect(emptyStats.every((st) => st.value >= 1 && st.value <= 99)).toBe(true)

    // Streak counts consecutive active days
    expect(studyStreak(s, NOW)).toBeGreaterThanOrEqual(1)
    expect(studyStreak(empty, NOW)).toBe(0)
  })
})
