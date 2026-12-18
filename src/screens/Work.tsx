import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { completeRow, fold, still } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'
import { tickTask } from '../anim/taskInk'
import { TodaySummary } from '../anim/TodaySummary'
import { ArrowRight, Check, Close } from '../components/icons'
import { addCalendarTask, addTask, parseTask, removeTask, setTaskBlob, toggleTask } from '../lib/actions'
import {
  addLocalDays,
  blobPlannerSummary,
  buildTodayPlan,
  dayKey,
  dayKeyToMs,
  formatDateBlock,
  formatDayRange,
  formatDaysPhrase,
  formatDefaultTitle,
  formatDueDayLabel,
  formatReadableTitle,
  formatTodaySummary,
  isAssessmentKind,
  isMultiDayTask,
  kindLabel,
  monthWeeks,
  normalizeTaskKind,
  partitionDayTasks,
  planBlobSessions,
  startOfLocalDay,
  taskChapters,
  upcomingDeadlines,
  updateTaskInList,
  weekCellsForDay,
  weekSpanSegments,
} from '../lib/calendar'
import { makePlan } from '../lib/planner'
import { setState, useAlar } from '../lib/store'
import { chaptersOf } from '../lib/subjects'
import { accent } from '../lib/theme'
import type { Task, TaskKind } from '../lib/types'
import '../styles/game.css'
import '../styles/work.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const MONTH_VIEW_STORAGE_KEY = 'alar.work.monthViewOpen'

const TASK_TYPES: { kind: TaskKind; label: string }[] = [
  { kind: 'exam', label: 'Exam' },
  { kind: 'test', label: 'Test' },
  { kind: 'halfyearly', label: 'Half-yearly' },
  { kind: 'homework', label: 'Homework' },
  { kind: 'study', label: 'Study' },
  { kind: 'custom', label: 'Custom' },
]

interface FlyingXp {
  id: number
  xp: number
  x: number
  y: number
  dx: number
  dy: number
}

interface AddSheetDraft {
  editingTaskId: string | null
  startKey: string
  endKey: string
  showEndDate: boolean
  subjectId: string
  kind: TaskKind
  customKind: string
  chapters: string[]
  sourceIds: string[]
  title: string
  titleEdited: boolean
  blob: boolean
  blobEdited: boolean
}

// A compact copy of the calendar marks for when the grid is folded,
// behind the sheet, or showing another week. Include month changes.
function SessionDates({ days, color, saved }: { days: Task[]; color: string; saved: boolean }) {
  if (!days.length) return null
  return (
    <span className="work-session-dates" style={{ color }}>
      Study
      {days.map((session, i) => {
        const date = new Date(session.due)
        const month = !i || date.getMonth() !== new Date(days[i - 1].due).getMonth()
        return (
          <time key={session.due} dateTime={dayKey(session.due)} title={date.toDateString()}>
            <i className={saved ? 'work-pop' : 'work-ghost'} style={{ animationDelay: i * 55 + 'ms' }} />
            {month && date.toLocaleDateString(undefined, { month: 'short' }) + ' '}{date.getDate()}
          </time>
        )
      })}
    </span>
  )
}

function DoneButton({
  done,
  label,
  onToggle,
}: {
  done: boolean
  label: string
  onToggle: (el: HTMLButtonElement) => void
}) {
  return (
    <button
      type="button"
      className={`done-ring ${done ? 'on' : ''}`}
      aria-pressed={done}
      aria-label={done ? `Mark ${label} not done` : `Mark ${label} done`}
      onClick={(e) => {
        e.stopPropagation()
        const button = e.currentTarget
        tickTask(button, () => onToggle(button))
      }}
    >
      <span className="done-ring-fill" aria-hidden>
        <Check size={12} />
      </span>
    </button>
  )
}

/**
 * Native modal <dialog> sheet/drawer with declarative light-dismiss (`closedby="any"`)
 * and pointer-boundary fallback for browsers without HTMLDialogElement.closedBy.
 */
function SheetDialog({
  open,
  variant,
  labelledBy,
  onClose,
  children,
}: {
  open: boolean
  variant: 'sheet' | 'drawer'
  labelledBy: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const handleClose = () => {
      dialog.returnValue = ''
      onCloseRef.current()
    }
    dialog.addEventListener('close', handleClose)

    // Light-dismiss fallback when `closedby="any"` is unsupported (e.g. Safari)
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype
    if (!supportsClosedBy) {
      let pressedOutside = false
      const isOutside = (e: globalThis.PointerEvent) => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      const onDown = (e: globalThis.PointerEvent) => {
        pressedOutside = isOutside(e)
      }
      const onUp = (e: globalThis.PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) dialog.close()
        pressedOutside = false
      }
      dialog.addEventListener('pointerdown', onDown)
      dialog.addEventListener('pointerup', onUp)
      return () => {
        dialog.removeEventListener('close', handleClose)
        dialog.removeEventListener('pointerdown', onDown)
        dialog.removeEventListener('pointerup', onUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
    }
  }, [open]) // the dialog only exists while open, so attach once it is there

  if (!open) return null

  return (
    <dialog
      ref={ref}
      className={`work-dialog work-dialog-${variant}`}
      aria-labelledby={labelledBy}
      {...({ closedby: 'any' } as Record<string, unknown>)}
    >
      {children}
    </dialog>
  )
}

function PlusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function ChevronDown({ rotated }: { rotated: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`work-chevron ${rotated ? 'is-open' : ''}`}
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function readMonthViewOpen(): boolean {
  try {
    return window.localStorage.getItem(MONTH_VIEW_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

/** My work: Today's plan first, Coming up deadlines second, folded Month view third. */
export function Work({
  onOpenSubject,
  onStartLearn,
}: {
  onOpenSubject: (id: string) => void
  onStartLearn: (subjectId: string, chapter?: string) => void
}) {
  const s = useAlar((x) => x)
  const nowDate = useMemo(() => new Date(), [])
  const nowMs = nowDate.getTime()
  const todayMs = startOfLocalDay(nowMs)
  const todayKey = dayKey(todayMs)

  const [moreToday, setMoreToday] = useState(false)
  const [monthOpen, setMonthOpen] = useState<boolean>(readMonthViewOpen)
  const [monthClosing, setMonthClosing] = useState(false)
  const [viewYear, setViewYear] = useState(() => nowDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => nowDate.getMonth())
  const [monthDir, setMonthDir] = useState<-1 | 0 | 1>(0)
  const [weekView, setWeekView] = useState(() => matchMedia('(max-width: 720px)').matches)

  // Phone week-strip selected day
  const [mobileDayKey, setMobileDayKey] = useState<string>(todayKey)

  const [quickText, setQuickText] = useState('')
  const [savedId, setSavedId] = useState<string | null>(null)
  useEffect(() => {
    if (!savedId) return
    if (!still()) cue('done')
    const timer = window.setTimeout(() => setSavedId(null), 2200)
    return () => clearTimeout(timer)
  }, [savedId])

  // Drag across days to add a multi-day range (single click opens Day Panel)
  const [rangeAnchor, setRangeAnchor] = useState<number | null>(null)
  const [rangeHover, setRangeHover] = useState<number | null>(null)
  const rangeDraggedRef = useRef(false)

  const [dayPanelKey, setDayPanelKey] = useState<string | null>(null)
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null)
  const [draft, setDraft] = useState<AddSheetDraft | null>(null)

  const [showDoneToday, setShowDoneToday] = useState(false)
  const [doneSuggestions, setDoneSuggestions] = useState<Record<string, boolean>>({})
  const [flyingXp, setFlyingXp] = useState<FlyingXp[]>([])
  const flySeq = useRef(0)

  const addSheetTitleId = useId()
  const dayPanelTitleId = useId()
  const monthSectionTitleId = useId()
  const monthBodyId = useId()

  const toggleMonthOpen = () => {
    setMonthClosing(monthOpen)
    setMonthOpen((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(MONTH_VIEW_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage restrictions
      }
      return next
    })
  }

  useEffect(() => {
    const clear = () => { if (document.hidden) setFlyingXp([]) }
    document.addEventListener('visibilitychange', clear)
    return () => document.removeEventListener('visibilitychange', clear)
  }, [])

  const subById = useMemo(() => new Map(s.subjects.map((x) => [x.id, x])), [s.subjects])
  const taskById = useMemo(() => new Map(s.tasks.map((x) => [x.id, x])), [s.tasks])

  const weeks = useMemo(() => monthWeeks(viewYear, viewMonth), [viewYear, viewMonth])
  const monthLabel = useMemo(
    () => new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    [viewYear, viewMonth],
  )
  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
  const todayReadable = useMemo(
    () => nowDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
    [nowDate],
  )

  const planBlocks = useMemo(() => makePlan(s, nowMs), [s, nowMs])
  const todayPlan = useMemo(
    () => buildTodayPlan(s.tasks, planBlocks, nowMs, undefined, s.subjects),
    [s.tasks, planBlocks, nowMs, s.subjects],
  )
  const upcoming = useMemo(() => upcomingDeadlines(s.tasks, nowMs, 4), [s.tasks, nowMs])

  const todayDoneTasks = useMemo(
    () => s.tasks.filter((t) => t.done && dayKey(t.doneAt ?? t.due) === todayKey),
    [s.tasks, todayKey],
  )
  const openTodayCount = useMemo(
    () => todayPlan.filter((item) => !item.done && !doneSuggestions[item.id]).length,
    [todayPlan, doneSuggestions],
  )
  const todayMinutes = useMemo(
    () => todayPlan.filter((item) => !item.done && !doneSuggestions[item.id]).reduce((sum, x) => sum + x.minutes, 0),
    [todayPlan, doneSuggestions],
  )
  const todaySummary = useMemo(
    () => formatTodaySummary(openTodayCount, todayMinutes, todayDoneTasks.length),
    [openTodayCount, todayMinutes, todayDoneTasks.length],
  )
  const assessmentReason = useMemo(
    () => blobPlannerSummary(openTodayCount, todayDoneTasks.length, upcoming, nowMs),
    [openTodayCount, todayDoneTasks.length, upcoming, nowMs],
  )

  const quickPreview = useMemo(() => quickText.trim() ? parseTask(quickText, s) : null, [quickText, s])
  const saved = savedId ? taskById.get(savedId) : null

  // Mobile week strip data
  const mobileDayMs = useMemo(() => dayKeyToMs(mobileDayKey, 0), [mobileDayKey])
  const mobileWeekCells = useMemo(() => weekCellsForDay(mobileDayMs), [mobileDayMs])
  const mobileDayPartition = useMemo(() => partitionDayTasks(s.tasks, mobileDayMs), [s.tasks, mobileDayMs])
  const mobileWeekLabel = useMemo(() => {
    const first = mobileWeekCells[0]?.date
    const last = mobileWeekCells[6]?.date
    if (!first || !last) return monthLabel
    if (first.getMonth() === last.getMonth()) {
      return first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    }
    return `${first.toLocaleDateString(undefined, { month: 'short' })} – ${last.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`
  }, [mobileWeekCells, monthLabel])

  const mobileRestOfWeek = useMemo(() => {
    const seen = new Set<string>()
    const rows: { cellKey: string; dayMs: number; task: Task }[] = []
    for (const cell of mobileWeekCells) {
      if (cell.key === mobileDayKey) continue
      const part = partitionDayTasks(s.tasks, cell.dayMs)
      for (const task of part.deadlines) {
        if (seen.has(task.id)) continue
        seen.add(task.id)
        rows.push({ cellKey: cell.key, dayMs: cell.dayMs, task })
      }
    }
    return rows
  }, [mobileWeekCells, mobileDayKey, s.tasks])

  const openAddSheet = (startMs: number, endMs?: number, subjectId?: string) => {
    const sid = subjectId || s.subjects[0]?.id || ''
    const subName = subById.get(sid)?.name ?? ''
    const isRange = Boolean(endMs && startOfLocalDay(endMs) > startOfLocalDay(startMs))
    const spanDays = isRange ? Math.round((startOfLocalDay(endMs!) - startOfLocalDay(startMs)) / 86_400_000) + 1 : 1
    const defaultKind: TaskKind = spanDays >= 3 ? 'halfyearly' : isRange ? 'exam' : 'homework'
    const blobDefault = isAssessmentKind(defaultKind)

    setDayPanelKey(null)
    setFocusedTaskId(null)
    setDraft({
      editingTaskId: null,
      startKey: dayKey(startMs),
      endKey: dayKey(isRange ? endMs! : startMs),
      showEndDate: isRange,
      subjectId: sid,
      kind: defaultKind,
      customKind: '',
      chapters: [],
      sourceIds: [],
      title: subName ? formatDefaultTitle(subName, defaultKind, []) : '',
      titleEdited: false,
      blob: blobDefault,
      blobEdited: false,
    })
  }

  const openEditSheet = (task: Task) => {
    const kind = normalizeTaskKind(task.kind)
    const isRange = isMultiDayTask(task)
    setDayPanelKey(null)
    setFocusedTaskId(null)
    setDraft({
      editingTaskId: task.id,
      startKey: dayKey(task.due),
      endKey: dayKey(isRange ? task.endDue! : task.due),
      showEndDate: isRange,
      subjectId: task.subjectId,
      kind,
      customKind: task.customKind ?? '',
      chapters: taskChapters(task),
      sourceIds: task.sourceIds ? [...task.sourceIds] : [],
      title: task.title,
      titleEdited: true,
      blob: Boolean(task.blob),
      blobEdited: true,
    })
  }

  const openDayPanel = (key: string, highlightTaskId?: string) => {
    setDraft(null)
    setDayPanelKey(key)
    setFocusedTaskId(highlightTaskId ?? null)
  }

  // Finalize pointer range selection (2+ days -> Add Sheet with range; single day -> Day Panel)
  useEffect(() => {
    if (rangeAnchor === null) return
    const finish = () => {
      const a = rangeAnchor
      const b = rangeHover ?? rangeAnchor
      const dragged = rangeDraggedRef.current && a !== b
      setRangeAnchor(null)
      setRangeHover(null)
      rangeDraggedRef.current = false

      if (dragged) {
        const start = Math.min(a, b)
        const end = Math.max(a, b)
        openAddSheet(start, end)
      } else {
        openDayPanel(dayKey(a))
      }
    }
    window.addEventListener('pointerup', finish)
    const cancel = () => { setRangeAnchor(null); setRangeHover(null) }
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', cancel)
    }
  })

  const shiftMonth = (delta: -1 | 1) => {
    setMonthDir(delta)
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const goToday = () => {
    const targetVal = nowDate.getFullYear() * 12 + nowDate.getMonth()
    const curVal = viewYear * 12 + viewMonth
    if (targetVal !== curVal) setMonthDir(targetVal > curVal ? 1 : -1)
    setViewYear(nowDate.getFullYear())
    setViewMonth(nowDate.getMonth())
    setMobileDayKey(todayKey)
  }

  const shiftMobileWeek = (delta: -1 | 1) => {
    setMonthDir(delta)
    setMobileDayKey(dayKey(addLocalDays(mobileDayMs, delta * 7, 0)))
  }

  const switchView = (week: boolean) => {
    if (week === weekView) return
    if (week) {
      if (!mobileDayKey.startsWith(monthKey)) setMobileDayKey(todayKey.startsWith(monthKey) ? todayKey : monthKey + '-01')
    } else {
      const day = new Date(mobileDayMs)
      setViewYear(day.getFullYear())
      setViewMonth(day.getMonth())
    }
    setMonthDir(0)
    setWeekView(week)
    if (!still()) cue('tap')
  }

  const handleToggleDone = (taskId: string, buttonEl: HTMLButtonElement) => {
    const res = toggleTask(taskId)
    if (!res) return
    if (res.done && res.xpDelta > 0 && !still() && !buttonEl.closest('dialog')) {
      const from = buttonEl.getBoundingClientRect()
      const target = document.getElementById('rail-profile-btn')?.getBoundingClientRect()
      const x = from.left + from.width / 2
      const y = from.top + from.height / 2
      const dx = target ? target.left + target.width / 2 - x : -120
      const dy = target ? target.top + target.height / 2 - y : 120
      const id = ++flySeq.current
      setFlyingXp((prev) => [...prev, { id, xp: res.xpDelta, x, y, dx, dy }])
    }
  }

  const handleDayPointerDown = (e: PointerEvent<HTMLDivElement>, cellDayMs: number) => {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('button, a, input')) return
    rangeDraggedRef.current = false
    setRangeAnchor(cellDayMs)
    setRangeHover(cellDayMs)
  }

  const handleEventClick = (e: MouseEvent, task: Task, cellKey?: string) => {
    e.stopPropagation()
    openDayPanel(cellKey ?? dayKey(task.due), task.id)
  }

  const updateDraft = (patch: Partial<AddSheetDraft>) => {
    setDraft((prev) => {
      if (!prev) return prev
      const next: AddSheetDraft = { ...prev, ...patch }
      if (patch.subjectId !== undefined && patch.subjectId !== prev.subjectId) {
        next.chapters = []
        next.sourceIds = []
      }
      if (patch.kind !== undefined && !next.blobEdited) {
        next.blob = isAssessmentKind(patch.kind)
      }
      if (!next.titleEdited) {
        const subName = subById.get(next.subjectId)?.name ?? ''
        next.title = subName ? formatDefaultTitle(subName, next.kind, next.chapters, next.customKind) : ''
      }
      return next
    })
  }

  const toggleDraftChapter = (ch: string) => {
    if (!draft) return
    const nextChapters = draft.chapters.includes(ch)
      ? draft.chapters.filter((c) => c !== ch)
      : [...draft.chapters, ch]
    updateDraft({ chapters: nextChapters })
  }

  const submitDraft = () => {
    if (!draft || !draft.subjectId) return
    const startMs = dayKeyToMs(draft.startKey, 9)
    if (!Number.isFinite(startMs)) return // the date box is empty
    const endMs = draft.showEndDate && draft.endKey > draft.startKey ? dayKeyToMs(draft.endKey, 9) : undefined
    const resolvedTitle =
      draft.title.trim() ||
      formatDefaultTitle(subById.get(draft.subjectId)?.name ?? 'Work', draft.kind, draft.chapters, draft.customKind)

    if (draft.editingTaskId) {
      const editId = draft.editingTaskId
      setSavedId(editId)
      setState((st) => ({
        ...st,
        tasks: updateTaskInList(st.tasks, editId, {
          subjectId: draft.subjectId,
          title: resolvedTitle,
          kind: draft.kind,
          customKind: draft.kind === 'custom' ? draft.customKind.trim() : undefined,
          due: startMs,
          endDue: endMs,
          chapters: draft.chapters,
          sourceIds: draft.sourceIds,
          blob: draft.kind === 'study' ? false : draft.blob,
        }),
      }))
    } else {
      const added = addCalendarTask({
        subjectId: draft.subjectId,
        title: resolvedTitle,
        kind: draft.kind,
        customKind: draft.kind === 'custom' ? draft.customKind.trim() : undefined,
        due: startMs,
        endDue: endMs,
        chapters: draft.chapters,
        sourceIds: draft.sourceIds,
        blob: draft.kind === 'study' ? false : draft.blob,
      })
      if (added) setSavedId(added.id)
    }

    setDraft(null)
  }

  const preview = draft ?? quickPreview
  const previewColor = accent(subById.get(preview?.subjectId ?? saved?.subjectId ?? '')?.color ?? 'blue')
  const sessions = useMemo(() => {
    if (!preview?.subjectId) return []
    const due = 'startKey' in preview ? dayKeyToMs(preview.startKey, 9) : preview.due
    const blob = 'blob' in preview ? preview.blob : isAssessmentKind(preview.kind)
    if (!blob || !Number.isFinite(due)) return []
    return planBlobSessions({ ...preview, id: 'preview', due, done: false, blob })
  }, [preview])
  const draftBlobPreviewCount = sessions.length
  const ghost = (key: string) => {
    const i = sessions.findIndex(t => dayKey(t.due) === key)
    return i < 0 ? null : (
      <i aria-hidden className="work-ghost" style={{ color: previewColor, animationDelay: i * 55 + 'ms' }} />
    )
  }
  const savedSessions = saved ? s.tasks.filter(t => t.fromTask === saved.id) : []
  const pop = (t: Task) => t.id === savedId || t.fromTask === savedId ? ' work-pop' : ''

  const draftChapters = useMemo(
    () => (draft?.subjectId ? chaptersOf(draft.subjectId, s) : []),
    [draft?.subjectId, s],
  )

  const rangeMin = rangeAnchor !== null && rangeHover !== null ? Math.min(rangeAnchor, rangeHover) : null
  const rangeMax = rangeAnchor !== null && rangeHover !== null ? Math.max(rangeAnchor, rangeHover) : null

  const dayPanelMs = dayPanelKey ? dayKeyToMs(dayPanelKey, 0) : null
  const dayPanelDate = dayPanelMs !== null ? new Date(dayPanelMs) : null
  const dayPanelPartition = useMemo(
    () => (dayPanelMs !== null ? partitionDayTasks(s.tasks, dayPanelMs) : null),
    [s.tasks, dayPanelMs],
  )
  const dayPanelRel = dayPanelMs !== null ? formatDaysPhrase(Math.round((dayPanelMs - todayMs) / 86_400_000)) : ''

  return (
    <div className="work-page">
      {/* Header */}
      <header className="work-top">
        <div className="work-title-group">
          <h1>My work</h1>
          <span className="work-date-readout">{todayReadable}</span>
        </div>

        <div className="work-top-actions">
          <div className="work-quick-wrap">
            <form
              className="work-quick"
              onSubmit={(e) => {
                e.preventDefault()
                const added = quickText.trim() && addTask(quickText)
                if (added) {
                  setSavedId(added.id)
                  setQuickText('')
                }
              }}
            >
              <input
                value={quickText}
                onChange={(e) => { setSavedId(null); setQuickText(e.target.value) }}
                placeholder="Add work, e.g. Physics worksheet due Friday"
                aria-label="Add work"
              />
              <button
                type="submit"
                className="work-quick-submit"
                disabled={!quickText.trim() || !s.subjects.length}
              >
                Add
              </button>
            </form>
            <div className="work-quick-preview" role="status">
              {quickPreview && !draft ? (
                <>
                  <div className="work-quick-line">
                    <b>{formatReadableTitle(quickPreview.title)}, {subById.get(quickPreview.subjectId)?.name ?? 'no subject'}
                    {quickPreview.chapter && <>, {quickPreview.chapter}</>}</b>
                    <span>due {new Date(quickPreview.due).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  </div>
                  <SessionDates days={sessions} color={previewColor} saved={false} />
                </>
              ) : saved && !draft && (
                <>
                  <div className="work-quick-line"><b>Saved {formatReadableTitle(saved.title)}</b></div>
                  <SessionDates days={savedSessions} color={previewColor} saved />
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            className="work-more-options"
            disabled={!s.subjects.length}
            onClick={() => openAddSheet(todayMs)}
          >
            More options
          </button>
        </div>
      </header>

      {/* Lead section: Today (primary) + Coming up (secondary) */}
      <section className="work-lead" aria-label="Today and coming up">
        {/* Today block */}
        <div className="work-today">
          <div className="work-today-head">
            <h2>Today</h2>
            <TodaySummary text={todaySummary} />
            {assessmentReason && <p className="work-today-reason">{assessmentReason}</p>}
          </div>

          {todayPlan.length > 0 ? (
            <>
              <ol className="work-plan-list">
                {(moreToday ? todayPlan : todayPlan.slice(0, 3)).map((item, idx) => {
                  const sub = subById.get(item.subjectId)
                  const color = accent(sub?.color ?? 'blue')
                  const isDone = item.done || Boolean(doneSuggestions[item.id])
                  const isFirstOpen = !isDone && todayPlan.findIndex((x) => !x.done && !doneSuggestions[x.id]) === idx

                  return (
                    <li
                      key={item.id}
                      className={`work-plan-row ${isFirstOpen ? 'is-next' : ''} ${isDone ? 'is-done' : ''}`}
                    >
                      <DoneButton
                        done={isDone}
                        label={item.title}
                        onToggle={(el) => {
                          completeRow(el, () => {
                            if (item.taskId) handleToggleDone(item.taskId, el)
                            else setDoneSuggestions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          })
                        }}
                      />

                      <button
                        type="button"
                        className="work-plan-body"
                        onClick={() => {
                          if (item.taskId) {
                            const linked = taskById.get(item.taskId)
                            if (linked) {
                              openDayPanel(dayKey(linked.due), linked.id)
                              return
                            }
                          }
                          if (item.action === 'learn') onStartLearn(item.subjectId, item.chapter)
                          else onOpenSubject(item.subjectId)
                        }}
                      >
                        <span className="work-plan-title"><span className="task-ink">{item.title}</span></span>
                        <span className={`work-plan-meta ${item.late ? 'is-late' : ''}`}>
                          <i className="work-sub-dot" style={{ background: color }} aria-hidden />
                          <span>{item.context}</span>
                        </span>
                      </button>

                      <span className="work-plan-min">{item.minutes} min</span>
                    </li>
                  )
                })}
              </ol>
              {todayPlan.length > 3 && (
                <button
                  type="button"
                  className="work-more-btn"
                  onClick={() => setMoreToday((v) => !v)}
                  aria-expanded={moreToday}
                >
                  {moreToday
                    ? 'Show fewer items'
                    : `Show ${todayPlan.length - 3} more ${todayPlan.length - 3 === 1 ? 'item' : 'items'}`}
                </button>
              )}
            </>
          ) : (
            <div className="work-today-empty">
              <p>Nothing left on today's plan.</p>
              <button
                type="button"
                className="work-link-btn"
                disabled={!s.subjects.length}
                onClick={() => openAddSheet(todayMs)}
              >
                Add work for today
              </button>
            </div>
          )}

          {todayDoneTasks.length > 0 && (
            <div className="work-done-tray">
              <button
                type="button"
                className="work-link-btn"
                aria-expanded={showDoneToday}
                onClick={() => setShowDoneToday((v) => !v)}
              >
                {showDoneToday ? 'Hide completed' : `${todayDoneTasks.length} completed today`}
              </button>
              {showDoneToday && (
                <ul className="work-done-list">
                  {todayDoneTasks.map((t) => {
                    const sub = subById.get(t.subjectId)
                    return (
                      <li key={t.id}>
                        <DoneButton done={t.done} label={formatReadableTitle(t.title)} onToggle={(el) => handleToggleDone(t.id, el)} />
                        <span className="work-done-title"><span className="task-ink">{formatReadableTitle(t.title)}</span></span>
                        <span className="work-done-sub">{sub?.name}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Coming up deadlines */}
        <aside className="work-upcoming" aria-label="Coming up deadlines">
          <div className="work-upcoming-head">
            <h2>Coming up</h2>
          </div>

          {upcoming.length > 0 ? (
            <ul className="work-up-list">
              {upcoming.map((item) => {
                const sub = subById.get(item.task.subjectId)
                const color = accent(sub?.color ?? 'blue')
                const kind = normalizeTaskKind(item.task.kind)
                const late = item.daysLeft < 0
                const dateBlock = formatDateBlock(item.task.due)
                const readableTitle = formatReadableTitle(item.task.title)
                const metaText = sub?.name ? `${sub.name}, ${item.phrase}` : item.phrase

                return (
                  <li key={item.task.id} className={pop(item.task)}>
                    <button
                      type="button"
                      className={`work-up-row ${item.urgent ? 'urgent' : ''} ${late ? 'late' : ''}`}
                      onClick={() => openDayPanel(dayKey(item.task.due), item.task.id)}
                    >
                      <span
                        className={`work-date-block ${item.urgent ? 'urgent' : ''} ${late ? 'late' : ''}`}
                        aria-hidden
                      >
                        <span className="work-date-wd">{dateBlock.weekday}</span>
                        <strong className="work-date-num">{dateBlock.day}</strong>
                      </span>
                      <span className="work-up-copy">
                        <b>{readableTitle}</b>
                        <span className={`work-up-meta ${late ? 'is-late' : ''}`}>
                          <i className="work-sub-dot" style={{ background: color }} aria-hidden />
                          <span>{metaText}</span>
                        </span>
                      </span>
                      <span className={`work-kind-pill kind-${kind}`}>
                        {kindLabel(kind, item.task.customKind)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="work-empty-note">No upcoming deadlines yet.</p>
          )}
        </aside>
      </section>

      {/* Month view (tertiary, folded by default) */}
      <section className={`work-cal-section ${monthOpen ? 'is-open' : ''}`} aria-labelledby={monthSectionTitleId}>
        <div className="work-cal-disclosure">
          <h2 id={monthSectionTitleId} className="work-cal-section-title">Calendar</h2>
          <button
            type="button"
            className="work-cal-toggle"
            aria-expanded={monthOpen}
            aria-controls={monthBodyId}
            onClick={e => fold(e.currentTarget.closest('.work-cal-section')!, !monthOpen, toggleMonthOpen, () => setMonthClosing(false))}
          >
            <span>{monthOpen ? 'Hide' : 'Show'}</span>
            <ChevronDown rotated={monthOpen} />
          </button>
          {monthOpen && (
            <div className="work-views" role="group" aria-label="Calendar view">
              <button type="button" aria-pressed={weekView} onClick={() => switchView(true)}>Week</button>
              <button type="button" aria-pressed={!weekView} onClick={() => switchView(false)}>Month</button>
            </div>
          )}
        </div>

        {(monthOpen || monthClosing) && (
          <div id={monthBodyId} className="work-cal-body" data-view={weekView ? 'week' : 'month'} inert={!monthOpen}>
            {/* Desktop calendar toolbar */}
            <div className="work-cal-bar">
              <div className="work-cal-nav">
                <h3 className="work-month-heading">{monthLabel}</h3>
                <div className="work-nav-btns" role="group" aria-label="Change month">
                  <button type="button" className="work-icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                    <ChevronLeft />
                  </button>
                  <button type="button" className="work-icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
                    <ChevronRight />
                  </button>
                  <button type="button" className="work-today-jump" onClick={goToday}>
                    Today
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop / Tablet Month Calendar */}
            <div className="work-cal-desktop">
              <div className="work-weekdays" aria-hidden>
                {WEEKDAYS.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>

              <div
                key={monthKey}
                className={`work-weeks ${monthDir === 1 ? 'slide-next' : monthDir === -1 ? 'slide-prev' : ''}`}
              >
                {weeks.map((week) => {
                  const weekKey = week[0].key
                  const { segments, laneCount } = weekSpanSegments(week, s.tasks)

                  return (
                    <div key={weekKey} className="work-week">
                      {/* Spanning multi-day bars (one continuous bar per event per week) */}
                      {segments.length > 0 && (
                        <div className="work-week-spans" aria-label="Multi-day events">
                          {segments.map((seg) => {
                            const sub = subById.get(seg.task.subjectId)
                            const color = accent(sub?.color ?? 'blue')
                            const kind = normalizeTaskKind(seg.task.kind)
                            const readableTitle = formatReadableTitle(seg.task.title)
                            return (
                              <button
                                key={`${seg.task.id}-${weekKey}`}
                                type="button"
                                data-task-id={seg.task.id}
                                className={`work-span-bar kind-${kind} ${seg.span === 1 ? 'single-col' : ''} ${seg.task.done ? 'done' : ''} ${seg.continuesLeft ? 'cont-left' : ''} ${seg.continuesRight ? 'cont-right' : ''}${pop(seg.task)}`}
                                style={{
                                  gridColumn: `${seg.colStart} / span ${seg.span}`,
                                  gridRow: seg.lane + 1,
                                  ['--pill' as string]: color,
                                }}
                                onClick={(e) => handleEventClick(e, seg.task)}
                                title={`${readableTitle} (${formatDayRange(seg.task.due, seg.task.endDue)})`}
                              >
                                <i className="work-span-dot" style={{ background: color }} />
                                <span className="work-span-title">{readableTitle}</span>
                                {seg.span >= 2 && (
                                  <span className="work-span-kind">
                                    {kindLabel(kind, seg.task.customKind)}
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {/* 7 day cells */}
                      <div className="work-week-cells">
                        {week.map((cell) => {
                          const part = partitionDayTasks(s.tasks, cell.dayMs)
                          const isToday = cell.key === todayKey
                          const inRange =
                            rangeMin !== null &&
                            rangeMax !== null &&
                            rangeMin !== rangeMax &&
                            cell.dayMs >= rangeMin &&
                            cell.dayMs <= rangeMax
                          const maxSingle = laneCount > 0 ? 1 : 2
                          const visibleDeadlines = part.singleDayDeadlines.slice(0, maxSingle)
                          const extraCount = part.singleDayDeadlines.length - visibleDeadlines.length

                          return (
                            <div
                              key={cell.key}
                              data-day={cell.key}
                              className={`work-day ${cell.inMonth ? '' : 'outside'} ${isToday ? 'is-today' : ''} ${inRange ? 'in-range' : ''}`}
                              onPointerDown={(e) => handleDayPointerDown(e, cell.dayMs)}
                              onPointerEnter={() => {
                                if (rangeAnchor !== null) {
                                  if (cell.dayMs !== rangeAnchor) rangeDraggedRef.current = true
                                  setRangeHover(cell.dayMs)
                                }
                              }}
                            >
                              <div className="work-day-top">
                                <button
                                  type="button"
                                  className={`work-day-num ${isToday ? 'is-today' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    openDayPanel(cell.key)
                                  }}
                                  aria-label={`${cell.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${part.deadlines.length ? `, ${part.deadlines.length} deadline${part.deadlines.length === 1 ? '' : 's'}` : ''}${part.studySessions.length ? `, ${part.studySessions.length} ${s.settings.blobName} study session${part.studySessions.length === 1 ? '' : 's'}` : ''}`}
                                >
                                  <span>{cell.dayNumber}</span>
                                  {isToday && <em className="work-today-tag">Today</em>}
                                </button>

                                <div className="work-day-right">
                                  {part.deadlines.length > 0 && <i aria-hidden className={`work-compact-deadline${part.deadlines.some(pop) ? ' work-pop' : ''}`} />}
                                  {part.studySessions.length > 0 && (
                                    <button
                                      type="button"
                                      className="work-study-dots"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        openDayPanel(cell.key)
                                      }}
                                      title={`${part.studySessions.length} ${s.settings.blobName} study session${part.studySessions.length === 1 ? '' : 's'}`}
                                      aria-label={`${part.studySessions.length} ${s.settings.blobName} study session${part.studySessions.length === 1 ? '' : 's'}`}
                                    >
                                      {part.studySessions.slice(-3).map((sess) => (
                                        <span
                                          key={sess.id}
                                          className={`work-study-dot ${sess.done ? 'done' : ''}${pop(sess)}`}
                                          style={{ color: accent(subById.get(sess.subjectId)?.color ?? 'blue') }}
                                        />
                                      ))}
                                    </button>
                                  )}
                                  {ghost(cell.key)}
                                  <button
                                    type="button"
                                    className="work-cell-add"
                                    aria-label={`Add work on ${cell.date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      openAddSheet(cell.dayMs)
                                    }}
                                  >
                                    <PlusIcon size={12} />
                                  </button>
                                </div>
                              </div>

                              {/* Reserve clean space for spanning multi-day bars in this week */}
                              {laneCount > 0 && (
                                <div className="work-span-spacer" style={{ height: `${laneCount * 32}px` }} aria-hidden />
                              )}

                              {/* Solid, readable single-day deadlines */}
                              <div className="work-day-items">
                                {visibleDeadlines.map((t) => {
                                  const sub = subById.get(t.subjectId)
                                  const color = accent(sub?.color ?? 'blue')
                                  const kind = normalizeTaskKind(t.kind)
                                  const readableTitle = formatReadableTitle(t.title)
                                  return (
                                    <button
                                      key={t.id}
                                      type="button"
                                      data-task-id={t.id}
                                      className={`work-ev kind-${kind} ${t.done ? 'done' : ''}${pop(t)}`}
                                      style={{ ['--pill' as string]: color }}
                                      onClick={(e) => handleEventClick(e, t, cell.key)}
                                      title={`${readableTitle} (${kindLabel(kind, t.customKind)}${sub ? `, ${sub.name}` : ''})`}
                                    >
                                      <i className="work-ev-dot" style={{ background: color }} />
                                      <span className="work-ev-text">{readableTitle}</span>
                                    </button>
                                  )
                                })}
                                {extraCount > 0 && (
                                  <button
                                    type="button"
                                    className="work-cell-more"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      openDayPanel(cell.key)
                                    }}
                                  >
                                    {extraCount === 1 ? '1 more deadline' : `${extraCount} more deadlines`}
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="work-cal-legend">
                <span><i className="work-legend-deadline" aria-hidden />Deadline</span>
                <span><i className="work-legend-study" aria-hidden />{s.settings.blobName}'s study session</span>
              </div>
            </div>

            {/* Phone View: Week Strip + Agenda List */}
            <div className="work-cal-mobile">
              <div className="work-mobile-bar">
                <h3>{mobileWeekLabel}</h3>
                <div className="work-nav-btns">
                  <button type="button" className="work-icon-btn" onClick={() => shiftMobileWeek(-1)} aria-label="Previous week">
                    <ChevronLeft />
                  </button>
                  <button type="button" className="work-icon-btn" onClick={() => shiftMobileWeek(1)} aria-label="Next week">
                    <ChevronRight />
                  </button>
                  <button type="button" className="work-today-jump" onClick={goToday}>
                    Today
                  </button>
                </div>
              </div>

              <div key={mobileWeekCells[0].key} className={`work-week-strip ${monthDir === 1 ? 'slide-next' : monthDir === -1 ? 'slide-prev' : ''}`} role="tablist" aria-label="Days of the week">
                {mobileWeekCells.map((cell, i) => {
                  const part = partitionDayTasks(s.tasks, cell.dayMs)
                  const selected = cell.key === mobileDayKey
                  const isToday = cell.key === todayKey
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      role="tab"
                      data-week-day={cell.key}
                      aria-selected={selected}
                      className={`work-strip-day ${selected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                      onClick={() => setMobileDayKey(cell.key)}
                    >
                      <span className="work-strip-wd">{WEEKDAYS[i]}</span>
                      <strong className="work-strip-num">{cell.dayNumber}</strong>
                      <span className="work-strip-dots" aria-hidden>
                        {part.deadlines.length > 0 && <i className={`dot-deadline${part.deadlines.some(pop) ? ' work-pop' : ''}`} />}
                        {part.studySessions.slice(-2).map(sess => (
                          <i key={sess.id} className={`dot-study${pop(sess)}`} style={{ color: accent(subById.get(sess.subjectId)?.color ?? 'blue') }} />
                        ))}
                        {ghost(cell.key)}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="work-cal-legend">
                <span><i className="work-legend-deadline" aria-hidden />Deadline</span>
                <span><i className="work-legend-study" aria-hidden />{s.settings.blobName}'s study session</span>
              </div>

              {/* Selected Day Agenda */}
              <div className="work-agenda" key={mobileDayKey}>
                <div className="work-agenda-head">
                  <div>
                    <h4>
                      {new Date(mobileDayMs).toLocaleDateString(undefined, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}
                    </h4>
                    <span className="work-agenda-rel">{formatDaysPhrase(Math.round((mobileDayMs - todayMs) / 86_400_000))}</span>
                  </div>
                  <button
                    type="button"
                    className="work-agenda-add"
                    disabled={!s.subjects.length}
                    onClick={() => openAddSheet(mobileDayMs)}
                  >
                    <PlusIcon size={13} />
                    <span>Add</span>
                  </button>
                </div>

                {mobileDayPartition.deadlines.length === 0 && mobileDayPartition.studySessions.length === 0 ? (
                  <p className="work-empty-note">Nothing scheduled on this day.</p>
                ) : (
                  <ul className="work-agenda-list">
                    {mobileDayPartition.deadlines.map((t) => {
                      const sub = subById.get(t.subjectId)
                      const color = accent(sub?.color ?? 'blue')
                      const kind = normalizeTaskKind(t.kind)
                      const readableTitle = formatReadableTitle(t.title)
                      return (
                        <li key={t.id} className={`work-agenda-row ${t.done ? 'is-done' : ''}`}>
                          <DoneButton done={t.done} label={readableTitle} onToggle={(el) => handleToggleDone(t.id, el)} />
                          <button
                            type="button"
                            className="work-agenda-body"
                            onClick={() => openDayPanel(mobileDayKey, t.id)}
                          >
                            <b><span className="task-ink">{readableTitle}</span></b>
                            <span className="work-meta-line">
                              <span className="work-subj-inline">
                                <i className="work-sub-dot" style={{ background: color }} />
                                <span>{sub?.name}</span>
                              </span>
                              {', '}
                              {kindLabel(kind, t.customKind)}
                              {isMultiDayTask(t) ? `, ${formatDayRange(t.due, t.endDue)}` : ''}
                            </span>
                          </button>
                        </li>
                      )
                    })}

                    {mobileDayPartition.studySessions.map((t) => {
                      const sub = subById.get(t.subjectId)
                      const color = accent(sub?.color ?? 'blue')
                      const parent = t.fromTask ? taskById.get(t.fromTask) : undefined
                      const cleanTitle = formatReadableTitle(t.title.replace(/^Study:\s*/i, '').trim())
                      const reason = parent
                        ? `Revision for ${/^the\s/i.test(parent.title) ? formatReadableTitle(parent.title) : `the ${formatReadableTitle(parent.title)}`} (${formatDueDayLabel(parent.due, todayMs)})`
                        : `${s.settings.blobName}'s study session`
                      return (
                        <li key={t.id} className={`work-agenda-row is-study ${t.done ? 'is-done' : ''}`}>
                          <DoneButton done={t.done} label={cleanTitle || t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                          <button
                            type="button"
                            className="work-agenda-body"
                            onClick={() => onStartLearn(t.subjectId, taskChapters(t)[0])}
                          >
                            <b><span className="task-ink">{cleanTitle ? `Revise ${cleanTitle}` : formatReadableTitle(t.title)}</span></b>
                            <span className="work-meta-line">
                              <i className="work-sub-dot" style={{ background: color }} aria-hidden />
                              <span>{reason}</span>
                            </span>
                          </button>
                          {!t.done && (
                            <button
                              type="button"
                              className="work-start-btn"
                              onClick={() => onStartLearn(t.subjectId, taskChapters(t)[0])}
                            >
                              Start
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}

                {mobileRestOfWeek.length > 0 && (
                  <div className="work-week-others">
                    <h4>Also this week</h4>
                    <ul>
                      {mobileRestOfWeek.map(({ cellKey, dayMs, task }) => {
                        const sub = subById.get(task.subjectId)
                        const color = accent(sub?.color ?? 'blue')
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              className="work-other-row"
                              onClick={() => {
                                setMobileDayKey(cellKey)
                                openDayPanel(cellKey, task.id)
                              }}
                            >
                              <span className="work-other-day">
                                {new Date(dayMs).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                              </span>
                              <i className="work-sub-dot" style={{ background: color }} />
                              <span className="work-other-title">{formatReadableTitle(task.title)}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Clean Day Panel (slide-over drawer on desktop, bottom sheet on phone) */}
      <SheetDialog
        open={dayPanelKey !== null && dayPanelDate !== null && dayPanelPartition !== null}
        variant="drawer"
        labelledBy={dayPanelTitleId}
        onClose={() => {
          setDayPanelKey(null)
          setFocusedTaskId(null)
        }}
      >
        {dayPanelKey && dayPanelDate && dayPanelPartition && (
          <div className="work-drawer-inner">
            <div className="work-drawer-head">
              <div className="work-drawer-date">
                <span className="work-drawer-big-num">{dayPanelDate.getDate()}</span>
                <div>
                  <h1 id={dayPanelTitleId}>
                    {`${dayPanelDate.toLocaleDateString(undefined, { weekday: 'long' })}, ${dayPanelDate.toLocaleDateString(undefined, { month: 'long' })}`}
                  </h1>
                  <span className="work-drawer-rel">{dayPanelRel}</span>
                </div>
              </div>
              <button
                type="button"
                className="work-close-btn"
                onClick={() => {
                  setDayPanelKey(null)
                  setFocusedTaskId(null)
                }}
                aria-label="Close day panel"
              >
                <Close />
              </button>
            </div>

            <div className="work-drawer-body">
              {/* Deadlines & multi-day events */}
              {dayPanelPartition.deadlines.length > 0 && (
                <div className="work-drawer-group">
                  <h2>Deadlines</h2>
                  <ul className="work-drawer-list">
                    {dayPanelPartition.deadlines.map((t) => {
                      const sub = subById.get(t.subjectId)
                      const color = accent(sub?.color ?? 'blue')
                      const kind = normalizeTaskKind(t.kind)
                      const chapters = taskChapters(t)
                      const children = s.tasks
                        .filter((x) => x.fromTask === t.id)
                        .sort((a, b) => a.due - b.due)
                      const focused = focusedTaskId === t.id

                      return (
                        <li
                          key={t.id}
                          className={`work-drawer-card ${t.done ? 'is-done' : ''} ${focused ? 'is-focused' : ''}`}
                        >
                          <div className="work-drawer-card-top">
                            <DoneButton done={t.done} label={formatReadableTitle(t.title)} onToggle={(el) => handleToggleDone(t.id, el)} />
                            <div className="work-drawer-card-copy">
                              <b><span className="task-ink">{formatReadableTitle(t.title)}</span></b>
                              <span className="work-drawer-meta">
                                <span className="work-subj-inline">
                                  <i className="work-sub-dot" style={{ background: color }} />
                                  <span>{sub?.name ?? 'Subject'}</span>
                                </span>
                                {', '}
                                {kindLabel(kind, t.customKind)}
                                {isMultiDayTask(t) ? `, ${formatDayRange(t.due, t.endDue)}` : ''}
                              </span>
                            </div>
                          </div>

                          {chapters.length > 0 && (
                            <div className="work-drawer-chapters">
                              {chapters.map((ch) => (
                                <button
                                  key={ch}
                                  type="button"
                                  className="work-chapter-btn"
                                  onClick={() => {
                                    setDayPanelKey(null)
                                    onStartLearn(t.subjectId, ch)
                                  }}
                                >
                                  <span>Learn: {ch}</span>
                                  <ArrowRight size={13} />
                                </button>
                              ))}
                            </div>
                          )}

                          <div className={`work-drawer-blob ${t.blob ? 'on' : ''}`}>
                            <div className="work-drawer-blob-copy">
                              <b>{s.settings.blobName} plans revision</b>
                              <span>
                                {t.blob
                                  ? `${children.length} study session${children.length === 1 ? '' : 's'} scheduled before this day`
                                  : 'Off. Turn on to space out revision'}
                              </span>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={Boolean(t.blob)}
                              aria-label={`${s.settings.blobName} plans revision for ${t.title}`}
                              className={`journey-hard-switch ${t.blob ? 'on' : ''}`}
                              onClick={() => setTaskBlob(t.id, !t.blob)}
                            >
                              <span className="journey-hard-knob" />
                            </button>
                          </div>

                          <div className="work-drawer-actions">
                            <button
                              type="button"
                              className="work-action-pill"
                              onClick={() => {
                                setDayPanelKey(null)
                                onOpenSubject(t.subjectId)
                              }}
                            >
                              Open {sub?.name ?? 'subject'}
                            </button>
                            <button
                              type="button"
                              className="work-action-pill"
                              onClick={() => openEditSheet(t)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="work-action-pill danger"
                              onClick={() => removeTask(t.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {/* Quiet Blob study sessions scheduled on this day */}
              {dayPanelPartition.studySessions.length > 0 && (
                <div className="work-drawer-group">
                  <h2>{s.settings.blobName}'s study sessions</h2>
                  <ul className="work-study-list">
                    {dayPanelPartition.studySessions.map((sess) => {
                      const sub = subById.get(sess.subjectId)
                      const color = accent(sub?.color ?? 'blue')
                      const parent = sess.fromTask ? taskById.get(sess.fromTask) : undefined
                      const cleanTitle = formatReadableTitle(sess.title.replace(/^Study:\s*/i, '').trim())
                      const reason = parent
                        ? `Revision for ${/^the\s/i.test(parent.title) ? formatReadableTitle(parent.title) : `the ${formatReadableTitle(parent.title)}`} (${formatDueDayLabel(parent.due, todayMs)})`
                        : `${s.settings.blobName}'s study session`
                      return (
                        <li key={sess.id} className={`work-study-row ${sess.done ? 'is-done' : ''}`}>
                          <DoneButton done={sess.done} label={cleanTitle || sess.title} onToggle={(el) => handleToggleDone(sess.id, el)} />
                          <div className="work-study-copy">
                            <b><span className="task-ink">{cleanTitle ? `Revise ${cleanTitle}` : formatReadableTitle(sess.title)}</span></b>
                            <span className="work-meta-line">
                              <i className="work-sub-dot" style={{ background: color }} aria-hidden />
                              <span>{reason}</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            className="work-start-btn"
                            onClick={() => {
                              setDayPanelKey(null)
                              onStartLearn(sess.subjectId, taskChapters(sess)[0])
                            }}
                          >
                            Start
                          </button>
                          <button
                            type="button"
                            className="work-tiny-del"
                            aria-label={`Remove ${sess.title}`}
                            onClick={() => removeTask(sess.id)}
                          >
                            <Close size={13} />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {dayPanelPartition.deadlines.length === 0 && dayPanelPartition.studySessions.length === 0 && (
                <div className="work-drawer-empty">
                  <p>Nothing scheduled on this day.</p>
                </div>
              )}
            </div>

            <div className="work-drawer-foot">
              <button
                type="button"
                className="work-add-btn full"
                disabled={!s.subjects.length}
                onClick={() => openAddSheet(dayPanelMs!)}
              >
                <PlusIcon size={15} />
                <span>Add work on this day</span>
              </button>
            </div>
          </div>
        )}
      </SheetDialog>

      {/* Compact Add / Edit Work Sheet */}
      <SheetDialog
        open={draft !== null}
        variant="sheet"
        labelledBy={addSheetTitleId}
        onClose={() => setDraft(null)}
      >
        {draft && (
          <div className="work-sheet-inner">
            <div className="work-sheet-head">
              <div>
                <h1 id={addSheetTitleId}>{draft.editingTaskId ? 'Edit work' : 'Add work'}</h1>
                <span className="work-sheet-date-sub">
                  {Number.isFinite(dayKeyToMs(draft.startKey, 9)) && formatDayRange(
                    dayKeyToMs(draft.startKey, 9),
                    draft.showEndDate && draft.endKey > draft.startKey ? dayKeyToMs(draft.endKey, 9) : undefined,
                  )}
                </span>
              </div>
              <button
                type="button"
                className="work-close-btn"
                onClick={() => setDraft(null)}
                aria-label="Close"
              >
                <Close />
              </button>
            </div>

            <div className="work-sheet-body">
              {/* 1. Subject */}
              <div className="work-field">
                <span className="work-field-label">Subject</span>
                <div className="work-chip-row">
                  {s.subjects.map((sub) => {
                    const active = draft.subjectId === sub.id
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        className={`work-pick-chip ${active ? 'on' : ''}`}
                        aria-pressed={active}
                        onClick={() => updateDraft({ subjectId: sub.id })}
                      >
                        <i className="work-sub-dot" style={{ background: accent(sub.color) }} />
                        <span>{sub.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. Type (free choice + custom) */}
              <div className="work-field">
                <span className="work-field-label">Type</span>
                <div className="work-chip-row">
                  {TASK_TYPES.map((t) => (
                    <button
                      key={t.kind}
                      type="button"
                      className={`work-pick-chip ${draft.kind === t.kind ? 'on' : ''}`}
                      aria-pressed={draft.kind === t.kind}
                      onClick={() => updateDraft({ kind: t.kind })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {draft.kind === 'custom' && (
                  <input
                    className="work-input"
                    autoFocus
                    value={draft.customKind}
                    onChange={(e) => updateDraft({ customKind: e.target.value })}
                    placeholder="Type a custom name, e.g. Lab practical"
                    aria-label="Custom type name"
                  />
                )}
              </div>

              {/* 3. Title + Date inline */}
              <div className="work-field">
                <label className="work-field-label" htmlFor="work-title-input">
                  Name
                </label>
                <input
                  id="work-title-input"
                  className="work-input"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, title: e.target.value, titleEdited: true } : prev))
                  }
                  placeholder="e.g. Mathematics test: Quadratics"
                />
              </div>

              <div className="work-date-inline">
                <div className="work-field">
                  <label className="work-field-label" htmlFor="work-start-date">
                    {draft.showEndDate ? 'Starts' : 'Date'}
                  </label>
                  <input
                    id="work-start-date"
                    type="date"
                    className="work-input"
                    value={draft.startKey}
                    onChange={(e) => {
                      const v = e.target.value
                      if (!v) return
                      setDraft((prev) =>
                        prev ? { ...prev, startKey: v, endKey: prev.endKey < v ? v : prev.endKey } : prev,
                      )
                    }}
                  />
                </div>

                {draft.showEndDate ? (
                  <div className="work-field">
                    <label className="work-field-label" htmlFor="work-end-date">
                      Ends
                    </label>
                    <input
                      id="work-end-date"
                      type="date"
                      className="work-input"
                      min={draft.startKey}
                      value={draft.endKey}
                      onChange={(e) => {
                        const v = e.target.value
                        setDraft((prev) =>
                          prev ? { ...prev, endKey: v && v >= prev.startKey ? v : prev.startKey } : prev,
                        )
                      }}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="work-range-toggle"
                    onClick={() =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              showEndDate: true,
                              endKey: dayKey(addLocalDays(dayKeyToMs(prev.startKey, 9), 2, 9)),
                            }
                          : prev,
                      )
                    }
                  >
                    Add end date
                  </button>
                )}
              </div>

              {/* 4. Chapters (optional) */}
              {draftChapters.length > 0 && (
                <div className="work-field">
                  <span className="work-field-label">Chapters</span>
                  <div className="work-chip-row">
                    {draftChapters.map((ch) => {
                      const on = draft.chapters.includes(ch)
                      return (
                        <button
                          key={ch}
                          type="button"
                          className={`work-pick-chip ${on ? 'on' : ''}`}
                          aria-pressed={on}
                          onClick={() => toggleDraftChapter(ch)}
                        >
                          {ch}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 5. Blob revision planner toggle */}
              {draft.kind !== 'study' && (
                <div className={`work-blob-toggle ${draft.blob ? 'on' : ''}`}>
                  <div className="work-blob-copy" role="status">
                    <b>{s.settings.blobName} plans revision</b>
                    <span>
                      {draft.blob
                        ? draftBlobPreviewCount > 0
                          ? `Schedules ${draftBlobPreviewCount} spaced study session${draftBlobPreviewCount === 1 ? '' : 's'} before this day.`
                          : 'No earlier days left to schedule study sessions.'
                        : 'Off. Only adds this item to the calendar.'}
                    </span>
                    <SessionDates days={sessions} color={previewColor} saved={false} />
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.blob}
                    aria-label={`${s.settings.blobName} plans revision`}
                    className={`journey-hard-switch ${draft.blob ? 'on' : ''}`}
                    onClick={() =>
                      setDraft((prev) => (prev ? { ...prev, blob: !prev.blob, blobEdited: true } : prev))
                    }
                  >
                    <span className="journey-hard-knob" />
                  </button>
                </div>
              )}
            </div>

            <div className="work-sheet-foot">
              <button type="button" className="work-cancel-btn" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="work-submit-btn"
                disabled={!draft.subjectId || !draft.title.trim()}
                onClick={submitDraft}
              >
                {draft.editingTaskId ? 'Save changes' : 'Add work'}
              </button>
            </div>
          </div>
        )}
      </SheetDialog>

      {/* Floating XP pills flying toward the Profile button in the rail */}
      {flyingXp.map((f) => (
        <span
          key={f.id}
          className="xp-fly"
          role="status"
          onAnimationEnd={() => {
            setFlyingXp(prev => prev.filter(item => item.id !== f.id))
            if (!still()) document.getElementById('rail-profile-btn')?.classList.add('xp-hit')
          }}
          style={
            {
              left: `${f.x}px`,
              top: `${f.y}px`,
              ['--dx' as string]: `${f.dx}px`,
              ['--dy' as string]: `${f.dy}px`,
            } as CSSProperties
          }
        >
          +{f.xp} XP
        </span>
      ))}
    </div>
  )
}
