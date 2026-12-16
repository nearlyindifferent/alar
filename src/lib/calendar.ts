import type { AppState, Task, TaskKind } from './types'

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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return Number.NaN // an empty or broken date input is not a date
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, hour, 0, 0, 0).getTime()
}

/** The last day a task covers: its end day for multi-day tasks, else its due day. Overdue means this day has passed. */
function taskEndDay(t: Task): number {
  const start = startOfLocalDay(t.due)
  return t.endDue ? Math.max(start, startOfLocalDay(t.endDue)) : start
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

export function isMultiDayTask(task: Pick<Task, 'due' | 'endDue'>): boolean {
  return Boolean(task.endDue && startOfLocalDay(task.endDue) > startOfLocalDay(task.due))
}

/** Group monthGrid into Monday-first week rows of 7 cells. */
export function monthWeeks(year: number, monthIndex: number): CalendarCell[][] {
  const flat = monthGrid(year, monthIndex)
  const weeks: CalendarCell[][] = []
  for (let i = 0; i < flat.length; i += 7) {
    weeks.push(flat.slice(i, i + 7))
  }
  return weeks
}

/** Build the 7-day Monday-first week containing `dayMs`. */
export function weekCellsForDay(dayMs: number): CalendarCell[] {
  const d = new Date(startOfLocalDay(dayMs))
  const weekday = (d.getDay() + 6) % 7 // 0 = Mon .. 6 = Sun
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - weekday, 0, 0, 0, 0)
  const targetMonth = d.getMonth()
  const cells: CalendarCell[] = []
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 0, 0, 0, 0)
    cells.push({
      key: dayKey(cur.getTime()),
      dayMs: cur.getTime(),
      date: cur,
      dayNumber: cur.getDate(),
      inMonth: cur.getMonth() === targetMonth,
    })
  }
  return cells
}

export interface WeekSpanSegment {
  task: Task
  colStart: number // 1..7 (CSS grid column)
  span: number // 1..7
  lane: number // 0-based vertical lane
  continuesLeft: boolean
  continuesRight: boolean
}

/**
 * Compute continuous multi-day bars for a single 7-day week row, packed into non-overlapping lanes.
 */
