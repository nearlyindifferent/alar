import { holdPosition } from '../anim/startMotion'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { tickTask } from '../anim/taskInk'
import { arrive, rearrange } from './widgetMotion'
import {
  addLocalDays,
  formatDueDayLabel,
  formatReadableTitle,
  isAssessmentKind,
  normalizeTaskKind,
  startOfLocalDay,
  upcomingDeadlines,
  weeklyFocusDays,
  type FocusDay,
  type UpcomingDeadline,
} from '../lib/calendar'
import { topicScores } from '../lib/planner'
import { setState, useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { AppState, Mark, Task } from '../lib/types'
import './widgets.css'

export type WidgetId = 'upcoming' | 'week' | 'study' | 'weak' | 'marks'

export const DEFAULT_WIDGETS: WidgetId[] = ['upcoming'] // one calm card to start; the rest are one tap away in Add widget

export interface WidgetMeta {
  id: WidgetId
  title: string
  hint: string
}

export const WIDGET_CATALOG: readonly WidgetMeta[] = [
  { id: 'upcoming', title: 'Upcoming exams', hint: 'Next tests and exams' },
  { id: 'week', title: 'This week', hint: 'Due in the next 7 days' },
  { id: 'study', title: 'Study time', hint: 'Minutes today and this week' },
  { id: 'weak', title: 'Weak spots', hint: 'Ideas Blob marked shaky' },
  { id: 'marks', title: 'Marks', hint: 'Recent grades at a glance' },
]

const VALID_IDS = new Set<WidgetId>(WIDGET_CATALOG.map((w) => w.id))
const META_BY_ID = new Map<WidgetId, WidgetMeta>(WIDGET_CATALOG.map((w) => [w.id, w]))

export function resolveWidgetIds(raw: string[] | undefined): WidgetId[] {
  if (raw === undefined) return [...DEFAULT_WIDGETS]
  const out: WidgetId[] = []
  for (const id of raw) {
    if (VALID_IDS.has(id as WidgetId) && !out.includes(id as WidgetId)) {
      out.push(id as WidgetId)
    }
  }
  return out
}

export function reorderWidgets(ids: WidgetId[], fromId: WidgetId, toId: WidgetId): WidgetId[] {
  const fromIdx = ids.indexOf(fromId)
  const toIdx = ids.indexOf(toId)
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return ids
  const next = [...ids]
  const [moved] = next.splice(fromIdx, 1)
  next.splice(toIdx, 0, moved)
  return next
}

export function toggleWidget(ids: WidgetId[], id: WidgetId): WidgetId[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

export function upcomingExams(tasks: Task[], now = Date.now(), limit = 4): UpcomingDeadline[] {
  return upcomingDeadlines(tasks, now, Math.max(tasks.length, 20))
    .filter((u) => isAssessmentKind(normalizeTaskKind(u.task.kind)))
    .slice(0, limit)
}

export function formatDaysLeftShort(daysLeft: number): string {
  if (daysLeft < 0) {
    const abs = Math.abs(daysLeft)
    return abs === 1 ? '1 day late' : `${abs} days late`
  }
  if (daysLeft === 0) return 'Today'
  if (daysLeft === 1) return '1 day'
  return `${daysLeft} days`
}

export function dueThisWeek(tasks: Task[], now = Date.now()): Task[] {
  const today = startOfLocalDay(now)
  const weekEnd = addLocalDays(today, 7, 0)
  return tasks
    .filter((t) => {
      if (normalizeTaskKind(t.kind) === 'study') return false
      const start = startOfLocalDay(t.due)
      const end = t.endDue ? Math.max(start, startOfLocalDay(t.endDue)) : start
      return end >= today && start <= weekEnd
    })
    .sort((a, b) => a.due - b.due || Number(a.done) - Number(b.done) || a.title.localeCompare(b.title))
}

export interface StudyTimeData {
  todayMinutes: number
  weekMinutes: number
  days: FocusDay[]
  maxMinutes: number
}

export function studyTimeSummary(focusLog: AppState['focusLog'] | undefined, now = Date.now()): StudyTimeData {
  const days = weeklyFocusDays(focusLog, now)
  const todayMinutes = days.find((d) => d.isToday)?.minutes ?? 0
  let weekMinutes = 0
  let maxMinutes = 0
  for (const d of days) {
    weekMinutes += d.minutes
    if (d.minutes > maxMinutes) maxMinutes = d.minutes
  }
  return { todayMinutes, weekMinutes, days, maxMinutes }
}

export interface WeakSpotItem {
  id: string
  title: string
  note: string
  subjectName: string
  subjectId: string
}

const normConcept = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function weakSpotItems(
  state: Pick<AppState, 'understanding' | 'attempts' | 'subjects'>,
  limit = 4,
): WeakSpotItem[] {
  const subjectNames = new Map(state.subjects.map((sub) => [sub.id, sub.name]))
  const out: WeakSpotItem[] = []
  const seen = new Set<string>()

  const shaky = (state.understanding ?? [])
    .filter((u) => u.state === 'shaky')
    .sort((a, b) => b.at - a.at)

  for (const u of shaky) {
    if (out.length >= limit) break
    const key = `${u.subjectId}|${normConcept(u.concept)}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      id: `u-${u.subjectId}-${u.concept}`,
      title: u.concept,
      note: u.note || 'Marked shaky by Blob',
      subjectName: subjectNames.get(u.subjectId) ?? '',
      subjectId: u.subjectId,
    })
  }

  if (out.length < limit) {
    const lowScores = topicScores(state as AppState)
      .filter((w) => w.pct < 0.7)
      .sort((a, b) => a.pct - b.pct || b.at - a.at)
    for (const w of lowScores) {
      if (out.length >= limit) break
      const key = `${w.subjectId}|${normConcept(w.topic)}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push({
        id: `q-${w.subjectId}-${w.topic}`,
        title: w.topic,
        note: `Scored ${Math.round(w.pct * 100)}% on last quiz`,
        subjectName: subjectNames.get(w.subjectId) ?? '',
        subjectId: w.subjectId,
      })
    }
  }

  return out
}

export function recentMarks(marks: Mark[] | undefined, limit = 10): Mark[] {
  return (marks ?? [])
    .filter((m) => typeof m.percent === 'number' && Number.isFinite(m.percent))
    .sort((a, b) => a.at - b.at)
    .slice(-limit)
}

export interface SparkPoint {
  x: number
  y: number
  mark: Mark
}

export function sparklinePoints(
  marks: Mark[],
  width = 200,
  height = 46,
  padX = 8,
  padY = 7,
): { points: SparkPoint[]; polyline: string } {
  if (!marks.length) return { points: [], polyline: '' }
  const values = marks.map((m) => Math.max(0, Math.min(100, m.percent)))
  let minVal = Math.min(...values)
  let maxVal = Math.max(...values)
  if (maxVal - minVal < 20) {
    const mid = (minVal + maxVal) / 2
    minVal = Math.max(0, mid - 10)
    maxVal = Math.min(100, minVal + 20)
  }
  const span = Math.max(1, maxVal - minVal)
  const innerW = Math.max(1, width - padX * 2)
  const innerH = Math.max(1, height - padY * 2)

  const points: SparkPoint[] = marks.map((mark, i) => {
    const x = marks.length === 1 ? width / 2 : padX + (i / (marks.length - 1)) * innerW
    const v = Math.max(0, Math.min(100, mark.percent))
    const y = padY + (1 - (v - minVal) / span) * innerH
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), mark }
  })

  return {
    points,
    polyline: points.map((p) => `${p.x},${p.y}`).join(' '),
  }
}

