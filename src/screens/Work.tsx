import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type MouseEvent, type PointerEvent } from 'react'
import { Check, Close } from '../components/icons'
import {
  addCalendarTask,
  addTask,
  parseTask,
  removeTask,
  setTaskBlob,
  toggleTask,
} from '../lib/actions'
import {
  dayKey,
  dayKeyToMs,
  formatDayRange,
  formatDefaultTitle,
  isAssessmentKind,
  kindLabel,
  monthGrid,
  normalizeTaskKind,
  planBlobSessions,
  startOfLocalDay,
  taskChapters,
  tasksForDay,
  taskSpansDay,
} from '../lib/calendar'
import { makePlan } from '../lib/planner'
import { useAlar } from '../lib/store'
import { chaptersOf } from '../lib/subjects'
import { accent } from '../lib/theme'
import type { Task, TaskKind } from '../lib/types'
import { dueIn } from './SubjectPage'
import '../styles/game.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const TASK_TYPES: { kind: TaskKind; label: string }[] = [
  { kind: 'exam', label: 'Exam' },
  { kind: 'test', label: 'Test' },
  { kind: 'halfyearly', label: 'Half-yearly' },
  { kind: 'homework', label: 'Homework' },
  { kind: 'study', label: 'Study session' },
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
  startKey: string
  endKey: string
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

function TypeMark({ kind }: { kind: TaskKind }) {
  switch (kind) {
    case 'exam':
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <path d="M8 1.5l2 4.3 4.5.6-3.3 3.1.8 4.5L8 11.8 4 14l.8-4.5L1.5 6.4 6 5.8z" />
        </svg>
      )
    case 'halfyearly':
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <path d="M8 1.5l6 6.5-6 6.5-6-6.5z" />
        </svg>
      )
    case 'test':
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden>
          <path d="M3 13V3h8l-2 3 2 3H3" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )
    case 'study':
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <circle cx="8" cy="8" r="4" />
          <circle cx="2.5" cy="8" r="1.4" />
          <circle cx="13.5" cy="8" r="1.4" />
        </svg>
      )
    case 'custom':
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden>
          <circle cx="8" cy="8" r="4.5" />
        </svg>
      )
    default:
      return (
        <svg className="cal-mark" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="3" y="2.5" width="10" height="11" rx="2" />
          <path d="M5.5 6.5h5M5.5 9.5h3.5" strokeLinecap="round" />
        </svg>
      )
  }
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

