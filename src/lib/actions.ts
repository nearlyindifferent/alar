import * as chrono from 'chrono-node'
import { isAssessmentKind, normalizeTaskKind, planBlobSessions, syncBlobSessions } from './calendar'
import { getState, setState, uid } from './store'
import { chaptersOf } from './subjects'
import type { AppState, Task, TaskKind } from './types'

export const TASK_XP: Record<TaskKind, number> = {
  homework: 20,
  test: 40,
  exam: 60,
  halfyearly: 80,
  study: 15,
  custom: 20,
}

export function taskXp(kind: Task['kind']): number {
  return TASK_XP[normalizeTaskKind(kind)] ?? 20
}

/** Add XP when ticking a task done, or take it back when unticking (never below 0). */
export function applyTaskXp(currentXp: number, kind: Task['kind'], nextDone: boolean): number {
  const base = Number.isFinite(currentXp) ? Math.max(0, currentXp) : 0
  const delta = taskXp(kind) * (nextDone ? 1 : -1)
  return Math.max(0, base + delta)
}

function escapeRegExp(v: string) {
  return v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripChapterPrefix(chapter: string): string {
  return chapter.replace(/^chapter\s+\d+\s*[:\-–—]?\s*/i, '').trim()
}

export function matchChapter(
  text: string,
  s: AppState,
  subjectId?: string,
): { subjectId: string; chapter: string } | null {
  const low = text.toLowerCase()
  const subjects = subjectId ? s.subjects.filter((x) => x.id === subjectId) : s.subjects
  const scoped = Boolean(subjectId)

  const hits: { subjectId: string; chapter: string; priority: number }[] = []

  for (const sub of subjects) {
    for (const ch of chaptersOf(sub.id, s)) {
      const full = ch.trim().toLowerCase()
      if (!full) continue
      if (low.includes(full)) {
        hits.push({ subjectId: sub.id, chapter: ch, priority: 4 })
        continue
      }
      const topic = stripChapterPrefix(ch).toLowerCase()
      if (topic.length >= 3 && low.includes(topic)) {
        hits.push({ subjectId: sub.id, chapter: ch, priority: 3 })
        continue
      }
      if (scoped) {
        const numMatch = ch.match(/^(chapter\s+\d+)\b/i)
        if (numMatch && new RegExp(`\\b${numMatch[1].replace(/\s+/, '\\s+')}\\b`, 'i').test(low)) {
          hits.push({ subjectId: sub.id, chapter: ch, priority: 2 })
          continue
        }
      }
      if (topic.length >= 4) {
        const stem = topic.slice(0, 4)
        if (new RegExp(`\\b${escapeRegExp(stem)}`, 'i').test(low)) {
          hits.push({ subjectId: sub.id, chapter: ch, priority: 1 })
        }
      }
    }
  }

  if (!hits.length) return null
  hits.sort((a, b) => b.priority - a.priority || b.chapter.length - a.chapter.length)
  return { subjectId: hits[0].subjectId, chapter: hits[0].chapter }
}

// ---------- tasks from plain English ----------
export function parseTask(text: string, s: AppState, now = new Date(), subjectId?: string) {
  const parsed = chrono.parse(text, now, { forwardDate: true })[0]
  const low = text.toLowerCase()
  const subj =
    (subjectId ? s.subjects.find((x) => x.id === subjectId) : undefined) ??
    s.subjects.find((x) => new RegExp(`\\b${escapeRegExp(x.name.toLowerCase())}\\b`).test(low)) ??
    // Short forms only: a whole word like "chem", "phys" or "maths". "Compare" is not Computer Science.
    s.subjects.find((x) => {
      const name = x.name.toLowerCase()
      return name.length >= 4 && (low.match(/[a-z]{4,}/g) ?? []).some((w) => name.startsWith(w) || (w.startsWith(name.slice(0, 4)) && w.length <= 5))
    })
  let due = parsed?.start.date() ?? new Date(now.getTime() + 7 * 86_400_000)
  if (!parsed?.start.isCertain('hour')) {
    due.setHours(9, 0, 0, 0)
    // "today" typed in the afternoon: due by the end of today, not this morning.
    if (due.getTime() < now.getTime() && due.toDateString() === now.toDateString()) due.setHours(23, 59, 0, 0)
  }
  let title = parsed ? (text.slice(0, parsed.index) + text.slice(parsed.index + parsed.text.length)) : text
  title = title.replace(/\b(due|by|on|for|at)\s*$/i, '').replace(/\s+/g, ' ').trim() || text
  const kind: TaskKind = /\b(half[- ]?yearly|mid[- ]?term)\b/i.test(text)
    ? 'halfyearly'
    : /\b(exams?|finals?)\b/i.test(text)
      ? 'exam'
      : /\b(test|quiz|mock|paper)\b/i.test(text)
        ? 'test'
        : /\b(study|revision|revise)\b/i.test(text)
          ? 'study'
          : 'homework'
  const chMatch = isAssessmentKind(kind) || kind === 'study' ? matchChapter(text, s, subjectId ?? subj?.id) : null
  const resolvedSubjectId = subjectId ?? subj?.id ?? chMatch?.subjectId ?? s.subjects[0]?.id ?? ''
  return {
    title,
    subjectId: resolvedSubjectId,
    due: due.getTime(),
    kind,
    chapter: chMatch?.chapter,
    matchedSubject: Boolean(subjectId || subj || chMatch),
    matchedDate: !!parsed,
  }
}

export function addTask(text: string, subjectId?: string) {
  const s = getState()
  const p = parseTask(text, s, new Date(), subjectId)
  const sid = subjectId ?? p.subjectId
  if (!sid) return null
  const blobOn = isAssessmentKind(p.kind)
  const t: Task = {
    id: uid(),
    subjectId: sid,
    title: p.title,
    kind: p.kind,
    due: p.due,
    done: false,
    ...(p.chapter ? { chapter: p.chapter, chapters: [p.chapter] } : {}),
    ...(blobOn ? { blob: true } : {}),
  }
  const sessions = blobOn ? planBlobSessions(t) : []
  setState((st) => ({ ...st, tasks: [...st.tasks, t, ...sessions] }))
  return t
}

export interface CalendarTaskInput {
  subjectId: string
  title: string
  kind: TaskKind
  customKind?: string
  due: number
  endDue?: number
  chapters?: string[]
  sourceIds?: string[]
  blob?: boolean
}

export function addCalendarTask(input: CalendarTaskInput, now = Date.now()): Task | null {
  if (!input.subjectId) return null
  const chapters = (input.chapters ?? []).filter((c) => c.trim().length > 0)
  const sourceIds = (input.sourceIds ?? []).filter((id) => id.trim().length > 0)
  const blob = input.blob ?? isAssessmentKind(input.kind)
  const t: Task = {
    id: uid(),
    subjectId: input.subjectId,
    title: input.title.trim() || 'Untitled task',
    kind: input.kind,
    ...(input.kind === 'custom' && input.customKind?.trim() ? { customKind: input.customKind.trim() } : {}),
    due: input.due,
    ...(input.endDue && input.endDue > input.due ? { endDue: input.endDue } : {}),
    done: false,
    ...(chapters.length ? { chapter: chapters[0], chapters } : {}),
    ...(sourceIds.length ? { sourceIds } : {}),
    blob,
  }
  const sessions = blob ? planBlobSessions(t, now) : []
  setState((st) => ({ ...st, tasks: [...st.tasks, t, ...sessions] }))
  return t
}

/** Turn Blob on or off for a task; turning off removes its planned study sessions. */
export function setTaskBlob(taskId: string, enabled: boolean, now = Date.now()) {
  setState((st) => {
    const target = st.tasks.find((t) => t.id === taskId)
    if (!target) return st
    const updated: Task = { ...target, blob: enabled }
    const replaced = st.tasks.map((t) => (t.id === taskId ? updated : t))
    return { ...st, tasks: syncBlobSessions(replaced, updated, now) }
  })
}

export function removeTask(taskId: string) {
  setState((st) => ({
    ...st,
    tasks: st.tasks.filter((t) => t.id !== taskId && t.fromTask !== taskId),
  }))
}

export function toggleTask(id: string): { done: boolean; xpDelta: number } | null {
  let change: { done: boolean; xpDelta: number } | null = null
  setState((s) => {
    const target = s.tasks.find((t) => t.id === id)
    if (!target) return s
    const nextDone = !target.done
    const prevXp = typeof s.xp === 'number' && Number.isFinite(s.xp) ? s.xp : 0
    const xp = applyTaskXp(prevXp, target.kind, nextDone)
    change = { done: nextDone, xpDelta: xp - prevXp } // XP never drops below 0, so report what really changed
    return {
      ...s,
      xp,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: nextDone, doneAt: nextDone ? Date.now() : undefined } : t)),
    }
  })
  return change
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