export function weekSpanSegments(
  weekCells: CalendarCell[],
  tasks: Task[],
): { segments: WeekSpanSegment[]; laneCount: number } {
  if (weekCells.length !== 7) return { segments: [], laneCount: 0 }
  const weekStart = weekCells[0].dayMs
  const weekEnd = weekCells[6].dayMs

  const raw = tasks
    .filter((t) => normalizeTaskKind(t.kind) !== 'study' && isMultiDayTask(t))
    .map((task) => {
      const start = startOfLocalDay(task.due)
      const end = Math.max(start, startOfLocalDay(task.endDue!))
      if (end < weekStart || start > weekEnd) return null
      const clampedStart = Math.max(start, weekStart)
      const clampedEnd = Math.min(end, weekEnd)
      const startIdx = Math.max(0, Math.min(6, Math.round((clampedStart - weekStart) / DAY_MS)))
      const endIdx = Math.max(startIdx, Math.min(6, Math.round((clampedEnd - weekStart) / DAY_MS)))
      return {
        task,
        colStart: startIdx + 1,
        span: endIdx - startIdx + 1,
        continuesLeft: start < weekStart,
        continuesRight: end > weekEnd,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => {
      if (a.colStart !== b.colStart) return a.colStart - b.colStart
      if (b.span !== a.span) return b.span - a.span
      const ka = KIND_ORDER[normalizeTaskKind(a.task.kind)] ?? 4
      const kb = KIND_ORDER[normalizeTaskKind(b.task.kind)] ?? 4
      return ka - kb
    })

  // Greedy lane packing so overlapping multi-day spans never collide
  const laneEnds: number[] = []
  const segments: WeekSpanSegment[] = []
  for (const item of raw) {
    const colEnd = item.colStart + item.span - 1
    let lane = laneEnds.findIndex((endCol) => item.colStart > endCol)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(colEnd)
    } else {
      laneEnds[lane] = colEnd
    }
    segments.push({ ...item, lane })
  }

  return { segments, laneCount: laneEnds.length }
}

export interface DayTaskPartition {
  deadlines: Task[]
  singleDayDeadlines: Task[]
  multiDayDeadlines: Task[]
  studySessions: Task[]
}

export function partitionDayTasks(tasks: Task[], dayMs: number): DayTaskPartition {
  const all = tasksForDay(tasks, dayMs)
  const deadlines: Task[] = []
  const singleDayDeadlines: Task[] = []
  const multiDayDeadlines: Task[] = []
  const studySessions: Task[] = []

  for (const t of all) {
    if (normalizeTaskKind(t.kind) === 'study') {
      studySessions.push(t)
    } else {
      deadlines.push(t)
      if (isMultiDayTask(t)) multiDayDeadlines.push(t)
      else singleDayDeadlines.push(t)
    }
  }
  return { deadlines, singleDayDeadlines, multiDayDeadlines, studySessions }
}

export interface UpcomingDeadline {
  task: Task
  daysLeft: number
  phrase: string
  badge: string
  urgent: boolean
}

export function formatDaysPhrase(days: number): string {
  if (days < 0) {
    const abs = Math.abs(days)
    return abs === 1 ? '1 day overdue' : `${abs} days overdue`
  }
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

/** Expand compact shorthand like "(Q1–8)" into plain words without changing stored data. */
export function formatReadableTitle(title: string): string {
  return title
    .replace(/\bQ(\d+\s*[–—-]\s*\d+)\b/g, 'questions $1')
    .replace(/\bQ(\d+)\b/g, 'question $1')
}

/** Format minutes in plain English, e.g. 70 -> "1 hour 10 minutes", 20 -> "20 minutes". */
export function formatDurationWords(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  if (total < 60) return total === 1 ? '1 minute' : `${total} minutes`
  const hours = Math.floor(total / 60)
  const rem = total % 60
  const hourText = hours === 1 ? '1 hour' : `${hours} hours`
  if (rem === 0) return hourText
  const minText = rem === 1 ? '1 minute' : `${rem} minutes`
  return `${hourText} ${minText}`
}

/** Plain summary line under Today: count + total duration in words. */
export function formatTodaySummary(openCount: number, totalMinutes: number, doneTodayCount: number): string {
  if (openCount <= 0) {
    return doneTodayCount > 0 ? 'All done for today.' : 'Nothing scheduled for today.'
  }
  const itemText = openCount === 1 ? '1 thing' : `${openCount} things`
  return `${itemText} to do, about ${formatDurationWords(totalMinutes)} in total.`
}

/** Plain date label relative to today: "today", "tomorrow", weekday within 6 days, or "27 December". */
export function formatDueDayLabel(dueMs: number, todayMs: number): string {
  const dueDay = startOfLocalDay(dueMs)
  const days = Math.round((dueDay - startOfLocalDay(todayMs)) / DAY_MS)
  if (days < 0) return formatDaysPhrase(days)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days <= 6) {
    return new Date(dueDay).toLocaleDateString(undefined, { weekday: 'long' })
  }
  return new Date(dueDay).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
}

/** Compact date block parts for Coming up rows, e.g. { weekday: "FRI", day: "18" }. */
export function formatDateBlock(ms: number): { weekday: string; day: string } {
  const d = new Date(ms)
  const weekday = d
    .toLocaleDateString(undefined, { weekday: 'short' })
    .replace(/\.$/, '')
    .toUpperCase()
  return { weekday, day: String(d.getDate()) }
}

function withDefiniteArticle(title: string): string {
  const clean = formatReadableTitle(title).trim()
  return /^the\s/i.test(clean) ? clean : `the ${clean}`
}

function describeTaskContext(task: Task, subjectName: string, todayMs: number, parent?: Task): string {
  const kind = normalizeTaskKind(task.kind)
  // A multi-day task that has started but not ended counts as today, not overdue.
  const endDays = Math.round((taskEndDay(task) - todayMs) / DAY_MS)
  const days = endDays < 0 ? endDays : Math.max(0, Math.round((startOfLocalDay(task.due) - todayMs) / DAY_MS))

  if (kind === 'study') {
    if (parent) {
      return `Revision for ${withDefiniteArticle(parent.title)} (${formatDueDayLabel(parent.due, todayMs)})`
    }
    return subjectName ? `${subjectName} study session` : 'Scheduled study session'
  }

  if (kind === 'homework') {
    const label = subjectName ? `${subjectName} homework` : 'Homework'
    return days < 0 ? `${label}, ${formatDaysPhrase(days)}` : `${label}, due ${formatDueDayLabel(task.due, todayMs)}`
  }

  if (isAssessmentKind(kind)) {
    const kindWord = kind === 'halfyearly' ? 'half-yearly exam' : kind
    const label = subjectName ? `${subjectName} ${kindWord}` : kindLabel(kind)
    if (days < 0) return `${label}, ${formatDaysPhrase(days)}`
    if (days === 0) return `${label}, today`
    if (days === 1) return `${label}, tomorrow`
    return `${label}, on ${formatDueDayLabel(task.due, todayMs)}`
  }

  const customWord = task.customKind?.trim() || 'task'
  const label = subjectName ? `${subjectName} ${customWord}` : customWord
  return days < 0 ? `${label}, ${formatDaysPhrase(days)}` : `${label}, due ${formatDueDayLabel(task.due, todayMs)}`
}

export function upcomingDeadlines(tasks: Task[], now = Date.now(), limit = 5): UpcomingDeadline[] {
  const today = startOfLocalDay(now)
  return tasks
    .filter((t) => !t.done && normalizeTaskKind(t.kind) !== 'study')
    .sort((a, b) => a.due - b.due || (KIND_ORDER[normalizeTaskKind(a.kind)] ?? 4) - (KIND_ORDER[normalizeTaskKind(b.kind)] ?? 4))
    .slice(0, limit)
    .map((task) => {
      const endLeft = Math.round((taskEndDay(task) - today) / DAY_MS)
      const daysLeft = endLeft < 0 ? endLeft : Math.max(0, Math.round((startOfLocalDay(task.due) - today) / DAY_MS))
      const badge = daysLeft < 0 ? 'LATE' : daysLeft === 0 ? 'TODAY' : `${daysLeft}d`
      return {
        task,
        daysLeft,
        phrase: formatDaysPhrase(daysLeft),
        badge,
        urgent: daysLeft <= 3,
      }
    })
}

export interface PlannerSuggestion {
  id: string
  kind: 'task' | 'revise' | 'quiz'
  subjectId: string
  title: string
  minutes: number
  reason: string
  taskId?: string
  topic?: string
}

export interface TodayPlanItem {
  id: string
  taskId?: string
  subjectId: string
  title: string
  context: string
  minutes: number
  action: 'learn' | 'subject'
  chapter?: string
  kind: TaskKind | 'quiz'
  done: boolean
  late?: boolean
}

/**
 * Unifies today's due/overdue tasks, today's Blob study sessions, and Blob's top prioritized
 * plan blocks into a single clean, ordered list for the Today block (no duplicates).
 */
export function buildTodayPlan(
  tasks: Task[],
  planBlocks: PlannerSuggestion[],
  now = Date.now(),
  keepTaskIds?: ReadonlySet<string>,
  subjects?: ReadonlyArray<{ id: string; name: string }>,
): TodayPlanItem[] {
  const todayMs = startOfLocalDay(now)
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const subjectNameById = new Map((subjects ?? []).map((sub) => [sub.id, sub.name]))
  const out: TodayPlanItem[] = []
  const coveredTasks = new Set<string>()
  const coveredParents = new Set<string>()

  // 1. Today's overdue open deadlines + deadlines spanning today + today's Blob study sessions
  const todayTasks = tasks
    .filter((t) => {
      const spans = taskSpansDay(t, todayMs)
      const overdue = !t.done && normalizeTaskKind(t.kind) !== 'study' && taskEndDay(t) < todayMs
      const keep = Boolean(keepTaskIds?.has(t.id))
      return (!t.done && (spans || overdue)) || (keep && (spans || taskEndDay(t) < todayMs))
    })
    .sort((a, b) => {
      const aLate = !a.done && taskEndDay(a) < todayMs
      const bLate = !b.done && taskEndDay(b) < todayMs
      if (aLate !== bLate) return aLate ? -1 : 1
      const ka = KIND_ORDER[normalizeTaskKind(a.kind)] ?? 4
      const kb = KIND_ORDER[normalizeTaskKind(b.kind)] ?? 4
      if (ka !== kb) return ka - kb
      return a.due - b.due
    })

  for (const t of todayTasks) {
    const kind = normalizeTaskKind(t.kind)
    const late = !t.done && taskEndDay(t) < todayMs
    const chapter = taskChapters(t)[0]
    const parent = t.fromTask ? taskById.get(t.fromTask) : undefined
    const subName = subjectNameById.get(t.subjectId) ?? ''

    let title = formatReadableTitle(t.title)
    let minutes = kind === 'study' ? 20 : kind === 'homework' || kind === 'custom' ? 30 : 25

    if (kind === 'study') {
      const clean = formatReadableTitle(t.title.replace(/^Study:\s*/i, '').trim())
      title = clean ? `Revise ${clean}` : formatReadableTitle(t.title)
      minutes = 20
    }

    const context = describeTaskContext(t, subName, todayMs, parent)

    coveredTasks.add(t.id)
    if (t.fromTask) coveredParents.add(t.fromTask)

    out.push({
      id: `today-${t.id}`,
      taskId: t.id,
      subjectId: t.subjectId,
      title,
      context,
      minutes,
      action: kind === 'study' || (isAssessmentKind(kind) && Boolean(chapter)) ? 'learn' : 'subject',
      chapter,
      kind,
      done: t.done,
      late,
    })
  }

  // 2. Top up with Blob's priority plan items (up to 3 items total) without duplicating tasks/parents
  const TARGET_ITEMS = 3
  for (const b of planBlocks) {
    if (out.length >= TARGET_ITEMS) break
    if (b.taskId && (coveredTasks.has(b.taskId) || coveredParents.has(b.taskId))) continue
    const linked = b.taskId ? taskById.get(b.taskId) : undefined
    if (linked?.done) continue
    if (b.taskId) coveredTasks.add(b.taskId)

    const chapter = linked ? taskChapters(linked)[0] : undefined
    const kind: TaskKind | 'quiz' = b.kind === 'quiz' ? 'quiz' : linked ? normalizeTaskKind(linked.kind) : 'homework'
    const subName = subjectNameById.get(b.subjectId) ?? ''
    const cleanReason = b.reason.replace(/\.$/, '').trim()
    const context = linked
      ? b.kind === 'revise'
        ? `Revision for ${withDefiniteArticle(linked.title)} (${formatDueDayLabel(linked.due, todayMs)})`
        : describeTaskContext(linked, subName, todayMs)
      : cleanReason
    out.push({
      id: `plan-${b.id}`,
      taskId: b.taskId,
      subjectId: b.subjectId,
      title: formatReadableTitle(b.title),
      context,
      minutes: b.minutes,
      action: b.kind === 'quiz' || (b.kind === 'revise' && chapter) ? 'learn' : 'subject',
      chapter,
      kind,
      done: false,
    })
  }

  return out
}

/**
 * Plain reason line naming the soonest test or exam within 7 days.
 * Returns an empty string when there is no test or exam soon, or nothing left to do today.
 */
export function blobPlannerSummary(
  openCount: number,
  _doneTodayCount: number,
  upcoming: UpcomingDeadline[],
  now = Date.now(),
): string {
  if (openCount <= 0) return ''
  const soonAssessment = upcoming.find(
    (u) => isAssessmentKind(normalizeTaskKind(u.task.kind)) && u.daysLeft >= 0 && u.daysLeft <= 7,
  )
  if (!soonAssessment) return ''

  const named = withDefiniteArticle(soonAssessment.task.title)
  const todayMs = startOfLocalDay(now)
  const dueMs = addLocalDays(todayMs, soonAssessment.daysLeft, 9)
  const when =
    soonAssessment.daysLeft === 0
      ? 'today'
      : soonAssessment.daysLeft === 1
        ? 'tomorrow'
        : soonAssessment.daysLeft <= 6
          ? `on ${new Date(dueMs).toLocaleDateString(undefined, { weekday: 'long' })}`
          : `on ${new Date(dueMs).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`

  const lead = openCount === 1 ? 'This gets you ready for' : 'These get you ready for'
  return `${lead} ${named} ${when}.`
}

export interface UpdateTaskPatch {
  subjectId: string
  title: string
  kind: TaskKind
  customKind?: string
  due: number
  endDue?: number
  chapters?: string[]
  sourceIds?: string[]
  blob: boolean
}

/** Pure helper: updates a task in place and resyncs Blob's study sessions. */
export function updateTaskInList(
  tasks: Task[],
  taskId: string,
  patch: UpdateTaskPatch,
  now = Date.now(),
): Task[] {
  const existing = tasks.find((t) => t.id === taskId)
  if (!existing) return tasks
  const chapters = (patch.chapters ?? []).filter((c) => c.trim().length > 0)
  const sourceIds = (patch.sourceIds ?? []).filter((id) => id.trim().length > 0)
  const blob = patch.kind === 'study' ? false : patch.blob
  const updated: Task = {
    ...existing,
    subjectId: patch.subjectId,
    title: patch.title.trim() || existing.title,
    kind: patch.kind,
    customKind: patch.kind === 'custom' && patch.customKind?.trim() ? patch.customKind.trim() : undefined,
    due: patch.due,
    endDue: patch.endDue && patch.endDue > patch.due ? patch.endDue : undefined,
    chapter: chapters[0],
    chapters: chapters.length ? chapters : undefined,
    sourceIds: sourceIds.length ? sourceIds : undefined,
    blob,
  }
  const replaced = tasks.map((t) => (t.id === taskId ? updated : t))
  return syncBlobSessions(replaced, updated, now)
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export interface FocusDay {
  key: string
  dayMs: number
  label: string
  fullLabel: string
  minutes: number
  sessions: number
  isToday: boolean
  isFuture: boolean
}

/**
 * Bucket focus log entries into the 7 days (Monday to Sunday) of the week containing `now`.
 */
export function weeklyFocusDays(focusLog: AppState['focusLog'] | undefined, now = Date.now()): FocusDay[] {
  const cells = weekCellsForDay(now)
  const todayMs = startOfLocalDay(now)
  const todayKey = dayKey(todayMs)
  const totals = new Map<string, { minutes: number; sessions: number }>()

  for (const cell of cells) {
    totals.set(cell.key, { minutes: 0, sessions: 0 })
  }

  for (const entry of focusLog ?? []) {
    if (typeof entry.at !== 'number' || !Number.isFinite(entry.at)) continue
    if (typeof entry.minutes !== 'number' || !Number.isFinite(entry.minutes) || entry.minutes <= 0) continue
    const bucket = totals.get(dayKey(entry.at))
    if (!bucket) continue
    bucket.minutes += Math.round(entry.minutes)
    bucket.sessions += 1
  }

  return cells.map((cell, idx) => {
    const bucket = totals.get(cell.key) ?? { minutes: 0, sessions: 0 }
    return {
      key: cell.key,
      dayMs: cell.dayMs,
      label: WEEKDAY_LABELS[idx],
      fullLabel: cell.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }),
      minutes: bucket.minutes,
      sessions: bucket.sessions,
      isToday: cell.key === todayKey,
      isFuture: cell.dayMs > todayMs,
    }
  })
}

