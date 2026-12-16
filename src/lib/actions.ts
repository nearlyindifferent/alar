import * as chrono from 'chrono-node'
import { getState, setState, uid } from './store'
import type { AppState, Task } from './types'

// ---------- tasks from plain English ----------
export function parseTask(text: string, s: AppState, now = new Date()) {
  const parsed = chrono.parse(text, now, { forwardDate: true })[0]
  const low = text.toLowerCase()
  const subj =
    s.subjects.find((x) => low.includes(x.name.toLowerCase())) ??
    s.subjects.find((x) => low.includes(x.name.toLowerCase().slice(0, 4)))
  let due = parsed?.start.date() ?? new Date(now.getTime() + 7 * 86_400_000)
  if (!parsed?.start.isCertain('hour')) due.setHours(9, 0, 0, 0)
  let title = parsed ? (text.slice(0, parsed.index) + text.slice(parsed.index + parsed.text.length)) : text
  title = title.replace(/\b(due|by|on|for|at)\s*$/i, '').replace(/\s+/g, ' ').trim() || text
  const kind: Task['kind'] = /\b(test|exam|quiz|mock|paper)\b/i.test(text) ? 'test' : 'homework'
  return { title, subjectId: subj?.id ?? s.subjects[0]?.id ?? '', due: due.getTime(), kind, matchedSubject: !!subj, matchedDate: !!parsed }
}

export function addTask(text: string, subjectId?: string) {
  const s = getState()
  const p = parseTask(text, s)
  if (!(subjectId ?? p.subjectId)) return null
  const t: Task = { id: uid(), subjectId: subjectId ?? p.subjectId, title: p.title, kind: p.kind, due: p.due, done: false }
  setState((st) => ({ ...st, tasks: [...st.tasks, t] }))
  return t
}

export function toggleTask(id: string) {
  setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: t.done ? undefined : Date.now() } : t)) }))
}

// ---------- countdown label ----------

// ---------- grades (O Level style bands) ----------
export function grade(p: number) {
  return p >= 90 ? 'A*' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : p >= 40 ? 'E' : 'U'
}
/** Predicted next mark: straight-line trend of the last 3 marks, clamped 0-100. */
export function predict(marks: number[]) {
  if (!marks.length) return null
  const m = marks.slice(-3)
  if (m.length === 1) return m[0]
  const step = (m[m.length - 1] - m[0]) / (m.length - 1)
  return Math.max(0, Math.min(100, Math.round(m[m.length - 1] + step)))
}