function GripIcon() {
  return (
    <svg className="widget-grip" aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
      <circle cx="3.5" cy="3" r="1.15" />
      <circle cx="8.5" cy="3" r="1.15" />
      <circle cx="3.5" cy="7" r="1.15" />
      <circle cx="8.5" cy="7" r="1.15" />
      <circle cx="3.5" cy="11" r="1.15" />
      <circle cx="8.5" cy="11" r="1.15" />
    </svg>
  )
}

const iconPaths: Record<WidgetId, string> = {
  upcoming: 'M4 5h12v12H4z M4 9h12 M7 3v4 M13 3v4',
  week: 'm3 6 1.5 1.5L7 4.5 M10 6h7 M3 13l1.5 1.5L7 11.5 M10 13h7',
  study: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M10 5.8v4.5l2.8 1.8',
  weak: 'M5 3.5h10v14l-5-3.5-5 3.5z',
  marks: 'M3 15.5h14 M5 12v-2 M10 12V7 M15 12V4',
}

function WidgetIcon({ id }: { id: WidgetId }) {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[id]} />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.2L5 8.7L9.5 3.5" />
    </svg>
  )
}

function UpcomingBody({ state, now }: { state: AppState; now: number }) {
  const exams = useMemo(() => upcomingExams(state.tasks, now, 4), [state.tasks, now])

  if (!exams.length) {
    return <p className="widget-empty">No tests or exams ahead.</p>
  }

  const [first, ...later] = exams
  const subject = state.subjects.find(s => s.id === first.task.subjectId)
  const date = new Date(first.task.due).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return (
    <>
      <div className="widget-stat" data-soon={first.urgent || undefined}>
        {first.daysLeft === 0 ? <strong className="widget-num">Today</strong> : (
          <>
            <strong className="widget-num" data-count="">{Math.abs(first.daysLeft)}</strong>
            <span className="widget-unit">
              {Math.abs(first.daysLeft) === 1 ? 'day' : 'days'} {first.daysLeft < 0 ? 'late' : 'to go'}
            </span>
          </>
        )}
      </div>
      <p className="widget-exam-title">{formatReadableTitle(first.task.title)}</p>
      <div className="widget-context">
        {subject && <><i className="widget-subject-dot" style={{ backgroundColor: accent(subject.color) }} />{subject.name}<span aria-hidden="true">·</span></>}
        {date}
      </div>
      {later.length > 0 && <ul className="widget-list widget-secondary">
        {later.map(({ task, daysLeft }) => (
          <li key={task.id} className="widget-row">
            <div className="widget-row-main">
              <span className="widget-row-title">{formatReadableTitle(task.title)}</span>
              <span className="widget-row-sub">{state.subjects.find(s => s.id === task.subjectId)?.name}</span>
            </div>
            <span className="widget-meta">{formatDaysLeftShort(daysLeft)}</span>
          </li>
        ))}
      </ul>}
    </>
  )
}

