import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { ArrowRight, Check, Close } from '../components/icons'
import { addCalendarTask, addTask, parseTask, removeTask, setTaskBlob, toggleTask } from '../lib/actions'
import {
  addLocalDays,
  blobPlannerSummary,
  buildTodayPlan,
  dayKey,
  dayKeyToMs,
  formatDayRange,
  formatDaysPhrase,
  formatDefaultTitle,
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
const WEEKDAYS_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const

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
        onToggle(e.currentTarget)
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
  }, [])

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

/** My work: Today's Blob plan + Coming up deadlines on top, calm calendar below, clean day drawer and compact add sheet. */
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

  const [viewYear, setViewYear] = useState(() => nowDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => nowDate.getMonth())
  const [monthDir, setMonthDir] = useState<-1 | 0 | 1>(0)

  // Phone week-strip selected day
  const [mobileDayKey, setMobileDayKey] = useState<string>(todayKey)

  const [quickText, setQuickText] = useState('')
  const [armedSubject, setArmedSubject] = useState<string | null>(null)
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)
  const draggingSubRef = useRef<string | null>(null)

  // Drag across days to add a multi-day range (single click opens Day Panel)
  const [rangeAnchor, setRangeAnchor] = useState<number | null>(null)
  const [rangeHover, setRangeHover] = useState<number | null>(null)
  const rangeDraggedRef = useRef(false)

  const [dayPanelKey, setDayPanelKey] = useState<string | null>(null)
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null)
  const [draft, setDraft] = useState<AddSheetDraft | null>(null)

  const [showDoneToday, setShowDoneToday] = useState(false)
  const [doneSuggestions, setDoneSuggestions] = useState<Record<string, boolean>>({})
  const [glidingDone, setGlidingDone] = useState<Record<string, number>>({})
  const [flyingXp, setFlyingXp] = useState<FlyingXp[]>([])
  const flySeq = useRef(0)
  const timers = useRef<number[]>([])

  const addSheetTitleId = useId()
  const dayPanelTitleId = useId()

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id)
    },
    [],
  )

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
  const glidingSet = useMemo(() => new Set(Object.keys(glidingDone)), [glidingDone])
  const todayPlan = useMemo(
    () => buildTodayPlan(s.tasks, planBlocks, nowMs, glidingSet),
    [s.tasks, planBlocks, nowMs, glidingSet],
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
  const blobLine = useMemo(
    () => blobPlannerSummary(openTodayCount, todayDoneTasks.length, upcoming, nowMs),
    [openTodayCount, todayDoneTasks.length, upcoming, nowMs],
  )

  const quickPreview = quickText.trim() ? parseTask(quickText, s) : null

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
    const sid = subjectId || armedSubject || s.subjects[0]?.id || ''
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

  // Finalize pointer range selection (2+ days -> Add Sheet with range; single day -> Day Panel or armed Add Sheet)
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
      } else if (armedSubject) {
        openAddSheet(a, undefined, armedSubject)
      } else {
        openDayPanel(dayKey(a))
      }
    }
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    return () => {
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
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
    setMobileDayKey(dayKey(addLocalDays(mobileDayMs, delta * 7, 0)))
  }

  const handleToggleDone = (taskId: string, buttonEl: HTMLButtonElement) => {
    const res = toggleTask(taskId)
    if (!res) return
    if (res.done && res.xpDelta > 0) {
      setGlidingDone((prev) => ({ ...prev, [taskId]: res.xpDelta }))
      const glideTimer = window.setTimeout(() => {
        setGlidingDone((prev) => {
          if (!(taskId in prev)) return prev
          const next = { ...prev }
          delete next[taskId]
          return next
        })
      }, 900)
      timers.current.push(glideTimer)

      const from = buttonEl.getBoundingClientRect()
      const target = document.getElementById('rail-profile-btn')?.getBoundingClientRect()
      const x = from.left + from.width / 2
      const y = from.top + from.height / 2
      const dx = target ? target.left + target.width / 2 - x : -120
      const dy = target ? target.top + target.height / 2 - y : 120
      const id = ++flySeq.current
      setFlyingXp((prev) => [...prev, { id, xp: res.xpDelta, x, y, dx, dy }])

      const pulseTimer = window.setTimeout(() => {
        const profileBtn = document.getElementById('rail-profile-btn')
        if (profileBtn) {
          profileBtn.classList.remove('xp-hit')
          void profileBtn.offsetWidth
          profileBtn.classList.add('xp-hit')
        }
      }, 540)
      const clearTimer = window.setTimeout(() => {
        setFlyingXp((prev) => prev.filter((item) => item.id !== id))
      }, 820)
      timers.current.push(pulseTimer, clearTimer)
    } else {
      setGlidingDone((prev) => {
        if (!(taskId in prev)) return prev
        const next = { ...prev }
        delete next[taskId]
        return next
      })
    }
  }

  const handleSubjectDragStart = (e: DragEvent<HTMLButtonElement>, subjectId: string) => {
    draggingSubRef.current = subjectId
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/alar-subject', subjectId)
    e.dataTransfer.setData('text/plain', subjectId)
  }

  const handleSubjectDragEnd = () => {
    draggingSubRef.current = null
    setDragOverKey(null)
  }

  const handleDayDragOver = (e: DragEvent<HTMLElement>, key: string) => {
    if (draggingSubRef.current || e.dataTransfer.types.includes('text/alar-subject') || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      if (dragOverKey !== key) setDragOverKey(key)
    }
  }

  const handleDayDrop = (e: DragEvent<HTMLElement>, cellDayMs: number) => {
    e.preventDefault()
    const sid =
      e.dataTransfer.getData('text/alar-subject') ||
      draggingSubRef.current ||
      e.dataTransfer.getData('text/plain')
    draggingSubRef.current = null
    setDragOverKey(null)
    if (sid && subById.has(sid)) {
      openAddSheet(cellDayMs, undefined, sid)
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
    const endMs = draft.showEndDate && draft.endKey > draft.startKey ? dayKeyToMs(draft.endKey, 9) : undefined
    const resolvedTitle =
      draft.title.trim() ||
      formatDefaultTitle(subById.get(draft.subjectId)?.name ?? 'Work', draft.kind, draft.chapters, draft.customKind)

    if (draft.editingTaskId) {
      const editId = draft.editingTaskId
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
      addCalendarTask({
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
    }

    setDraft(null)
    setArmedSubject(null)
  }

  const draftBlobPreviewCount = useMemo(() => {
    if (!draft || !draft.blob || draft.kind === 'study') return 0
    const fakeTask: Task = {
      id: 'preview',
      subjectId: draft.subjectId,
      title: draft.title || 'Work',
      kind: draft.kind,
      due: dayKeyToMs(draft.startKey, 9),
      done: false,
      chapters: draft.chapters,
      blob: true,
    }
    return planBlobSessions(fakeTask).length
  }, [draft])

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
                if (quickText.trim() && addTask(quickText)) setQuickText('')
              }}
            >
              <input
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Quick add: Physics worksheet due Friday"
                aria-label="Quick add homework or a test"
              />
              <button
                type="submit"
                className="work-quick-submit"
                disabled={!quickText.trim() || !s.subjects.length}
              >
                Add
              </button>
            </form>
            {quickPreview && (
              <div className="work-quick-preview">
                <b>{quickPreview.title}</b> · {subById.get(quickPreview.subjectId)?.name ?? 'no subject'}
                {quickPreview.chapter && <> · {quickPreview.chapter}</>} ·{' '}
                {new Date(quickPreview.due).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="work-add-btn"
            disabled={!s.subjects.length}
            onClick={() => openAddSheet(todayMs)}
          >
            <PlusIcon size={15} />
            <span>Add work</span>
          </button>
        </div>
      </header>

      {/* Lead section: Today (with Blob as planner) + Coming up */}
      <section className="work-lead" aria-label="Today and upcoming deadlines">
        {/* Today block */}
        <div className="work-today">
          <div className="work-today-head">
            <div className="work-blob-banner">
              <div className="work-blob-stage" aria-hidden>
                <LiquidBlob mood={openTodayCount === 0 ? 'happy' : 'idle'} size={56} compact followPointer={false} />
              </div>
              <div className="work-today-intro">
                <div className="work-today-title-row">
                  <h2>Today</h2>
                  {todayMinutes > 0 && <span className="work-total-time">{todayMinutes} min</span>}
                </div>
                <p className="work-blob-line">{blobLine}</p>
              </div>
            </div>
          </div>

          {todayPlan.length > 0 ? (
            <ol className="work-plan-list">
              {todayPlan.map((item, idx) => {
                const sub = subById.get(item.subjectId)
                const color = accent(sub?.color ?? 'blue')
                const isDone = item.done || Boolean(doneSuggestions[item.id])
                const isGliding = Boolean(item.taskId && item.taskId in glidingDone)
                const isFirstOpen = !isDone && todayPlan.findIndex((x) => !x.done && !doneSuggestions[x.id]) === idx

                return (
                  <li
                    key={item.id}
                    className={`work-plan-row ${isFirstOpen ? 'is-next' : ''} ${isDone ? 'is-done' : ''} ${isGliding ? 'gliding' : ''}`}
                  >
                    <span className="work-plan-num" aria-hidden>
                      {idx + 1}
                    </span>

                    <DoneButton
                      done={isDone}
                      label={item.title}
                      onToggle={(el) => {
                        if (item.taskId) {
                          handleToggleDone(item.taskId, el)
                        } else {
                          setDoneSuggestions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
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
                      <span className="work-plan-title">{item.title}</span>
                      <span className="work-plan-meta">
                        <span className="work-subj-inline">
                          <i className="work-sub-dot" style={{ background: color }} />
                          <span>{sub?.name ?? 'Subject'}</span>
                        </span>
                        <span className="work-sep" aria-hidden>·</span>
                        <span className={item.late ? 'is-late' : ''}>{item.context}</span>
                      </span>
                    </button>

                    <span className="work-plan-min">{item.minutes}m</span>

                    <button
                      type="button"
                      className={`work-start-btn ${isFirstOpen ? 'primary' : ''}`}
                      onClick={() => {
                        if (item.action === 'learn') onStartLearn(item.subjectId, item.chapter)
                        else onOpenSubject(item.subjectId)
                      }}
                    >
                      <span>Start</span>
                      <ArrowRight size={14} />
                    </button>
                  </li>
                )
              })}
            </ol>
          ) : (
            <div className="work-today-empty">
              <p>Nothing left on today's plan.</p>
              <button
                type="button"
                className="work-link-btn"
                disabled={!s.subjects.length}
                onClick={() => openAddSheet(todayMs)}
              >
                Add something for today
              </button>
            </div>
          )}

          {todayDoneTasks.length > 0 && (
            <div className="work-done-tray">
              <button
                type="button"
                className="work-link-btn"
                onClick={() => setShowDoneToday((v) => !v)}
              >
                {showDoneToday ? 'Hide completed' : `Completed today (${todayDoneTasks.length})`}
              </button>
              {showDoneToday && (
                <ul className="work-done-list">
                  {todayDoneTasks.map((t) => {
                    const sub = subById.get(t.subjectId)
                    return (
                      <li key={t.id}>
                        <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                        <span className="work-done-title">{t.title}</span>
                        <span className="work-done-sub">{sub?.name}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Coming up deadlines strip */}
        <aside className="work-upcoming" aria-label="Coming up deadlines">
          <div className="work-upcoming-head">
            <h2>Coming up</h2>
            <span className="work-upcoming-count">
              {upcoming.length ? `${upcoming.length} next` : 'Clear'}
            </span>
          </div>

          {upcoming.length > 0 ? (
            <ul className="work-up-list">
              {upcoming.map((item) => {
                const sub = subById.get(item.task.subjectId)
                const color = accent(sub?.color ?? 'blue')
                const kind = normalizeTaskKind(item.task.kind)
                const late = item.daysLeft < 0
                return (
                  <li key={item.task.id}>
                    <button
                      type="button"
                      className={`work-up-row ${item.urgent ? 'urgent' : ''} ${late ? 'late' : ''}`}
                      onClick={() => openDayPanel(dayKey(item.task.due), item.task.id)}
                    >
                      <span className={`work-up-days ${item.urgent ? 'urgent' : ''} ${late ? 'late' : ''}`}>
                        {item.badge}
                      </span>
                      <span className="work-up-copy">
                        <b>{item.task.title}</b>
                        <span>
                          <i className="work-sub-dot" style={{ background: color }} />
                          {sub?.name} · {item.phrase}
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
            <p className="work-empty-note">No upcoming tests or homework yet. Add a date below.</p>
          )}
        </aside>
      </section>

      {/* Calendar section */}
      <section className="work-cal-section" aria-label={`${monthLabel} calendar`}>
        {/* Desktop calendar toolbar + draggable subjects */}
        <div className="work-cal-bar">
          <div className="work-cal-nav">
            <h2 className="work-month-heading">{monthLabel}</h2>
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

          <div className="work-subjects-bar" aria-label="Drag a subject onto any day">
            <span className="work-drag-hint">
              {armedSubject
                ? `Tap a day to add ${subById.get(armedSubject)?.name}`
                : 'Drag onto a day'}
            </span>
            <div className="work-subject-strip">
              {s.subjects.map((sub) => {
                const color = accent(sub.color)
                const armed = armedSubject === sub.id
                return (
                  <button
                    key={sub.id}
                    type="button"
                    draggable
                    data-subject-chip={sub.id}
                    className={`work-subj-chip ${armed ? 'armed' : ''}`}
                    style={{ ['--pill' as string]: color }}
                    onDragStart={(e) => handleSubjectDragStart(e, sub.id)}
                    onDragEnd={handleSubjectDragEnd}
                    onClick={() => setArmedSubject((prev) => (prev === sub.id ? null : sub.id))}
                  >
                    <i style={{ background: color }} />
                    <span>{sub.name}</span>
                  </button>
                )
              })}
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
                        return (
                          <button
                            key={`${seg.task.id}-${weekKey}`}
                            type="button"
                            data-task-id={seg.task.id}
                            className={`work-span-bar kind-${kind} ${seg.span === 1 ? 'single-col' : ''} ${seg.task.done ? 'done' : ''} ${seg.continuesLeft ? 'cont-left' : ''} ${seg.continuesRight ? 'cont-right' : ''}`}
                            style={{
                              gridColumn: `${seg.colStart} / span ${seg.span}`,
                              gridRow: seg.lane + 1,
                              ['--pill' as string]: color,
                            }}
                            onClick={(e) => handleEventClick(e, seg.task)}
                            title={`${seg.task.title} (${formatDayRange(seg.task.due, seg.task.endDue)})`}
                          >
                            <i className="work-span-dot" style={{ background: color }} />
                            <span className="work-span-title">{seg.task.title}</span>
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
                      const isDragOver = dragOverKey === cell.key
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
                          className={`work-day ${cell.inMonth ? '' : 'outside'} ${isToday ? 'is-today' : ''} ${isDragOver ? 'drag-over' : ''} ${inRange ? 'in-range' : ''}`}
                          onDragOver={(e) => handleDayDragOver(e, cell.key)}
                          onDragLeave={() => {
                            if (dragOverKey === cell.key) setDragOverKey(null)
                          }}
                          onDrop={(e) => handleDayDrop(e, cell.dayMs)}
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
                                if (armedSubject) openAddSheet(cell.dayMs, undefined, armedSubject)
                                else openDayPanel(cell.key)
                              }}
                              aria-label={`${cell.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${part.deadlines.length ? `, ${part.deadlines.length} deadline${part.deadlines.length === 1 ? '' : 's'}` : ''}${part.studySessions.length ? `, ${part.studySessions.length} Blob study session${part.studySessions.length === 1 ? '' : 's'}` : ''}`}
                            >
                              <span>{cell.dayNumber}</span>
                              {isToday && <em className="work-today-tag">Today</em>}
                            </button>

                            <div className="work-day-right">
                              {/* Quiet Blob study session marks: subtle dots, not full chips */}
                              {part.studySessions.length > 0 && (
                                <button
                                  type="button"
                                  className="work-study-dots"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    openDayPanel(cell.key)
                                  }}
                                  title={`${part.studySessions.length} ${s.settings.blobName} study session${part.studySessions.length === 1 ? '' : 's'} — tap to view`}
                                  aria-label={`${part.studySessions.length} ${s.settings.blobName} study session${part.studySessions.length === 1 ? '' : 's'}`}
                                >
                                  {part.studySessions.slice(0, 3).map((sess) => (
                                    <span
                                      key={sess.id}
                                      className={`work-study-dot ${sess.done ? 'done' : ''}`}
                                    />
                                  ))}
                                </button>
                              )}
                              <button
                                type="button"
                                className="work-cell-add"
                                aria-label={`Add work on ${cell.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`}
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
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  data-task-id={t.id}
                                  className={`work-ev kind-${kind} ${t.done ? 'done' : ''}`}
                                  style={{ ['--pill' as string]: color }}
                                  onClick={(e) => handleEventClick(e, t, cell.key)}
                                  title={`${t.title} (${kindLabel(kind, t.customKind)}${sub ? `, ${sub.name}` : ''})`}
                                >
                                  <i className="work-ev-dot" style={{ background: color }} />
                                  <span className="work-ev-text">{t.title}</span>
                                </button>
                              )
                            })}
                            {extraCount > 0 && (
                              <button
                                type="button"
                                className="work-more-btn"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openDayPanel(cell.key)
                                }}
                              >
                                +{extraCount} more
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

          <div className="work-cal-legend" aria-hidden>
            <span><i className="work-legend-deadline" />Deadlines</span>
            <span><i className="work-legend-study" />{s.settings.blobName}'s study sessions — tap any day to view</span>
          </div>
        </div>

        {/* Phone View: Week Strip + Agenda List */}
        <div className="work-cal-mobile">
          <div className="work-mobile-bar">
            <h2>{mobileWeekLabel}</h2>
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

          <div className="work-week-strip" role="tablist" aria-label="Days of the week">
            {mobileWeekCells.map((cell, i) => {
              const part = partitionDayTasks(s.tasks, cell.dayMs)
              const selected = cell.key === mobileDayKey
              const isToday = cell.key === todayKey
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`work-strip-day ${selected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                  onClick={() => setMobileDayKey(cell.key)}
                >
                  <span className="work-strip-wd">{WEEKDAYS_SHORT[i]}</span>
                  <strong className="work-strip-num">{cell.dayNumber}</strong>
                  <span className="work-strip-dots" aria-hidden>
                    {part.deadlines.length > 0 && <i className="dot-deadline" />}
                    {part.studySessions.length > 0 && <i className="dot-study" />}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Selected Day Agenda */}
          <div className="work-agenda">
            <div className="work-agenda-head">
              <div>
                <h3>
                  {new Date(mobileDayMs).toLocaleDateString(undefined, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                  })}
                </h3>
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
                  return (
                    <li key={t.id} className={`work-agenda-row ${t.done ? 'is-done' : ''}`}>
                      <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                      <button
                        type="button"
                        className="work-agenda-body"
                        onClick={() => openDayPanel(mobileDayKey, t.id)}
                      >
                        <b>{t.title}</b>
                        <span className="work-meta-line">
                          <span className="work-subj-inline">
                            <i className="work-sub-dot" style={{ background: color }} />
                            <span>{sub?.name}</span>
                          </span>
                          {' · '}
                          {kindLabel(kind, t.customKind)}
                          {isMultiDayTask(t) ? ` · ${formatDayRange(t.due, t.endDue)}` : ''}
                        </span>
                      </button>
                    </li>
                  )
                })}

                {mobileDayPartition.studySessions.map((t) => {
                  const sub = subById.get(t.subjectId)
                  const color = accent(sub?.color ?? 'blue')
                  const cleanTitle = t.title.replace(/^Study:\s*/i, '').trim()
                  return (
                    <li key={t.id} className={`work-agenda-row is-study ${t.done ? 'is-done' : ''}`}>
                      <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                      <button
                        type="button"
                        className="work-agenda-body"
                        onClick={() => onStartLearn(t.subjectId, taskChapters(t)[0])}
                      >
                        <b>{cleanTitle ? `Revise ${cleanTitle}` : t.title}</b>
                        <span className="work-meta-line">
                          <span className="work-subj-inline">
                            <i className="work-sub-dot" style={{ background: color }} />
                            <span>{sub?.name}</span>
                          </span>
                          {' · '}
                          {s.settings.blobName}'s study session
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
                          <span className="work-other-title">{task.title}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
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
                            <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                            <div className="work-drawer-card-copy">
                              <b>{t.title}</b>
                              <span className="work-drawer-meta">
                                <span className="work-subj-inline">
                                  <i className="work-sub-dot" style={{ background: color }} />
                                  <span>{sub?.name ?? 'Subject'}</span>
                                </span>
                                {' · '}
                                {kindLabel(kind, t.customKind)}
                                {isMultiDayTask(t) ? ` · ${formatDayRange(t.due, t.endDue)}` : ''}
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
                                  : 'Off — turn on to space out revision'}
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
                      const cleanTitle = sess.title.replace(/^Study:\s*/i, '').trim()
                      return (
                        <li key={sess.id} className={`work-study-row ${sess.done ? 'is-done' : ''}`}>
                          <DoneButton done={sess.done} label={sess.title} onToggle={(el) => handleToggleDone(sess.id, el)} />
                          <div className="work-study-copy">
                            <b>{cleanTitle ? `Revise ${cleanTitle}` : sess.title}</b>
                            <span className="work-meta-line">
                              <span className="work-subj-inline">
                                <i className="work-sub-dot" style={{ background: color }} />
                                <span>{sub?.name}</span>
                              </span>
                              {parent ? ` · For ${parent.title}` : ''}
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
                  {formatDayRange(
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
                    + Multi-day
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
                  <div className="work-blob-copy">
                    <b>{s.settings.blobName} plans revision</b>
                    <span>
                      {draft.blob
                        ? draftBlobPreviewCount > 0
                          ? `Schedules ${draftBlobPreviewCount} spaced study session${draftBlobPreviewCount === 1 ? '' : 's'} before this day.`
                          : 'No earlier days left to schedule study sessions.'
                        : 'Off — only adds this item to the calendar.'}
                    </span>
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