/** "Mock 72", "End of year: 81%" -> { label, percent }. Also takes "36/50". Null when there is no usable mark. */
export function parseMark(text: string): { label: string; percent: number } | null {
  // Only a fraction or number at the end is the mark, so a date like "09/02 Mock 50%" is not read as 9/2.
  const frac = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/)
  const pct = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*%?\s*$/)
  const m = frac ?? pct
  if (!m) return null
  const percent = Math.round(frac ? (100 * +frac[1]) / +frac[2] : +pct![1])
  if (!(percent >= 0 && percent <= 100)) return null
  const label = text.replace(m[0], '').replace(/[\s:,-]+$/, '').trim() || 'Test'
  return { label, percent }
}

export function addMark(subjectId: string, text: string) {
  const p = parseMark(text)
  if (!p) return false
  setState((s) => ({ ...s, marks: [...s.marks, { id: uid(), subjectId, ...p, at: Date.now() }] }))
  return true
}

/** Record a focus session: the minutes actually studied (time on the board), out of the minutes planned. */
export function logFocus(subjectId: string, minutes: number, planned: number) {
  if (!Number.isFinite(minutes) || minutes < 1 || !Number.isFinite(planned) || planned <= 0) return
  const completed = minutes >= planned
  setState((s) => ({ ...s, focusLog: [...(s.focusLog ?? []), { subjectId, minutes, planned, completed, at: Date.now() }], xp: (s.xp ?? 0) + (completed ? planned : Math.floor(minutes / 2)) }))
}

export function removeMark(id: string) {
  setState((s) => ({ ...s, marks: s.marks.filter((m) => m.id !== id) }))
}

/** One honest sentence on where to focus: the subject whose predicted mark is lowest, or falling. */
export function gradeAdvice(s: AppState): string | null {
  const rows = s.subjects
    .map((sub) => {
      const ms = s.marks.filter((m) => m.subjectId === sub.id).sort((a, b) => a.at - b.at).map((m) => m.percent)
      return { name: sub.name, next: predict(ms), last: ms[ms.length - 1], first: ms[ms.length - 2], n: ms.length } // first: the mark before the latest
    })
    .filter((r) => r.next !== null)
  if (!rows.length) return null
  const falling = rows.filter((r) => r.n > 1 && r.last < r.first).sort((a, b) => a.last - a.first - (b.last - b.first))[0]
  if (falling) return `${falling.name} has gone from ${falling.first}% to ${falling.last}%. Put it first this week.`
  const low = [...rows].sort((a, b) => a.next! - b.next!)[0]
  return `${low.name} is your lowest at about ${low.next}% next time. A little every day there helps most.`
}
