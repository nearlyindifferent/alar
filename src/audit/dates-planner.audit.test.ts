import { describe, expect, it } from 'vitest'
import { parentFacts } from '../lib/blob'
import {
  addLocalDays,
  buildTodayPlan,
  dayKeyToMs,
  formatDueDayLabel,
  parentNote,
  parentWeekSummary,
  startOfLocalDay,
  upcomingDeadlines,
} from '../lib/calendar'
import { dueLabel, isOverdue, makePlan, topicScores } from '../lib/planner'
import { sampleState } from '../lib/sample'
import type { Task } from '../lib/types'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('dates, calendar, and planner audit reproductions', () => {
  it('BUG-07: makePlan agrees with dueLabel/isOverdue across 1,000 seeded times of day', () => {
    const rand = mulberry32(1007)
    const total = 1000
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const year = 2026
      const month = Math.floor(rand() * 12)
      const day = Math.floor(rand() * 28) + 1
      const hour = Math.floor(rand() * 24)
      const minute = Math.floor(rand() * 60)
      const now = new Date(year, month, day, hour, minute, 0, 0).getTime()
      const todayAt9 = new Date(year, month, day, 9, 0, 0, 0).getTime()

      const s = sampleState(now)
      s.tasks = [
        { id: 't-today', subjectId: 'math', title: 'Algebra sheet', kind: 'homework', due: todayAt9, done: false },
      ]
      s.attempts = []

      const block = makePlan(s, now, 60)[0]
      const overdue = isOverdue(todayAt9, now)
      const label = dueLabel(todayAt9, now)
      if (!overdue && block.reason.includes('overdue')) {
        failed++
        if (!minimal) {
          minimal = {
            now: new Date(now).toISOString(),
            due: new Date(todayAt9).toISOString(),
            isOverdue: overdue,
            dueLabel: label,
            makePlanReason: block.reason,
          }
        }
      }
    }

    expect(failed, `${failed}/${total} timestamps falsely labeled today's 09:00 task as overdue; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-08: ongoing multi-day tasks are not marked LATE/overdue on interior days (500 seeded multi-day tasks)', () => {
    const rand = mulberry32(1008)
    const total = 500
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const base = new Date(2026, Math.floor(rand() * 12), Math.floor(rand() * 20) + 1, 9, 0, 0, 0).getTime()
      const spanDays = Math.floor(rand() * 6) + 2 // 2..7 days long
      const interiorOffset = Math.floor(rand() * (spanDays - 1)) + 1 // day 2 .. end day
      const startDue = base
      const endDue = addLocalDays(base, spanDays - 1, 9)
      const now = addLocalDays(base, interiorOffset, 10)

      const task: Task = {
        id: `exam-${i}`,
        subjectId: 'phy',
        title: 'Half-yearly exam week',
        kind: 'halfyearly',
        due: startDue,
        endDue,
        done: false,
      }
      const s = sampleState(now)
      s.tasks = [task]

      const summary = parentWeekSummary(s, now)
      const plan = buildTodayPlan([task], [], now, undefined, s.subjects)
      const upcoming = upcomingDeadlines([task], now, 5)

      if (summary.workLateOrOverdue === 0 && (plan[0]?.late || upcoming[0]?.badge === 'LATE')) {
        failed++
        if (!minimal) {
          minimal = {
            spanDays,
            interiorOffset,
            parentWeekSummaryOverdue: summary.workLateOrOverdue,
            todayPlanLate: plan[0]?.late,
            todayPlanContext: plan[0]?.context,
            upcomingBadge: upcoming[0]?.badge,
          }
        }
      }
    }

    expect(failed, `${failed}/${total} ongoing multi-day tasks falsely marked LATE/overdue; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-09: dayKeyToMs rejects empty/malformed keys instead of silently returning Jan 1, 1900', () => {
    const ms = dayKeyToMs('')
    expect(Number.isNaN(ms), `dayKeyToMs("") returned finite timestamp ${ms} (${new Date(ms).toISOString()}) instead of NaN`).toBe(true)
  })

  it('BUG-10: formatDueDayLabel normalizes todayMs so afternoon/evening calls still return "today" (1,000 seeded timestamps)', () => {
    const rand = mulberry32(1010)
    const total = 1000
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const month = Math.floor(rand() * 12)
      const day = Math.floor(rand() * 28) + 1
      const hour = Math.floor(rand() * 24)
      const minute = Math.floor(rand() * 60)
      const now = new Date(2026, month, day, hour, minute, 0, 0).getTime()
      const dueToday = new Date(2026, month, day, 9, 0, 0, 0).getTime()
      const label = formatDueDayLabel(dueToday, now)
      if (label !== 'today') {
        failed++
        if (!minimal) minimal = { now: new Date(now).toString(), dueToday: new Date(dueToday).toString(), got: label }
      }
    }

    expect(failed, `${failed}/${total} same-day timestamps mislabeled by formatDueDayLabel; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-11a: parentNote reports true overdue count when more than 5 tasks are overdue', () => {
    const now = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()
    const s = sampleState(now)
    s.marks = []
    s.tasks = Array.from({ length: 7 }, (_, i) => ({
      id: `od-${i}`,
      subjectId: 'math',
      title: `Overdue sheet ${i + 1}`,
      kind: 'homework' as const,
      due: addLocalDays(startOfLocalDay(now), -(i + 1), 9),
      done: false,
    }))
    const summary = parentWeekSummary(s, now)
    const note = parentNote(s, null, now)
    expect(summary.workLateOrOverdue).toBe(7)
    expect(note, `parentNote said "${note}" while parentWeekSummary.workLateOrOverdue is 7`).toContain('7 items are overdue')
  })

  it('BUG-11b: parentFacts does not report a task completed 60 days ago as "done on time this week"', () => {
    const now = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()
    const s = sampleState(now)
    const oldDay = addLocalDays(startOfLocalDay(now), -60, 9)
    s.tasks = [
      { id: 'old-1', subjectId: 'math', title: 'October worksheet', kind: 'homework', due: oldDay, done: true, doneAt: oldDay },
    ]
    const facts = parentFacts(s, now)
    expect(facts, `parentFacts claimed an October task was done this week:\n${facts}`).toContain('0 done on time this week')
  })

  it('BUG-12: topicScores ignores 0-total attempts instead of leaking NaN% into makePlan and parentFacts', () => {
    const now = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()
    const s = sampleState(now)
    s.tasks = []
    s.attempts = [{ id: 'a0', subjectId: 'phy', topic: 'Forces', score: 0, total: 0, hard: false, at: now }]
    const scores = topicScores(s)
    const plan = makePlan(s, now)
    const facts = parentFacts(s, now)

    expect(scores.every((x) => Number.isFinite(x.pct)), `topicScores emitted NaN: ${JSON.stringify(scores)}`).toBe(true)
    expect(plan.map((b) => b.reason).join(' ')).not.toContain('NaN')
    expect(facts).not.toContain('NaN')
  })

  it('BUG-13: buildTodayPlan routes weak-topic "quiz" plan blocks to action "learn"', () => {
    const now = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()
    const s = sampleState(now)
    s.tasks = []
    s.attempts = [{ id: 'a1', subjectId: 'phy', topic: 'Forces', score: 1, total: 5, hard: false, at: now }]
    const blocks = makePlan(s, now)
    const today = buildTodayPlan([], blocks, now, undefined, s.subjects)
    const quizItem = today.find((x) => x.kind === 'quiz')
    expect(quizItem).toBeDefined()
    expect(quizItem?.action, `Quick quiz block routed to "${quizItem?.action}" instead of "learn"`).toBe('learn')
  })
})