function WeekBody({ state, now }: { state: AppState; now: number }) {
  const items = useMemo(() => dueThisWeek(state.tasks, now), [state.tasks, now])
  const todayMs = startOfLocalDay(now)

  const toggleDone = (taskId: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, done: !t.done, doneAt: !t.done ? Date.now() : undefined } : t,
      ),
    }))
  }

  if (!items.length) {
    return <p className="widget-empty">Nothing due this week.</p>
  }

  const shown = items.slice(0, 5)
  const extra = items.length - shown.length
  const open = items.filter(task => !task.done).length

  return (
    <div className="widget-week">
      <div className="widget-stat">
        <strong className="widget-num" data-count="">{open}</strong>
        <span className="widget-unit">{open === 1 ? 'task' : 'tasks'} left</span>
      </div>
      <div className="widget-progress" role="img" aria-label={`${items.length - open} of ${items.length} done`}>
        {items.map((t) => <i key={t.id} className={t.done ? 'on' : ''} />)}
      </div>
      <ul className="widget-list">
        {shown.map((t) => (
          <li key={t.id} className={`widget-row widget-week-row${t.done ? ' is-done' : ''}`}>
            <button
              type="button"
              className={`widget-check${t.done ? ' on' : ''}`}
              aria-pressed={t.done}
              aria-label={t.done ? `Mark ${t.title} not done` : `Mark ${t.title} done`}
              onClick={e => tickTask(e.currentTarget, () => toggleDone(t.id))}
            >
              <CheckIcon />
            </button>
            <span className="widget-row-title"><span className="task-ink">{formatReadableTitle(t.title)}</span></span>
            <span className="widget-meta">{formatDueDayLabel(t.due, todayMs)}</span>
          </li>
        ))}
      </ul>
      {extra > 0 && <p className="widget-foot">+<span data-count="">{extra}</span> more this week</p>}
    </div>
  )
}

