import * as chrono from 'chrono-node'
import { useSyncExternalStore } from 'react'
import { getState, setState, uid } from './store'
import type { AppState, Source, Subject, Task } from './types'

// ---------- toast with undo ----------
let toast: { text: string; undo?: () => void } | null = null
const subs = new Set<() => void>()
let timer: number | undefined
export function showToast(text: string, undo?: () => void) {
  toast = { text, undo }
  subs.forEach((f) => f())
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    toast = null
    subs.forEach((f) => f())
  }, 5000)
}
export const useToast = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => toast)

// ---------- archive (kept 30 days, then dropped on load) ----------
type Kind = 'task' | 'source' | 'subject'
const listOf = { task: 'tasks', source: 'sources', subject: 'subjects' } as const

export function archive(kind: Kind, id: string) {
  const before = getState()
  const list = before[listOf[kind]] as (Task | Source | Subject)[]
  const item = list.find((x) => x.id === id)
  if (!item) return
  setState((s) => ({
    ...s,
    [listOf[kind]]: (s[listOf[kind]] as { id: string }[]).filter((x) => x.id !== id),
    archive: [...s.archive, { kind, item, archivedAt: Date.now() }],
  }))
  showToast(`Moved to Archive`, () => setState(() => before))
}

export function restore(i: number) {
  setState((s) => {
    const a = s.archive[i]
    if (!a) return s
    const key = listOf[a.kind]
    return { ...s, [key]: [...(s[key] as object[]), a.item], archive: s.archive.filter((_, j) => j !== i) } as AppState
  })
}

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
export function tMinus(due: number, now = Date.now()) {
  const ms = due - now
  if (ms <= 0) return 'OVERDUE'
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor((ms % 86_400_000) / 3_600_000)
  return d > 0 ? `T-MINUS ${d}D ${h}H` : `T-MINUS ${h}H ${Math.floor((ms % 3_600_000) / 60_000)}M`
}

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
