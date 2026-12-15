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

/** Latest quiz % per subject+topic. */
export function topicScores(s: AppState) {
  const latest = new Map<string, { subjectId: string; topic: string; pct: number; at: number }>()
  for (const a of s.attempts) {
    const k = a.subjectId + '|' + a.topic
    const prev = latest.get(k)
    if (!prev || a.at > prev.at) latest.set(k, { subjectId: a.subjectId, topic: a.topic, pct: a.score / a.total, at: a.at })
  }
  return [...latest.values()]
}

function taskScore(t: Task, now: number) {
  const d = daysLeft(t.due, now)
  const urgency = d <= 0 ? 200 : 100 / (1 + d)
  return urgency * (t.kind === 'test' ? 1.5 : 1)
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
    if (t.done) continue
    const d = daysLeft(t.due, now)
    if (d > 14) continue
    const when = d <= 0 ? 'overdue' : d < 1 ? 'due today' : `due in ${Math.ceil(d)} day${Math.ceil(d) === 1 ? '' : 's'}`
    if (t.kind === 'test') {
      blocks.push({
        id: 'rev-' + t.id, kind: 'revise', subjectId: t.subjectId, taskId: t.id,
        title: `Revise for: ${t.title}`, minutes: 20, score: taskScore(t, now),
        reason: `${name(t.subjectId)} test ${when}.`,
      })
    } else {
      blocks.push({
        id: 'task-' + t.id, kind: 'task', subjectId: t.subjectId, taskId: t.id,
        title: t.title, minutes: 30, score: taskScore(t, now),
        reason: `${name(t.subjectId)} homework ${when}.`,
      })
    }
  }

  for (const w of topicScores(s)) {
    if (w.pct >= 0.7) continue
    const testSoon = s.tasks.some((t) => !t.done && t.kind === 'test' && t.subjectId === w.subjectId && daysLeft(t.due, now) <= 7)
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