function StudyBody({ state, now }: { state: AppState; now: number }) {
  const data = useMemo(() => studyTimeSummary(state.focusLog, now), [state.focusLog, now])

  if (!data.weekMinutes) return <p className="widget-empty">No study time logged this week.</p>

  return (
    <div className="widget-study">
      <div className="widget-stat">
        <strong className="widget-num" data-count="">{data.todayMinutes}</strong>
        <span className="widget-unit">min today</span>
      </div>
      <p className="widget-caption">{data.weekMinutes} min this week</p>
      <div className="widget-bars" role="img" aria-label={data.days.map(d => `${d.label}: ${d.minutes} minutes`).join(', ')}>
        {data.days.map((day) => {
          const pct = day.minutes / data.maxMinutes * 100
          return (
            <div key={day.key} className={`widget-bar-col${day.isToday ? ' is-today' : ''}`} title={`${day.label}: ${day.minutes} min`}>
              <div className="widget-bar-track">
                {pct > 0 && <span className="widget-bar-fill" style={{ height: `${pct}%` }} />}
              </div>
              <span className="widget-bar-day">{day.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WeakBody({ state }: { state: AppState }) {
  const items = useMemo(() => weakSpotItems(state, 4), [state.understanding, state.attempts, state.subjects])

  if (!items.length) {
    return <p className="widget-empty">No weak spots yet.</p>
  }

  return (
    <ul className="widget-list widget-topics">
      {items.map((item) => (
        <li key={item.id} className="widget-weak-row">
          {/* a weak spot is one tap from practising it: Learn opens in that subject */}
          <button type="button" className="widget-weak-go" onClick={() => window.dispatchEvent(new CustomEvent('alar:learn', { detail: { subjectId: item.subjectId } }))}
            title={`Practise ${item.title} in Learn`}>
            <span className="widget-weak-top">
              <span className="widget-row-title">{item.title}</span>
              {item.subjectName && <span className="widget-meta">{item.subjectName}</span>}
            </span>
            <span className="widget-weak-note">{item.note}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function MarksBody({ state }: { state: AppState }) {
  const list = useMemo(() => recentMarks(state.marks, 10), [state.marks])
  const subjectNames = useMemo(() => new Map(state.subjects.map((sub) => [sub.id, sub.name])), [state.subjects])
  const spark = useMemo(() => sparklinePoints(list, 220, 48, 8, 8), [list])

  if (!list.length) {
    return <p className="widget-empty">No marks recorded yet.</p>
  }

  const latest = list[list.length - 1]
  const latestSub = subjectNames.get(latest.subjectId)

  return (
    <div className="widget-marks">
      <div className="widget-stat">
        <strong className="widget-num"><span data-count="">{Math.round(latest.percent)}</span><small>%</small></strong>
        <span className="widget-unit">latest mark</span>
      </div>
      <p className="widget-caption">{[latest.label, latestSub].filter(Boolean).join(' · ')}</p>
      <svg
        className="widget-spark"
        role="img"
        aria-label={`Recent marks, oldest first: ${list.map(m => Math.round(m.percent) + '%').join(', ')}`}
      >
        <line x1="0" y1="95%" x2="100%" y2="95%" className="widget-spark-axis" />
        {spark.points.length > 1 && (
          <svg viewBox="0 0 220 48" width="100%" height="100%" preserveAspectRatio="none">
            <polyline points={spark.polyline} className="widget-spark-line" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {spark.points.map((pt, idx) => (
          <circle
            key={pt.mark.id}
            cx={`${pt.x / 220 * 100}%`}
            cy={`${pt.y / 48 * 100}%`}
            r={idx === spark.points.length - 1 ? 3.2 : 2.2}
            className={idx === spark.points.length - 1 ? 'widget-spark-dot is-last' : 'widget-spark-dot'}
          >
            <title>{`${pt.mark.label}: ${Math.round(pt.mark.percent)}%`}</title>
          </circle>
        ))}
      </svg>
      {list.length > 1 && <div className="widget-chart-dates">
        {[list[0], latest].map(mark => (
          <span key={mark.id}>{new Date(mark.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
        ))}
      </div>}
    </div>
  )
}

interface DragState {
  id: WidgetId
  overId: WidgetId
}

interface PendingDrag {
  id: WidgetId
  pointerId: number
  startX: number
  startY: number
  originRect: DOMRect
  active: boolean
  overId: WidgetId
}

export function Widgets() {
  const state = useAlar((s) => s)
  const activeIds = useMemo(() => resolveWidgetIds(state.widgets), [state.widgets])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [drag, setDrag] = useState<DragState | null>(null)
  const pickerId = useId()
  const rowRef = useRef<HTMLElement>(null)
  const pickerWrapRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<WidgetId, HTMLElement>>(new Map())
  const pendingRef = useRef<PendingDrag | null>(null)
  const activeIdsRef = useRef(activeIds)
  activeIdsRef.current = activeIds
  useLayoutEffect(() => {
    // On a fresh load the application applies data-calm after layout.
    if (!state.settings.a11y?.calm) return arrive(rowRef.current!)
  }, [])

  const now = Date.now()

  const wide = new Set(state.widgetWide ?? [])
  const toggleWide = (id: WidgetId) => rearrange(rowRef.current!, () => setState((s) => {
    const list = s.widgetWide ?? []
    return { ...s, widgetWide: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] }
  }))
  const saveIds = (next: WidgetId[]) => {
    setState((s) => ({ ...s, widgets: next }))
  }

  const onToggle = (id: WidgetId, picker?: HTMLElement) => {
    rearrange(rowRef.current!, () => saveIds(toggleWidget(activeIds, id)), picker)
  }

  // Keep the landing slot visible when there's space above the button.
  useLayoutEffect(() => {
    const wrap = pickerWrapRef.current
    const menu = wrap?.querySelector<HTMLElement>('.widgets-picker')
    if (!wrap || !menu) return
    const top = wrap.closest('.subjects')?.getBoundingClientRect().top ?? 0
    const room = wrap.getBoundingClientRect().top - top
    menu.classList.toggle('above', room > menu.getBoundingClientRect().height + 12)
  }, [pickerOpen])

  // Close picker on outside click or Escape
  useEffect(() => {
    if (!pickerOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [pickerOpen])

  const findTargetId = (clientX: number, clientY: number, draggingId: WidgetId, originRect: DOMRect, slots: Map<WidgetId, DOMRect>): WidgetId => {
    // Check other cards first for exact hit
    let closestId: WidgetId | null = null
    let closestDist = 28

    for (const id of activeIdsRef.current) {
      if (id === draggingId) continue
      const r = slots.get(id)
      if (!r) continue
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return id
      }
      const dx = Math.max(r.left - clientX, 0, clientX - r.right)
      const dy = Math.max(r.top - clientY, 0, clientY - r.bottom)
      const dist = Math.hypot(dx, dy)
      if (dist < closestDist) {
        closestDist = dist
        closestId = id
      }
    }

    if (
      clientX >= originRect.left &&
      clientX <= originRect.right &&
      clientY >= originRect.top &&
      clientY <= originRect.bottom
    ) {
      return draggingId
    }

    return closestId ?? draggingId
  }

  const beginPointerDrag = (id: WidgetId, e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const target = e.target as HTMLElement | null
    if (target?.closest('button, input, a')) return
    const cardEl = cardRefs.current.get(id)
    const row = rowRef.current
    if (!cardEl || !row) return

    // Hit-test the original slots even while their occupants slide aside.
    const slots = new Map(Array.from(cardRefs.current, ([key, el]) => [key, el.getBoundingClientRect()]))
    const originRect = cardEl.getBoundingClientRect()
    const unit = row.offsetWidth / row.getBoundingClientRect().width
    let slot = originRect
    pendingRef.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originRect,
      active: false,
      overId: id,
    }

    const onMove = (ev: PointerEvent) => {
      const p = pendingRef.current
      if (!p || ev.pointerId !== p.pointerId) return
      const dx = ev.clientX - p.startX
      const dy = ev.clientY - p.startY
      const pickup = !p.active
      if (pickup) {
        if (Math.hypot(dx, dy) < 6) return
        p.active = true
        document.body.classList.add('widgets-dragging')
      }
      const overId = findTargetId(ev.clientX, ev.clientY, p.id, p.originRect, slots)
      if (pickup || overId !== p.overId) {
        p.overId = overId
        rearrange(row, () => setDrag({ id: p.id, overId }))
        cardEl.style.translate = ''
        slot = cardEl.getBoundingClientRect()
      }
      cardEl.style.translate = `${(dx + originRect.left - slot.left) * unit}px ${(dy + originRect.top - slot.top) * unit}px`
    }

    const finish = (ev: PointerEvent, commit: boolean) => {
      const p = pendingRef.current
      if (!p || ev.pointerId !== p.pointerId) return
      pendingRef.current = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      document.body.classList.remove('widgets-dragging')
      if (p.active) rearrange(row, () => {
        cardEl.style.translate = ''
        if (commit && p.overId !== p.id) saveIds(reorderWidgets(activeIdsRef.current, p.id, p.overId))
        setDrag(null)
      })
    }

    const onUp = (ev: PointerEvent) => finish(ev, true)
    const onCancel = (ev: PointerEvent) => finish(ev, false)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
  }

  const onHandleKeyDown = (id: WidgetId, e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = activeIds.indexOf(id)
    if (idx === -1) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      if (idx > 0) {
        e.preventDefault()
        rearrange(rowRef.current!, () => saveIds(reorderWidgets(activeIds, id, activeIds[idx - 1])))
      }
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (idx < activeIds.length - 1) {
        e.preventDefault()
        rearrange(rowRef.current!, () => saveIds(reorderWidgets(activeIds, id, activeIds[idx + 1])))
      }
    }
  }

  const shownIds = drag ? reorderWidgets(activeIds, drag.id, drag.overId) : activeIds
  const gridClass =
    activeIds.length === 1
      ? 'widgets-grid widgets-grid-1'
      : activeIds.length === 2
        ? 'widgets-grid widgets-grid-2'
        : 'widgets-grid'

  return (
    <section onPointerDownCapture={holdPosition} ref={rowRef} className="widgets" aria-label="Widgets">
      <div className="widgets-bar">
        <h2 className="widgets-heading">At a glance</h2>
        <div className="widgets-picker-wrap" ref={pickerWrapRef}>
          <button
            type="button"
            className="widgets-add-btn"
            aria-expanded={pickerOpen}
            aria-controls={pickerId}
            onClick={() => setPickerOpen((open) => !open)}
          >
            <span aria-hidden="true">+</span> Add widget
          </button>
          {pickerOpen && (
            <div id={pickerId} className="widgets-picker" role="dialog" aria-label="Choose widgets">
              {WIDGET_CATALOG.map((w) => {
                const on = activeIds.includes(w.id)
                return (
                  <button
                    key={w.id}
                    type="button"
                    className={`widgets-pick-item${on ? ' is-on' : ''}`}
                    aria-pressed={on}
                    onClick={e => onToggle(w.id, e.currentTarget)}
                  >
                    <WidgetIcon id={w.id} />
                    <span className="widgets-pick-text">
                      <strong>{w.title}</strong>
                      <span>{w.hint}</span>
                    </span>
                    <span className="widgets-pick-state">{on ? 'Added' : 'Add'}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {activeIds.length > 0 ? (
        <div className={gridClass}>
          {shownIds.map((id) => {
            const meta = META_BY_ID.get(id)
            if (!meta) return null
            const isDragging = drag?.id === id
            return (
              <article
                key={id}
                data-widget-id={id}
                ref={(el) => {
                  if (el) cardRefs.current.set(id, el)
                  else cardRefs.current.delete(id)
                }}
                className={`widget-card${isDragging ? ' is-dragging' : ''}${wide.has(id) ? ' is-wide' : ''}`}
              >
                <header
                  className="widget-head"
                  onPointerDown={(e) => beginPointerDrag(id, e)}
                >
                  <div
                    className="widget-drag"
                    tabIndex={0}
                    role="button"
                    aria-label={`Reorder ${meta.title}. Use arrow keys or drag to move.`}
                    onKeyDown={(e) => onHandleKeyDown(id, e)}
                  >
                    <WidgetIcon id={id} />
                    <h3 className="widget-title">{meta.title}</h3>
                    <GripIcon />
                  </div>
                  <button
                    type="button"
                    className="widget-remove widget-size"
                    aria-label={wide.has(id) ? `Make ${meta.title} smaller` : `Make ${meta.title} wider`}
                    title={wide.has(id) ? 'Smaller' : 'Wider'}
                    onClick={() => toggleWide(id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={wide.has(id) ? 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7' : 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'} />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="widget-remove"
                    aria-label={`Remove ${meta.title}`}
                    onClick={() => onToggle(id)}
                  >
                    <CloseIcon />
                  </button>
                </header>
                <div className="widget-body">
                  {id === 'upcoming' && <UpcomingBody state={state} now={now} />}
                  {id === 'week' && <WeekBody state={state} now={now} />}
                  {id === 'study' && <StudyBody state={state} now={now} />}
                  {id === 'weak' && <WeakBody state={state} />}
                  {id === 'marks' && <MarksBody state={state} />}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="widgets-none">No widgets shown. Use Add widget to pick what you want here.</p>
      )}
    </section>
  )
}