export interface ParentWeekSummary {
  days: FocusDay[]
  focusMinutes: number
  focusSessions: number
  daysStudied: number
  workOnTime: number
  workLateOrOverdue: number
}

/**
 * Pure summary metrics for the Parent view: focus minutes & active days since Monday,
 * plus work completed on time vs late or overdue.
 */
export function parentWeekSummary(s: AppState, now = Date.now()): ParentWeekSummary {
  const days = weeklyFocusDays(s.focusLog, now)
  const weekKeys = new Set(days.map((d) => d.key))
  const todayMs = startOfLocalDay(now)

  let focusMinutes = 0
  let focusSessions = 0
  const activeDays = new Set<string>()

  for (const day of days) {
    focusMinutes += day.minutes
    focusSessions += day.sessions
    if (day.minutes > 0) activeDays.add(day.key)
  }

  for (const t of s.tasks ?? []) {
    if (t.done && typeof t.doneAt === 'number' && Number.isFinite(t.doneAt)) {
      const k = dayKey(t.doneAt)
      if (weekKeys.has(k)) activeDays.add(k)
    }
  }
  for (const a of s.attempts ?? []) {
    if (typeof a.at === 'number' && Number.isFinite(a.at)) {
      const k = dayKey(a.at)
      if (weekKeys.has(k)) activeDays.add(k)
    }
  }
  for (const j of Object.values(s.journeys ?? {})) {
    if (typeof j.completedAt === 'number' && Number.isFinite(j.completedAt)) {
      const k = dayKey(j.completedAt)
      if (weekKeys.has(k)) activeDays.add(k)
    }
  }

  let workOnTime = 0
  let workLateOrOverdue = 0
  for (const t of s.tasks ?? []) {
    if (normalizeTaskKind(t.kind) === 'study') continue
    const startDue = startOfLocalDay(t.due)
    const endDue = t.endDue ? Math.max(startDue, startOfLocalDay(t.endDue)) : startDue
    if (t.done) {
      const doneDay = typeof t.doneAt === 'number' && Number.isFinite(t.doneAt) ? startOfLocalDay(t.doneAt) : endDue
      if (!weekKeys.has(dayKey(doneDay))) continue // finished in an earlier week: not this week's work
      if (doneDay <= endDue) workOnTime += 1
      else workLateOrOverdue += 1
    } else if (endDue < todayMs) {
      workLateOrOverdue += 1
    }
  }

  return {
    days,
    focusMinutes,
    focusSessions,
    daysStudied: activeDays.size,
    workOnTime,
    workLateOrOverdue,
  }
}

