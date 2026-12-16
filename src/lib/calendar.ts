import type { Task, TaskKind } from './types'

export const DAY_MS = 86_400_000

const VALID_KINDS = new Set<TaskKind>(['homework', 'test', 'exam', 'halfyearly', 'study', 'custom'])

export const BLOB_REVISION_OFFSETS: Record<TaskKind, readonly number[]> = {
  test: [5, 3, 1],
  exam: [10, 7, 5, 3, 1],
  halfyearly: [14, 11, 8, 6, 4, 2, 1],
  homework: [3, 1],
  custom: [3, 1],
  study: [],
}

export interface CalendarCell {
  key: string
  dayMs: number
  date: Date
  dayNumber: number
  inMonth: boolean
}

export function startOfLocalDay(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function addLocalDays(ms: number, days: number, hour?: number): number {
  const d = new Date(ms)
  d.setDate(d.getDate() + days)
  if (hour !== undefined) d.setHours(hour, 0, 0, 0)
  return d.getTime()
}

export function dayKey(ms: number): string {
  const d = new Date(ms)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function dayKeyToMs(key: string, hour = 9): number {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, hour, 0, 0, 0).getTime()
}

/** Build a Monday-first month grid (35 or 42 cells). */
export function monthGrid(year: number, monthIndex: number): CalendarCell[] {
  const first = new Date(year, monthIndex, 1)
  const firstWeekday = (first.getDay() + 6) % 7 // 0 = Mon .. 6 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const cells: CalendarCell[] = []

  for (let i = 0; i < totalCells; i++) {
    const date = new Date(year, monthIndex, 1 - firstWeekday + i, 0, 0, 0, 0)
    cells.push({
      key: dayKey(date.getTime()),
      dayMs: date.getTime(),
      date,
      dayNumber: date.getDate(),
      inMonth: date.getMonth() === monthIndex,
    })
  }
  return cells
}

export function normalizeTaskKind(kind: unknown): TaskKind {
  return typeof kind === 'string' && VALID_KINDS.has(kind as TaskKind) ? (kind as TaskKind) : 'homework'
}

export function isAssessmentKind(kind: TaskKind): boolean {
  return kind === 'test' || kind === 'exam' || kind === 'halfyearly'
}

export function taskChapters(task: Pick<Task, 'chapter' | 'chapters'>): string[] {
  const list: string[] = []
  if (Array.isArray(task.chapters)) {
    for (const c of task.chapters) {
      if (typeof c === 'string' && c.trim() && !list.includes(c.trim())) list.push(c.trim())
    }
  }
  if (typeof task.chapter === 'string' && task.chapter.trim() && !list.includes(task.chapter.trim())) {
    list.push(task.chapter.trim())
  }
  return list
}

export function shortChapterName(chapter: string): string {
  const stripped = chapter.replace(/^chapter\s+\d+\s*[:\-–—]\s*/i, '').trim()
  return stripped || chapter.trim()
}

export function kindLabel(kind: TaskKind, customKind?: string): string {
  switch (kind) {
    case 'exam':
      return 'Exam'
    case 'test':
      return 'Test'
    case 'halfyearly':
      return 'Half-yearly'
    case 'homework':
      return 'Homework'
    case 'study':
      return 'Study session'
    case 'custom':
      return customKind?.trim() || 'Custom'
  }
}

export function formatDefaultTitle(
  subjectName: string,
  kind: TaskKind,
  chapters: string[],
  customKind?: string,
): string {
  const kindWord =
    kind === 'custom'
      ? (customKind?.trim() || 'task')
      : kind === 'halfyearly'
        ? 'half-yearly'
        : kind === 'study'
          ? 'study session'
          : kind
  const base = `${subjectName} ${kindWord}`.trim()
  if (!chapters.length) return base
  const names = chapters.map(shortChapterName)
  const suffix = names.length > 2 ? `${names.slice(0, 2).join(', ')}…` : names.join(', ')
  return `${base}: ${suffix}`
}

/**
 * Pure rules-based revision planner for Blob (no AI calls).
 * Generates lighter study-session tasks on spaced days before a test, exam or half-yearly.
 */
export function planBlobSessions(task: Task, now = Date.now()): Task[] {
  const kind = normalizeTaskKind(task.kind)
  if (!task.blob || task.fromTask || kind === 'study') return []

  const dueDay = startOfLocalDay(task.due)
  const today = startOfLocalDay(now)
  const offsets = BLOB_REVISION_OFFSETS[kind] ?? []
  const validOffsets = offsets.filter((offset) => {
    const day = addLocalDays(dueDay, -offset, 0)
    return day >= today && day < dueDay
  })
  if (!validOffsets.length) return []

  const chapters = taskChapters(task)
  const sourceIds = task.sourceIds?.length ? [...task.sourceIds] : undefined

  return validOffsets.map((offset, idx) => {
    const chapter = chapters.length ? chapters[idx % chapters.length] : undefined
    const title = chapter ? `Study: ${shortChapterName(chapter)}` : `Study: ${task.title}`
    return {
      id: `blob-${task.id}-${offset}`,
      subjectId: task.subjectId,
      title,
      kind: 'study',
      due: addLocalDays(dueDay, -offset, 9),
      done: false,
      ...(chapter ? { chapter, chapters: [chapter] } : {}),
      ...(sourceIds ? { sourceIds } : {}),
      blob: false,
      fromTask: task.id,
    }
  })
}

/**
 * Pure helper: replaces Blob's study sessions for `parentTask` in `tasks`.
 * When `parentTask.blob` is off, removes all sessions belonging to `parentTask`.
 * When `parentTask.blob` is on, generates fresh sessions while preserving done state on matching IDs.
 */
export function syncBlobSessions(tasks: Task[], parentTask: Task, now = Date.now()): Task[] {
  const prevById = new Map<string, Task>()
  for (const t of tasks) {
    if (t.fromTask === parentTask.id) prevById.set(t.id, t)
  }
  const withoutChildren = tasks.filter((t) => t.fromTask !== parentTask.id)
  if (!parentTask.blob) return withoutChildren

  const planned = planBlobSessions(parentTask, now).map((session) => {
    const prev = prevById.get(session.id)
    return prev?.done ? { ...session, done: true, doneAt: prev.doneAt } : session
  })
  return [...withoutChildren, ...planned]
}

export function taskSpansDay(task: Task, dayMs: number): boolean {
  const target = startOfLocalDay(dayMs)
  const start = startOfLocalDay(task.due)
  const end = task.endDue ? Math.max(start, startOfLocalDay(task.endDue)) : start
  return target >= start && target <= end
}

const KIND_ORDER: Record<TaskKind, number> = {
  halfyearly: 0,
  exam: 1,
  test: 2,
  homework: 3,
  custom: 4,
  study: 5,
}

export function tasksForDay(tasks: Task[], dayMs: number): Task[] {
  return tasks
    .filter((t) => taskSpansDay(t, dayMs))
    .sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done)
      const ka = KIND_ORDER[normalizeTaskKind(a.kind)] ?? 4
      const kb = KIND_ORDER[normalizeTaskKind(b.kind)] ?? 4
      if (ka !== kb) return ka - kb
      return a.due - b.due
    })
}

export function formatDayRange(startMs: number, endMs?: number): string {
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  if (!endMs || startOfLocalDay(endMs) <= startOfLocalDay(startMs)) return fmt(startMs)
  return `${fmt(startMs)} – ${fmt(endMs)}`
}
