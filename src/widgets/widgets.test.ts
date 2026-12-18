import { describe, expect, it } from 'vitest'
import { addLocalDays, startOfLocalDay } from '../lib/calendar'
import type { AppState, Mark, Task } from '../lib/types'
import {
  DEFAULT_WIDGETS,
  dueThisWeek,
  formatDaysLeftShort,
  recentMarks,
  reorderWidgets,
  resolveWidgetIds,
  sparklinePoints,
  studyTimeSummary,
  toggleWidget,
  upcomingExams,
  weakSpotItems,
} from './Widgets'

const NOW = new Date(2026, 11, 17, 10, 0, 0, 0).getTime() // Thu 17 Dec 2026
const dayAt = (offset: number, hour = 9) => addLocalDays(startOfLocalDay(NOW), offset, hour)

describe('widgets logic', () => {
  it('resolves defaults, preserves empty list, and cleans unknown ids', () => {
    expect(resolveWidgetIds(undefined)).toEqual(DEFAULT_WIDGETS)
    expect(resolveWidgetIds([])).toEqual([])
    expect(resolveWidgetIds(['marks', 'bogus', 'week', 'marks'])).toEqual(['marks', 'week'])
  })

  it('reorders and toggles widget ids', () => {
    expect(reorderWidgets(['upcoming', 'week', 'study'], 'upcoming', 'study')).toEqual(['week', 'study', 'upcoming'])
    expect(reorderWidgets(['upcoming', 'week', 'study'], 'study', 'upcoming')).toEqual(['study', 'upcoming', 'week'])
    expect(reorderWidgets(['upcoming', 'week'], 'upcoming', 'upcoming')).toEqual(['upcoming', 'week'])

    expect(toggleWidget(['upcoming', 'week'], 'marks')).toEqual(['upcoming', 'week', 'marks'])
    expect(toggleWidget(['upcoming', 'week'], 'week')).toEqual(['upcoming'])
  })

  it('filters upcoming exams to open assessments only', () => {
    const tasks: Task[] = [
      { id: 'hw', subjectId: 'phy', title: 'Forces sheet', kind: 'homework', due: dayAt(1), done: false },
      { id: 't1', subjectId: 'math', title: 'Quadratics test', kind: 'test', due: dayAt(3), done: false },
      { id: 't2', subjectId: 'phy', title: 'Done exam', kind: 'exam', due: dayAt(2), done: true },
      { id: 't3', subjectId: 'chem', title: 'Half-yearly', kind: 'halfyearly', due: dayAt(10), done: false },
      { id: 'st', subjectId: 'math', title: 'Study: Quadratics', kind: 'study', due: dayAt(1), done: false },
    ]
    const exams = upcomingExams(tasks, NOW)
    expect(exams.map((u) => u.task.id)).toEqual(['t1', 't3'])
    expect(exams.map((u) => formatDaysLeftShort(u.daysLeft))).toEqual(['3 days', '10 days'])
  })

  it('filters tasks due in the next 7 days, ticked or not, excluding study sessions', () => {
    const tasks: Task[] = [
      { id: 'past', subjectId: 'bio', title: 'Old task', kind: 'homework', due: dayAt(-1), done: false },
      { id: 'today-done', subjectId: 'bio', title: 'Read notes', kind: 'homework', due: dayAt(0), done: true },
      { id: 'day3', subjectId: 'math', title: 'Quadratics test', kind: 'test', due: dayAt(3), done: false },
      { id: 'day7', subjectId: 'chem', title: 'Lab report', kind: 'homework', due: dayAt(7), done: false },
      { id: 'day8', subjectId: 'phy', title: 'Later sheet', kind: 'homework', due: dayAt(8), done: false },
      { id: 'study', subjectId: 'math', title: 'Study session', kind: 'study', due: dayAt(1), done: false },
      { id: 'span', subjectId: 'phy', title: 'Exam week', kind: 'exam', due: dayAt(-1), endDue: dayAt(2), done: false },
    ]
    const week = dueThisWeek(tasks, NOW)
    expect(week.map((t) => t.id)).toEqual(['span', 'today-done', 'day3', 'day7'])
  })

  it('summarises study time for today and this week from focusLog', () => {
    const log: AppState['focusLog'] = [
      { subjectId: 'math', minutes: 25, at: dayAt(0, 9) },
      { subjectId: 'phy', minutes: 15, at: dayAt(0, 14) },
      { subjectId: 'chem', minutes: 30, at: dayAt(-2, 16) }, // Tue same week
      { subjectId: 'bio', minutes: 50, at: dayAt(-7, 16) }, // last week
    ]
    const summary = studyTimeSummary(log, NOW)
    expect(summary.todayMinutes).toBe(40)
    expect(summary.weekMinutes).toBe(70)
    expect(summary.days).toHaveLength(7)
  })

  it('lists shaky understanding items with notes first and avoids solid ones', () => {
    const state: Pick<AppState, 'understanding' | 'attempts' | 'subjects'> = {
      subjects: [
        { id: 'math', name: 'Mathematics', color: 'blue', mode: 'notes' },
        { id: 'phy', name: 'Physics', color: 'violet', mode: 'notes' },
      ],
      understanding: [
        { subjectId: 'math', concept: 'Multiplying indices', state: 'shaky', note: 'adds powers instead of multiplying', streak: 0, at: 200, due: 200 },
        { subjectId: 'math', concept: 'Factorising', state: 'solid', note: 'clean', streak: 2, at: 300, due: 900 },
      ],
      attempts: [
        { id: 'a1', subjectId: 'phy', topic: 'Forces', score: 2, total: 5, hard: false, at: 150 },
      ],
    }
    const items = weakSpotItems(state)
    expect(items).toEqual([
      { id: 'u-math-Multiplying indices', title: 'Multiplying indices', note: 'adds powers instead of multiplying', subjectName: 'Mathematics', subjectId: 'math' },
      { id: 'q-phy-Forces', title: 'Forces', note: 'Scored 40% on last quiz', subjectName: 'Physics', subjectId: 'phy' },
    ])
  })

  it('builds chronological sparkline points for marks including single-point edge case', () => {
    const marks: Mark[] = [
      { id: 'm2', subjectId: 'math', label: 'Mock', percent: 78, at: 200 },
      { id: 'm1', subjectId: 'math', label: 'Term 1', percent: 62, at: 100 },
    ]
    const ordered = recentMarks(marks)
    expect(ordered.map((m) => m.id)).toEqual(['m1', 'm2'])
    const spark = sparklinePoints(ordered)
    expect(spark.points).toHaveLength(2)
    expect(spark.points[1].y).toBeLessThan(spark.points[0].y)

    const single = sparklinePoints([marks[0]])
    expect(single.points).toHaveLength(1)
    expect(Number.isFinite(single.points[0].x)).toBe(true)
    expect(Number.isFinite(single.points[0].y)).toBe(true)
  })
})