/**
 * Deterministic 1-2 sentence parent note built from marks (`gradeAdvice`),
 * upcoming deadlines, planned revision sessions, and this week's focus log.
 */
export function parentNote(s: AppState, advice: string | null, now = Date.now()): string {
  const sentences: string[] = []
  const summary = parentWeekSummary(s, now)
  const upcoming = upcomingDeadlines(s.tasks ?? [], now, 5)
  const todayMs = startOfLocalDay(now)

  if (advice) {
    const firstSentence = advice.split(/(?<=\.)\s+/)[0]?.trim() || advice.trim()
    sentences.push(firstSentence.replace(/\byour lowest\b/i, 'the lowest subject'))
  } else if (summary.focusMinutes > 0) {
    const student = s.settings.studentName.trim() || 'The student'
    const dayWord = summary.daysStudied === 1 ? 'day' : 'days'
    sentences.push(`${student} has logged ${summary.focusMinutes} focus minutes across ${summary.daysStudied} ${dayWord} this week.`)
  }

  const overdue = upcomingDeadlines(s.tasks ?? [], now, Infinity).filter((u) => u.daysLeft < 0) // all of them, not just the next 5
  if (overdue.length > 0) {
    const count = overdue.length
    const noun = count === 1 ? 'item is' : 'items are'
    sentences.push(`${count} ${noun} overdue, starting with ${overdue[0].task.title}.`)
  } else if (upcoming.length > 0) {
    const nextAssessment = upcoming.find((u) => isAssessmentKind(normalizeTaskKind(u.task.kind))) ?? upcoming[0]
    const dueMs = addLocalDays(todayMs, nextAssessment.daysLeft, 9)
    const when =
      nextAssessment.daysLeft === 0
        ? 'today'
        : nextAssessment.daysLeft === 1
          ? 'tomorrow'
          : nextAssessment.daysLeft <= 6
            ? `on ${new Date(dueMs).toLocaleDateString(undefined, { weekday: 'long' })}`
            : `on ${new Date(dueMs).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`
    const plannedSessions = (s.tasks ?? []).filter((t) => t.fromTask === nextAssessment.task.id && !t.done).length
    if (plannedSessions > 0) {
      const sessionWord = plannedSessions === 1 ? 'revision session is' : 'revision sessions are'
      sentences.push(`${nextAssessment.task.title} is ${when}, and ${plannedSessions} ${sessionWord} planned.`)
    } else {
      sentences.push(`${nextAssessment.task.title} is due ${when}.`)
    }
  } else if (sentences.length > 0 && summary.focusMinutes > 0) {
    sentences.push(`${summary.focusMinutes} focus minutes have been logged so far this week.`)
  }

  if (!sentences.length) {
    return 'No marks, deadlines, or focus sessions have been recorded yet.'
  }
  return sentences.slice(0, 2).join(' ')
}