/** My work: a big month calendar with draggable subject chips, Blob's revision planner, and a Today panel. */
export function Work({
  onOpenSubject,
  onStartLearn,
}: {
  onOpenSubject: (id: string) => void
  onStartLearn: (subjectId: string, chapter?: string) => void
}) {
  const s = useAlar((x) => x)
  const nowDate = useMemo(() => new Date(), [])
  const todayMs = startOfLocalDay(nowDate.getTime())
  const todayKey = dayKey(todayMs)

  const [viewYear, setViewYear] = useState(() => nowDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => nowDate.getMonth())
  const [monthDir, setMonthDir] = useState<-1 | 0 | 1>(0)

  const [quickText, setQuickText] = useState('')
  const [armedSubject, setArmedSubject] = useState<string | null>(null)
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)
  const draggingSubRef = useRef<string | null>(null)

  const [rangeAnchor, setRangeAnchor] = useState<number | null>(null)
  const [rangeHover, setRangeHover] = useState<number | null>(null)

  const [draft, setDraft] = useState<AddSheetDraft | null>(null)
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null)
  const [dayListKey, setDayListKey] = useState<string | null>(null)
  const [showDoneToday, setShowDoneToday] = useState(false)

  const [glidingDone, setGlidingDone] = useState<Record<string, number>>({})
  const [flyingXp, setFlyingXp] = useState<FlyingXp[]>([])
  const flySeq = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id)
    },
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDraft(null)
        setDetailTaskId(null)
        setDayListKey(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const subById = useMemo(() => new Map(s.subjects.map((x) => [x.id, x])), [s.subjects])
  const cells = useMemo(() => monthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const monthLabel = useMemo(
    () => new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    [viewYear, viewMonth],
  )
  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
  const plan = useMemo(() => makePlan(s, Date.now()).slice(0, 3), [s])
  const quickPreview = quickText.trim() ? parseTask(quickText, s) : null

  const openAddSheet = (startMs: number, endMs?: number, subjectId?: string) => {
    const sid = subjectId || armedSubject || s.subjects[0]?.id || ''
    const subName = subById.get(sid)?.name ?? ''
    const isRange = Boolean(endMs && startOfLocalDay(endMs) > startOfLocalDay(startMs))
    const spanDays = isRange ? Math.round((startOfLocalDay(endMs!) - startOfLocalDay(startMs)) / 86_400_000) + 1 : 1
    const defaultKind: TaskKind = spanDays >= 3 ? 'halfyearly' : isRange ? 'exam' : 'homework'
    const blobDefault = isAssessmentKind(defaultKind)

    setDetailTaskId(null)
    setDayListKey(null)
    setDraft({
      startKey: dayKey(startMs),
      endKey: dayKey(isRange ? endMs! : startMs),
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

  // Finalize pointer range selection anywhere in the window
  useEffect(() => {
    if (rangeAnchor === null) return
    const finish = () => {
      const a = rangeAnchor
      const b = rangeHover ?? rangeAnchor
      const start = Math.min(a, b)
      const end = Math.max(a, b)
      setRangeAnchor(null)
      setRangeHover(null)
      openAddSheet(start, end > start ? end : undefined)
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

  const handleDayDragOver = (e: DragEvent<HTMLDivElement>, key: string) => {
    if (draggingSubRef.current || e.dataTransfer.types.includes('text/alar-subject') || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      if (dragOverKey !== key) setDragOverKey(key)
    }
  }

  const handleDayDrop = (e: DragEvent<HTMLDivElement>, cellDayMs: number) => {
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
    setRangeAnchor(cellDayMs)
    setRangeHover(cellDayMs)
  }

  const handlePillClick = (e: MouseEvent, task: Task) => {
    e.stopPropagation()
    const kind = normalizeTaskKind(task.kind)
    if (kind === 'study') {
      const ch = taskChapters(task)[0]
      onStartLearn(task.subjectId, ch)
      return
    }
    setDetailTaskId(task.id)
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

  const toggleDraftSource = (id: string) => {
    if (!draft) return
    const nextSources = draft.sourceIds.includes(id)
      ? draft.sourceIds.filter((x) => x !== id)
      : [...draft.sourceIds, id]
    updateDraft({ sourceIds: nextSources })
  }

  const submitDraft = () => {
    if (!draft || !draft.subjectId) return
    const startMs = dayKeyToMs(draft.startKey, 9)
    const endMs = draft.endKey && draft.endKey > draft.startKey ? dayKeyToMs(draft.endKey, 9) : undefined
    addCalendarTask({
      subjectId: draft.subjectId,
      title: draft.title.trim() || formatDefaultTitle(subById.get(draft.subjectId)?.name ?? 'Work', draft.kind, draft.chapters, draft.customKind),
      kind: draft.kind,
      customKind: draft.kind === 'custom' ? draft.customKind.trim() : undefined,
      due: startMs,
      endDue: endMs,
      chapters: draft.chapters,
      sourceIds: draft.sourceIds,
      blob: draft.kind === 'study' ? false : draft.blob,
    })
    setDraft(null)
    setArmedSubject(null)
  }

  // Preview how many sessions Blob will schedule for the active draft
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

  // Today panel items: overdue open + spanning today (plus recently toggled items gliding out)
  const todayItems = useMemo(() => {
    return s.tasks
      .filter((t) => {
        const spans = taskSpansDay(t, todayMs)
        const overdue = !t.done && startOfLocalDay(t.due) < todayMs
        const keepVisible = t.id in glidingDone
        if (keepVisible && (spans || startOfLocalDay(t.due) < todayMs)) return true
        return (!t.done && (spans || overdue)) || (showDoneToday && t.done && spans)
      })
      .sort((a, b) => {
        const aLate = !a.done && startOfLocalDay(a.due) < todayMs
        const bLate = !b.done && startOfLocalDay(b.due) < todayMs
        if (aLate !== bLate) return aLate ? -1 : 1
        if (a.done !== b.done) return Number(a.done) - Number(b.done)
        return a.due - b.due
      })
  }, [s.tasks, todayMs, glidingDone, showDoneToday])

  const todayDoneCount = useMemo(
    () => s.tasks.filter((t) => t.done && taskSpansDay(t, todayMs)).length,
    [s.tasks, todayMs],
  )

  const detailTask = detailTaskId ? s.tasks.find((t) => t.id === detailTaskId) ?? null : null
  const detailChildren = detailTask ? s.tasks.filter((t) => t.fromTask === detailTask.id).sort((a, b) => a.due - b.due) : []
  const dayListTasks = dayListKey ? tasksForDay(s.tasks, dayKeyToMs(dayListKey, 9)) : []

  const rangeMin = rangeAnchor !== null && rangeHover !== null ? Math.min(rangeAnchor, rangeHover) : null
  const rangeMax = rangeAnchor !== null && rangeHover !== null ? Math.max(rangeAnchor, rangeHover) : null

  return (
    <div className="cal-page">
      <header className="cal-top">
        <div className="cal-title-bar">
          <h1>My work</h1>
          <div className="cal-nav" role="group" aria-label="Change month">
            <button type="button" className="cal-nav-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <strong className="cal-month-label">{monthLabel}</strong>
            <button type="button" className="cal-nav-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
            <button type="button" className="chip cal-today-btn" onClick={goToday}>
              Today
            </button>
          </div>
        </div>

        <div className="cal-quick-wrap">
          <form
            className="cal-quick"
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
            <button className="chip on" disabled={!quickText.trim() || !s.subjects.length}>
              Add
            </button>
          </form>
          {quickPreview && (
            <div className="cal-quick-preview">
              Adds <b>{quickPreview.title}</b> to <b>{subById.get(quickPreview.subjectId)?.name ?? 'no subject'}</b>
              {quickPreview.chapter && <> · <b>{quickPreview.chapter}</b></>}, due{' '}
              <b>{new Date(quickPreview.due).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
            </div>
          )}
        </div>
      </header>

      <div className="cal-workspace">
        <aside className="cal-subjects" aria-label="Subjects to drag onto calendar">
          <div className="cal-side-head">
            <h2>Subjects</h2>
            <span>Drag onto a day, or tap a day</span>
          </div>
          <div className="cal-subject-strip">
            {s.subjects.map((sub) => {
              const color = accent(sub.color)
              const armed = armedSubject === sub.id
              return (
                <button
                  key={sub.id}
                  type="button"
                  draggable
                  data-subject-chip={sub.id}
                  className={`cal-subj-chip ${armed ? 'armed' : ''}`}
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
            {!s.subjects.length && <span className="cal-empty-note">Add a subject in My subjects first.</span>}
          </div>
        </aside>

        <section className="cal-board" aria-label={`${monthLabel} calendar`}>
          <div className="cal-weekdays" aria-hidden>
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div
            key={monthKey}
            className={`cal-grid ${monthDir === 1 ? 'slide-next' : monthDir === -1 ? 'slide-prev' : ''}`}
          >
            {cells.map((cell) => {
              const items = tasksForDay(s.tasks, cell.dayMs)
              const isToday = cell.key === todayKey
              const isDragOver = dragOverKey === cell.key
              const inRange = rangeMin !== null && rangeMax !== null && cell.dayMs >= rangeMin && cell.dayMs <= rangeMax
              const visible = items.slice(0, 3)
              const extra = items.length - visible.length

              return (
                <div
                  key={cell.key}
                  data-day={cell.key}
                  className={`cal-cell ${cell.inMonth ? '' : 'outside'} ${isToday ? 'is-today' : ''} ${isDragOver ? 'drag-over' : ''} ${inRange ? 'in-range' : ''}`}
                  onDragOver={(e) => handleDayDragOver(e, cell.key)}
                  onDragLeave={() => {
                    if (dragOverKey === cell.key) setDragOverKey(null)
                  }}
                  onDrop={(e) => handleDayDrop(e, cell.dayMs)}
                  onPointerDown={(e) => handleDayPointerDown(e, cell.dayMs)}
                  onPointerEnter={() => {
                    if (rangeAnchor !== null) setRangeHover(cell.dayMs)
                  }}
                >
                  <div className="cal-cell-head">
                    <button
                      type="button"
                      className={`cal-day-num ${isToday ? 'is-today' : ''}`}
                      onClick={() => openAddSheet(cell.dayMs)}
                      aria-label={`Add work on ${cell.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                    >
                      {cell.dayNumber}
                    </button>
                  </div>

                  <div className="cal-pills">
                    {visible.map((t) => {
                      const sub = subById.get(t.subjectId)
                      const color = accent(sub?.color ?? 'blue')
                      const kind = normalizeTaskKind(t.kind)
                      const isRange = Boolean(t.endDue && startOfLocalDay(t.endDue) > startOfLocalDay(t.due))
                      const pillLabel = kind === 'study' ? t.title.replace(/^Study:\s*/i, '') : t.title
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-task-id={t.id}
                          className={`cal-pill kind-${kind} ${t.done ? 'done' : ''} ${isRange ? 'span' : ''}`}
                          style={{ ['--pill' as string]: color }}
                          onClick={(e) => handlePillClick(e, t)}
                          title={`${t.title} (${kindLabel(kind, t.customKind)}${sub ? `, ${sub.name}` : ''})`}
                        >
                          <TypeMark kind={kind} />
                          <span className="cal-pill-text">{pillLabel}</span>
                        </button>
                      )
                    })}
                    {extra > 0 && (
                      <button
                        type="button"
                        className="cal-more"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDayListKey(cell.key)
                        }}
                      >
                        +{extra} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <aside className="cal-today" aria-label="Today">
          <div className="cal-side-head">
            <h2>Today</h2>
            {todayDoneCount > 0 && (
              <button type="button" className="cal-link-btn" onClick={() => setShowDoneToday((v) => !v)}>
                {showDoneToday ? 'Hide done' : `Show done (${todayDoneCount})`}
              </button>
            )}
          </div>

          {todayItems.length > 0 ? (
            <ul className="cal-today-list">
              {todayItems.map((t) => {
                const sub = subById.get(t.subjectId)
                const color = accent(sub?.color ?? 'blue')
                const kind = normalizeTaskKind(t.kind)
                const late = !t.done && startOfLocalDay(t.due) < todayMs
                return (
                  <li
                    key={t.id}
                    className={`cal-today-row ${t.done ? 'done' : ''} ${t.id in glidingDone ? 'gliding' : ''}`}
                  >
                    <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                    <button
                      type="button"
                      className="cal-today-body"
                      onClick={(e) => handlePillClick(e, t)}
                    >
                      <span className="cal-today-title">{t.title}</span>
                      <span className="cal-today-meta">
                        <i style={{ background: color }} />
                        <span>{sub?.name}</span>
                        <span>·</span>
                        <span className={late ? 'late' : ''}>
                          {late ? dueIn(t.due) : kind === 'study' ? 'Study' : kindLabel(kind, t.customKind)}
                        </span>
                      </span>
                    </button>
                    {kind === 'study' && !t.done && (
                      <button
                        type="button"
                        className="cal-learn-chip"
                        onClick={() => onStartLearn(t.subjectId, taskChapters(t)[0])}
                      >
                        Learn
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="cal-empty-note">Nothing due today. Drag a subject onto the calendar to add work.</p>
          )}

          {plan.length > 0 && (
            <div className="cal-plan" aria-label="Blob's plan">
              <div className="cal-plan-head">
                <b>{s.settings.blobName}'s plan</b>
                <span>From deadlines and quiz scores</span>
              </div>
              <ol>
                {plan.map((b) => {
                  const sub = subById.get(b.subjectId)
                  const task = b.taskId ? s.tasks.find((t) => t.id === b.taskId) : undefined
                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        className="cal-plan-row"
                        onClick={() => {
                          if (b.kind === 'revise' && task) {
                            const ch = taskChapters(task)[0]
                            if (ch) return onStartLearn(b.subjectId, ch)
                          }
                          onOpenSubject(b.subjectId)
                        }}
                      >
                        <i style={{ background: accent(sub?.color ?? 'blue') }} />
                        <span className="cal-plan-copy">
                          <b>{b.title}</b>
                          <span>{b.reason}</span>
                        </span>
                        <span className="cal-plan-min">{b.minutes}m</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          )}
        </aside>
      </div>

      {/* Add Work Sheet */}
      {draft && (
        <div className="cal-backdrop" onClick={() => setDraft(null)}>
          <div
            className="cal-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Add work"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cal-sheet-head">
              <div>
                <span className="label">Add work</span>
                <h2>
                  {formatDayRange(
                    dayKeyToMs(draft.startKey, 9),
                    draft.endKey > draft.startKey ? dayKeyToMs(draft.endKey, 9) : undefined,
                  )}
                </h2>
              </div>
              <button type="button" className="bp-x" onClick={() => setDraft(null)} aria-label="Close">
                <Close />
              </button>
            </div>

            <div className="cal-sheet-body">
              <div className="cal-field">
                <label className="cal-field-label">Subject</label>
                <div className="chips">
                  {s.subjects.map((sub) => {
                    const active = draft.subjectId === sub.id
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        className={`chip cal-pick-subj ${active ? 'on' : ''}`}
                        aria-pressed={active}
                        onClick={() => updateDraft({ subjectId: sub.id })}
                      >
                        <i style={{ background: accent(sub.color) }} />
                        {sub.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="cal-field">
                <label className="cal-field-label">Type</label>
                <div className="chips">
                  {TASK_TYPES.map((t) => (
                    <button
                      key={t.kind}
                      type="button"
                      className={`chip ${draft.kind === t.kind ? 'on' : ''}`}
                      aria-pressed={draft.kind === t.kind}
                      onClick={() => updateDraft({ kind: t.kind })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {draft.kind === 'custom' && (
                  <input
                    className="cal-input"
                    value={draft.customKind}
                    onChange={(e) => updateDraft({ customKind: e.target.value })}
                    placeholder="Type a name, e.g. Lab practical"
                    aria-label="Custom type name"
                  />
                )}
              </div>

              {draft.subjectId && (
                <div className="cal-field">
                  <label className="cal-field-label">What (chapters and sources)</label>
                  <div className="chips">
                    {chaptersOf(draft.subjectId, s).map((ch) => {
                      const on = draft.chapters.includes(ch)
                      return (
                        <button
                          key={ch}
                          type="button"
                          className={`chip ${on ? 'on' : ''}`}
                          aria-pressed={on}
                          onClick={() => toggleDraftChapter(ch)}
                        >
                          {ch}
                        </button>
                      )
                    })}
                    {s.sources
                      .filter((src) => src.subjectId === draft.subjectId)
                      .map((src) => {
                        const on = draft.sourceIds.includes(src.id)
                        return (
                          <button
                            key={src.id}
                            type="button"
                            className={`chip cal-src-chip ${on ? 'on' : ''}`}
                            aria-pressed={on}
                            onClick={() => toggleDraftSource(src.id)}
                          >
                            {src.title}
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}

              <div className="cal-field">
                <label className="cal-field-label" htmlFor="cal-title-input">
                  Title
                </label>
                <input
                  id="cal-title-input"
                  className="cal-input"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, title: e.target.value, titleEdited: true } : prev))
                  }
                  placeholder="e.g. Mathematics test: Quadratics"
                />
              </div>

              <div className="cal-date-row">
                <div className="cal-field">
                  <label className="cal-field-label" htmlFor="cal-start-date">
                    Date
                  </label>
                  <input
                    id="cal-start-date"
                    type="date"
                    className="cal-input"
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
                <div className="cal-field">
                  <label className="cal-field-label" htmlFor="cal-end-date">
                    Ends (optional range)
                  </label>
                  <input
                    id="cal-end-date"
                    type="date"
                    className="cal-input"
                    min={draft.startKey}
                    value={draft.endKey}
                    onChange={(e) => {
                      const v = e.target.value
                      setDraft((prev) => (prev ? { ...prev, endKey: v && v >= prev.startKey ? v : prev.startKey } : prev))
                    }}
                  />
                </div>
              </div>

              {draft.kind !== 'study' && (
                <div className={`cal-blob-toggle ${draft.blob ? 'on' : ''}`}>
                  <div className="cal-blob-copy">
                    <b>{s.settings.blobName} is on it</b>
                    <span>
                      {draft.blob
                        ? draftBlobPreviewCount > 0
                          ? `Plans ${draftBlobPreviewCount} spaced study session${draftBlobPreviewCount === 1 ? '' : 's'} before this day.`
                          : 'On this date there are no earlier days left to add sessions.'
                        : 'Turn on so Blob schedules spaced revision sessions before the deadline.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.blob}
                    aria-label={`${s.settings.blobName} is on it`}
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

            <div className="cal-sheet-foot">
              <button type="button" className="chip" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="cap blue cal-submit-btn"
                disabled={!draft.subjectId || !draft.title.trim()}
                onClick={submitDraft}
              >
                Add to calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Task Detail Sheet */}
      {detailTask && (
        <div className="cal-backdrop" onClick={() => setDetailTaskId(null)}>
          <div
            className="cal-sheet cal-detail-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={detailTask.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cal-sheet-head">
              <div className="cal-detail-title">
                <DoneButton
                  done={detailTask.done}
                  label={detailTask.title}
                  onToggle={(el) => handleToggleDone(detailTask.id, el)}
                />
                <div>
                  <span className="label">
                    {subById.get(detailTask.subjectId)?.name ?? 'Subject'} ·{' '}
                    {kindLabel(normalizeTaskKind(detailTask.kind), detailTask.customKind)}
                  </span>
                  <h2 className={detailTask.done ? 'done-text' : ''}>{detailTask.title}</h2>
                </div>
              </div>
              <button type="button" className="bp-x" onClick={() => setDetailTaskId(null)} aria-label="Close">
                <Close />
              </button>
            </div>

            <div className="cal-sheet-body">
              <div className="cal-detail-meta">
                <span>{formatDayRange(detailTask.due, detailTask.endDue)}</span>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    const sid = detailTask.subjectId
                    setDetailTaskId(null)
                    onOpenSubject(sid)
                  }}
                >
                  Open {subById.get(detailTask.subjectId)?.name ?? 'subject'}
                </button>
              </div>

              {taskChapters(detailTask).length > 0 && (
                <div className="cal-field">
                  <span className="cal-field-label">Chapters</span>
                  <div className="chips">
                    {taskChapters(detailTask).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        className="chip on"
                        onClick={() => {
                          const sid = detailTask.subjectId
                          setDetailTaskId(null)
                          onStartLearn(sid, ch)
                        }}
                      >
                        Play Learn: {ch}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {normalizeTaskKind(detailTask.kind) !== 'study' && (
                <div className={`cal-blob-toggle ${detailTask.blob ? 'on' : ''}`}>
                  <div className="cal-blob-copy">
                    <b>{s.settings.blobName} is on it</b>
                    <span>
                      {detailTask.blob
                        ? `${detailChildren.length} study session${detailChildren.length === 1 ? '' : 's'} scheduled before this day.`
                        : 'Turn on to schedule spaced study sessions before this day.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(detailTask.blob)}
                    aria-label={`${s.settings.blobName} is on it`}
                    className={`journey-hard-switch ${detailTask.blob ? 'on' : ''}`}
                    onClick={() => setTaskBlob(detailTask.id, !detailTask.blob)}
                  >
                    <span className="journey-hard-knob" />
                  </button>
                </div>
              )}

              {detailChildren.length > 0 && (
                <div className="cal-field">
                  <span className="cal-field-label">{s.settings.blobName}'s study sessions</span>
                  <ul className="cal-session-list">
                    {detailChildren.map((sess) => (
                      <li key={sess.id} className={sess.done ? 'done' : ''}>
                        <DoneButton done={sess.done} label={sess.title} onToggle={(el) => handleToggleDone(sess.id, el)} />
                        <span className="grow">
                          <b>{sess.title}</b>
                          <small>{formatDayRange(sess.due)}</small>
                        </span>
                        <button
                          type="button"
                          className="cal-learn-chip"
                          onClick={() => {
                            setDetailTaskId(null)
                            onStartLearn(sess.subjectId, taskChapters(sess)[0])
                          }}
                        >
                          Learn
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="cal-sheet-foot">
              <button
                type="button"
                className="chip cal-delete-btn"
                onClick={() => {
                  removeTask(detailTask.id)
                  setDetailTaskId(null)
                }}
              >
                Remove
              </button>
              <button type="button" className="chip on" onClick={() => setDetailTaskId(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day overflow list sheet */}
      {dayListKey && (
        <div className="cal-backdrop" onClick={() => setDayListKey(null)}>
          <div
            className="cal-sheet cal-detail-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`Items on ${dayListKey}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cal-sheet-head">
              <div>
                <span className="label">Day schedule</span>
                <h2>{formatDayRange(dayKeyToMs(dayListKey, 9))}</h2>
              </div>
              <button type="button" className="bp-x" onClick={() => setDayListKey(null)} aria-label="Close">
                <Close />
              </button>
            </div>
            <div className="cal-sheet-body">
              <ul className="cal-session-list">
                {dayListTasks.map((t) => {
                  const sub = subById.get(t.subjectId)
                  const kind = normalizeTaskKind(t.kind)
                  return (
                    <li key={t.id} className={t.done ? 'done' : ''}>
                      <DoneButton done={t.done} label={t.title} onToggle={(el) => handleToggleDone(t.id, el)} />
                      <button
                        type="button"
                        className="cal-today-body"
                        onClick={(e) => {
                          setDayListKey(null)
                          handlePillClick(e, t)
                        }}
                      >
                        <span className="cal-today-title">{t.title}</span>
                        <span className="cal-today-meta">
                          <i style={{ background: accent(sub?.color ?? 'blue') }} />
                          <span>{sub?.name}</span>
                          <span>·</span>
                          <span>{kindLabel(kind, t.customKind)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="cal-sheet-foot">
              <button
                type="button"
                className="cap blue cal-submit-btn"
                onClick={() => openAddSheet(dayKeyToMs(dayListKey, 9))}
              >
                Add item
              </button>
            </div>
          </div>
        </div>
      )}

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
