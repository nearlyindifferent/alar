import { isAssessmentKind, normalizeTaskKind, taskChapters } from './calendar'
import type { AppState, Task } from './types'

export interface PlanBlock {
  id: string
  kind: 'task' | 'revise' | 'quiz'
  subjectId: string
  title: string
  minutes: number
  score: number
  reason: string // plain words; Blob may rephrase but the decision is made here
  taskId?: string
  topic?: string
}

const DAY = 86_400_000

export function daysLeft(due: number, now: number) {
  return (due - now) / DAY
}

/** Calendar-day difference between `due` and `now` (0 = today, 1 = tomorrow, < 0 = overdue). */
export function calendarDaysLeft(due: number, now = Date.now()): number {
  const dueDay = new Date(due).setHours(0, 0, 0, 0)
  const nowDay = new Date(now).setHours(0, 0, 0, 0)
  return Math.round((dueDay - nowDay) / DAY)
}

export function isOverdue(due: number, now = Date.now()): boolean {
  return calendarDaysLeft(due, now) < 0
}

export function dueLabel(due: number, now = Date.now()): string {
  const days = calendarDaysLeft(due, now)
  return days < 0 ? 'Overdue' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
}

export function nextDueTask(tasks: Task[], subjectId: string): Task | undefined {
  const open = tasks.filter((t) => t.subjectId === subjectId && !t.done).sort((a, b) => a.due - b.due)
  return open.find((t) => !t.fromTask) ?? open[0]
}

export interface UrgentChapterTest {
  task: Task
  days: number
  message: string
}

/** Soonest open test for a chapter due within 7 days (including overdue/today). */
export function chapterUrgentTest(
  tasks: Task[],
  subjectId: string,
  chapter?: string,
  now = Date.now(),
): UrgentChapterTest | null {
  if (!chapter) return null
  const tests = tasks
    .filter(
      (t) =>
        !t.done &&
        isAssessmentKind(normalizeTaskKind(t.kind)) &&
        t.subjectId === subjectId &&
        taskChapters(t).includes(chapter),
    )
    .map((task) => ({ task, days: calendarDaysLeft(task.due, now) }))
    .filter((x) => x.days <= 7)
    .sort((a, b) => a.task.due - b.task.due)

  const next = tests[0]
  if (!next) return null
  const prefix =
    next.days < 0
      ? 'Test overdue'
      : next.days === 0
        ? 'Test today'
        : next.days === 1
          ? 'Test tomorrow'
          : `Test in ${next.days} days`
  return { task: next.task, days: next.days, message: `${prefix}. Play this first.` }
}

export interface OrderedLearnUnit {
  chapter?: string
  unitNumber: number
  urgentTest: UrgentChapterTest | null
}

/** Move chapters with a test due within 7 days to the top of the Learn list (soonest test first). */
export function sortLearnUnits(
  units: (string | undefined)[],
  tasks: Task[],
  subjectId: string,
  now = Date.now(),
): OrderedLearnUnit[] {
  const annotated = units.map((chapter, idx) => ({
    chapter,
    unitNumber: idx + 1,
    urgentTest: chapterUrgentTest(tasks, subjectId, chapter, now),
  }))
  const urgent = annotated
    .filter((u) => u.urgentTest !== null)
    .sort((a, b) => a.urgentTest!.task.due - b.urgentTest!.task.due || a.unitNumber - b.unitNumber)
  const rest = annotated.filter((u) => u.urgentTest === null)
  return [...urgent, ...rest]
}

/** Latest quiz % per subject+topic. */
export function topicScores(s: AppState) {
  const latest = new Map<string, { subjectId: string; topic: string; pct: number; at: number }>()
  for (const a of s.attempts) {
    if (!(a.total > 0)) continue // a 0-question attempt has no score
    const k = a.subjectId + '|' + a.topic
    const prev = latest.get(k)
    if (!prev || a.at > prev.at) latest.set(k, { subjectId: a.subjectId, topic: a.topic, pct: a.score / a.total, at: a.at })
  }
  return [...latest.values()]
}

function taskScore(t: Task, now: number) {
  const d = calendarDaysLeft(t.due, now) // whole calendar days, so a task due at 9:00 today is not overdue at 10:00
  const urgency = d < 0 ? 200 : 100 / (1 + d)
  return urgency * (isAssessmentKind(normalizeTaskKind(t.kind)) ? 1.5 : 1)
}

/**
 * The whole "what should I study next" decision, as plain rules:
 * score = urgency (sooner due = higher, tests x1.5) + weakness (low quiz score = higher),
 * then fill the minutes the student has today, highest score first.
 */
export function makePlan(s: AppState, now: number, minutes = s.settings.minutesToday): PlanBlock[] {
  const name = (id: string) => s.subjects.find((x) => x.id === id)?.name ?? 'Subject'
  const blocks: PlanBlock[] = []

  for (const t of s.tasks) {
    if (t.done || t.fromTask) continue
    const d = calendarDaysLeft(t.due, now)
    if (d > 14) continue
    const kind = normalizeTaskKind(t.kind)
    const when = d < 0 ? 'overdue' : d === 0 ? 'due today' : `due in ${d} day${d === 1 ? '' : 's'}`
    if (isAssessmentKind(kind)) {
      const kindWord = kind === 'halfyearly' ? 'half-yearly' : kind
      blocks.push({
        id: 'rev-' + t.id, kind: 'revise', subjectId: t.subjectId, taskId: t.id,
        title: `Revise for: ${t.title}`, minutes: 20, score: taskScore(t, now),
        reason: `${name(t.subjectId)} ${kindWord} ${when}.`,
      })
    } else {
      const kindWord = kind === 'study' ? 'study session' : kind === 'custom' ? (t.customKind || 'task') : 'homework'
      blocks.push({
        id: 'task-' + t.id, kind: 'task', subjectId: t.subjectId, taskId: t.id,
        title: t.title, minutes: kind === 'study' ? 20 : 30, score: taskScore(t, now),
        reason: `${name(t.subjectId)} ${kindWord} ${when}.`,
      })
    }
  }

  for (const w of topicScores(s)) {
    if (w.pct >= 0.7) continue
    const testSoon = s.tasks.some(
      (t) => !t.done && isAssessmentKind(normalizeTaskKind(t.kind)) && t.subjectId === w.subjectId && daysLeft(t.due, now) <= 7,
    )
    blocks.push({
      id: `quiz-${w.subjectId}-${w.topic}`, kind: 'quiz', subjectId: w.subjectId, topic: w.topic,
      title: `Quick quiz: ${w.topic}`, minutes: 10, score: (1 - w.pct) * 40 * (testSoon ? 2 : 1),
      reason: `You scored ${Math.round(w.pct * 100)}% on ${w.topic} last time${testSoon ? ' and the test is close' : ''}.`,
    })
  }

  blocks.sort((a, b) => b.score - a.score)
  const out: PlanBlock[] = []
  let used = 0
  for (const b of blocks) {
    if (out.length && used + b.minutes > minutes) continue
    out.push(b)
    used += b.minutes
  }
  return out
}
