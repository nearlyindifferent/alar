import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatedLogo } from '../anim/AnimatedLogo'
import { LiquidBlob } from '../anim/LiquidBlob'
import { gradeAdvice } from '../lib/actions'
import { askAboutStudent } from '../lib/blob'
import type { BlobLook } from '../lib/blobLook'
import {
  dayKey,
  kindLabel,
  monthWeeks,
  normalizeTaskKind,
  parentNote,
  parentWeekSummary,
  partitionDayTasks,
  startOfLocalDay,
} from '../lib/calendar'
import {
  fetchParentSnapshot,
  focusWeekComparison,
  formatCodeInput,
  formatHours,
  formatNumericDate,
  formatNumericDateRange,
  formatNumericMonth,
  isSampleStudent,
  isValidParentCode,
  normalizeParentCode,
  snapshotToAppState,
  subjectImprovements,
  type ParentSnapshot,
} from '../lib/parentLink'
import { useAlar } from '../lib/store'
import { accent, accentSoft } from '../lib/theme'
import type { AppState, Task } from '../lib/types'
import '../styles/parent.css'

type Turn = { role: 'user' | 'assistant'; content: string }
type BlobMood = 'idle' | 'thinking' | 'talking' | 'happy'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

function ParentTopBar({
  rightLabel,
  onBack,
  backText,
  onChangeCode,
}: {
  rightLabel?: string
  onBack?: () => void
  backText?: string
  onChangeCode?: () => void
}) {
  return (
    <header className="parent-bar">
      <div className="parent-bar-inner">
        <div className="parent-brand">
          <AnimatedLogo size={24} play="intro" />
          <span>alar</span>
        </div>
        <div className="parent-bar-actions">
          {rightLabel && <span className="parent-bar-meta">{rightLabel}</span>}
          {onChangeCode && (
            <button type="button" className="parent-btn" onClick={onChangeCode}>
              Change code
            </button>
          )}
          {onBack && (
            <button type="button" className="parent-btn" onClick={onBack}>
              {backText ?? 'Back'}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

function ParentChat({
  state,
  studentName,
  blobName,
  note,
  look,
}: {
  state: AppState
  studentName: string
  blobName: string
  note: string
  look?: BlobLook
}) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [mood, setMood] = useState<BlobMood>('idle')
  const moodTimer = useRef<number>(0)
  const endRef = useRef<HTMLLIElement>(null)

  useEffect(() => () => window.clearTimeout(moodTimer.current), [])

  useEffect(() => {
    if (turns.length) endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [turns.length, busy])

  const ask = async (raw: string) => {
    const q = raw.trim()
    if (!q || busy) return
    window.clearTimeout(moodTimer.current)
    const history = turns
    setTurns([...history, { role: 'user', content: q }])
    setDraft('')
    setBusy(true)
    setMood('thinking')
    const reply = await askAboutStudent(q, [{ role: 'assistant', content: note }, ...history], state, note)
    setTurns((prev) => [...prev, { role: 'assistant', content: reply }])
    setBusy(false)
    setMood('talking')
    moodTimer.current = window.setTimeout(() => {
      setMood('happy')
      moodTimer.current = window.setTimeout(() => setMood('idle'), 1100)
    }, 2200)
  }

  const ideas = [
    `How is ${studentName} doing this week?`,
    'Which subject needs the most help?',
    'How can I help at home?',
  ]

  return (
    <section className="parent-section parent-chat" aria-label={`Ask ${blobName} about ${studentName}`}>
      <div className="parent-blob-stage">
        <LiquidBlob mood={mood} size={136} followPointer look={look} />
      </div>

      <ol className="parent-chat-log" aria-live="polite">
        <li className="parent-msg-blob">
          {turns.length > 0 && <span className="parent-msg-who">{blobName}</span>}
          <p>{note}</p>
        </li>
        {turns.map((t, i) => (
          <li key={i} className={t.role === 'user' ? 'parent-msg-you' : 'parent-msg-blob'}>
            <span className="parent-msg-who">{t.role === 'user' ? 'You' : blobName}</span>
            <p>{t.content}</p>
          </li>
        ))}
        {busy && (
          <li className="parent-msg-blob is-thinking">
            <span className="parent-msg-who">{blobName}</span>
            <p>Thinking...</p>
          </li>
        )}
        <li ref={endRef} aria-hidden="true" className="parent-chat-end" />
      </ol>

      {turns.length === 0 && (
        <div className="parent-ideas">
          {ideas.map((q) => (
            <button key={q} type="button" className="parent-idea" onClick={() => void ask(q)}>
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        className="parent-ask"
        onSubmit={(e) => {
          e.preventDefault()
          void ask(draft)
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Ask ${blobName} about ${studentName}`}
          aria-label={`Ask ${blobName} about ${studentName}`}
        />
        <button type="submit" disabled={busy || !draft.trim()}>
          Ask
        </button>
      </form>

      <p className="parent-fine">{blobName} answers from what is in Alar. AI can make mistakes.</p>
    </section>
  )
}

function ParentCalendar({
  tasks,
  subjects,
  nowMs,
}: {
  tasks: Task[]
  subjects: AppState['subjects']
  nowMs: number
}) {
  const today = new Date(nowMs)
  const todayKey = dayKey(nowMs)
  const [view, setView] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }))
  const [selectedDay, setSelectedDay] = useState<number | null>(null)

  const weeks = useMemo(() => monthWeeks(view.year, view.month), [view.year, view.month])
  const subById = useMemo(() => new Map(subjects.map((sub) => [sub.id, sub.name])), [subjects])

  const dayMeta = useMemo(() => {
    const map = new Map<string, { deadlines: number; study: number }>()
    for (const week of weeks) {
      for (const cell of week) {
        const part = partitionDayTasks(tasks, cell.dayMs)
        if (part.deadlines.length || part.studySessions.length) {
          map.set(cell.key, { deadlines: part.deadlines.length, study: part.studySessions.length })
        }
      }
    }
    return map
  }, [weeks, tasks])

  const monthItems = useMemo(() => {
    const monthStart = new Date(view.year, view.month, 1, 0, 0, 0, 0).getTime()
    const monthEnd = new Date(view.year, view.month + 1, 0, 23, 59, 59, 999).getTime()
    return tasks
      .filter((t) => {
        const start = startOfLocalDay(t.due)
        const end = t.endDue ? Math.max(start, startOfLocalDay(t.endDue)) : start
        return end >= monthStart && start <= monthEnd
      })
      .sort((a, b) => a.due - b.due)
  }, [tasks, view.year, view.month])

  const selectedItems = useMemo(() => {
    if (selectedDay === null) return null
    const part = partitionDayTasks(tasks, selectedDay)
    return [...part.deadlines, ...part.studySessions]
  }, [selectedDay, tasks])

  const shiftMonth = (delta: number) => {
    setSelectedDay(null)
    setView((cur) => {
      const next = new Date(cur.year, cur.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const shownItems = selectedItems ?? monthItems
  const monthLabel = formatNumericMonth(view.year, view.month)
  const monthAria = new Date(view.year, view.month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <section className="parent-section" aria-labelledby="parent-cal-h">
      <div className="parent-sec-head">
        <h2 id="parent-cal-h">Calendar</h2>
        <div className="parent-cal-nav">
          <button type="button" className="parent-cal-step" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            &lsaquo;
          </button>
          <span className="parent-cal-month" aria-label={monthAria}>
            {monthLabel}
          </span>
          <button type="button" className="parent-cal-step" onClick={() => shiftMonth(1)} aria-label="Next month">
            &rsaquo;
          </button>
        </div>
      </div>

      <div className="parent-cal-grid" role="grid" aria-label={`Calendar for ${monthAria}`}>
        <div className="parent-cal-row parent-cal-weekdays" role="row">
          {WEEKDAYS.map((w) => (
            <span key={w} role="columnheader">
              {w}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0].key} className="parent-cal-row" role="row">
            {week.map((cell) => {
              const info = dayMeta.get(cell.key)
              const isToday = cell.key === todayKey
              const isSelected = selectedDay !== null && dayKey(selectedDay) === cell.key
              const labelParts = [formatNumericDate(cell.dayMs)]
              if (info?.deadlines) labelParts.push(`${info.deadlines} deadline${info.deadlines === 1 ? '' : 's'}`)
              if (info?.study) labelParts.push(`${info.study} study session${info.study === 1 ? '' : 's'}`)
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="gridcell"
                  aria-label={labelParts.join(', ')}
                  aria-pressed={isSelected}
                  className={[
                    'parent-cal-cell',
                    cell.inMonth ? '' : 'is-out',
                    isToday ? 'is-today' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setSelectedDay((cur) => (cur !== null && dayKey(cur) === cell.key ? null : cell.dayMs))}
                >
                  <span className="parent-cal-num">{cell.dayNumber}</span>
                  <span className="parent-cal-marks" aria-hidden="true">
                    {info?.deadlines ? <i className="is-deadline" /> : null}
                    {info?.study ? <i className="is-study" /> : null}
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <div className="parent-cal-legend">
        <span>
          <i className="parent-cal-dot is-deadline" aria-hidden="true" />
          Deadline
        </span>
        <span>
          <i className="parent-cal-dot is-study" aria-hidden="true" />
          Study session
        </span>
        {selectedDay !== null && (
          <button type="button" className="parent-cal-clear" onClick={() => setSelectedDay(null)}>
            Show whole month
          </button>
        )}
      </div>

      {shownItems.length > 0 ? (
        <ul className="parent-cal-list">
          {shownItems.map((task) => {
            const kind = normalizeTaskKind(task.kind)
            const subName = subById.get(task.subjectId)
            return (
              <li key={task.id} className={task.done ? 'is-done' : ''}>
                <span className="parent-cal-date">{formatNumericDateRange(task.due, task.endDue)}</span>
                <span className="parent-cal-title">
                  {task.title}
                  {subName ? ` · ${subName}` : ''}
                </span>
                <span className="parent-cal-kind">
                  {kindLabel(kind, task.customKind)}
                  {task.done ? ' · Done' : ''}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="parent-empty">
          {selectedDay !== null
            ? `Nothing scheduled for ${formatNumericDate(selectedDay)}.`
            : `Nothing scheduled in ${monthLabel}.`}
        </p>
      )}
    </section>
  )
}

function ParentOverview({
  state,
  isSample,
  code,
  updatedAt,
  onBack,
  backText,
  onChangeCode,
}: {
  state: AppState
  isSample: boolean
  code?: string
  updatedAt?: number
  onBack?: () => void
  backText?: string
  onChangeCode?: () => void
}) {
  const [nowMs] = useState(() => Date.now())

  const summary = useMemo(() => parentWeekSummary(state, nowMs), [state, nowMs])
  const advice = useMemo(() => gradeAdvice(state), [state])
  const note = useMemo(() => parentNote(state, advice, nowMs), [state, advice, nowMs])
  const improvements = useMemo(() => subjectImprovements(state.subjects, state.marks), [state.subjects, state.marks])
  const focusCompare = useMemo(() => focusWeekComparison(state.focusLog, nowMs), [state.focusLog, nowMs])

  const studentName = state.settings.studentName.trim() || 'Student'
  const blobName = state.settings.blobName.trim() || 'Blob'
  const weekDates =
    summary.days.length >= 7 ? formatNumericDateRange(summary.days[0].dayMs, summary.days[6].dayMs) : formatNumericDate(nowMs)

  const themeStyle = useMemo(
    () => ({
      ['--accent' as string]: accent(state.settings.theme),
      ['--accent-strong' as string]: accent(state.settings.theme, 0.4),
      ['--accent-soft' as string]: accentSoft(state.settings.theme),
    }),
    [state.settings.theme],
  )

  return (
    <div className="parent-page" style={themeStyle}>
      <ParentTopBar
        rightLabel={code ? `Code ${code}` : 'Parent view'}
        onBack={onBack}
        backText={backText}
        onChangeCode={onChangeCode}
      />

      <main className="parent-main">
        <header className="parent-head">
          <h1>{studentName}</h1>
          <p className="parent-dates">{weekDates}</p>
          {(isSample || updatedAt) && (
            <p className="parent-notice">
              {isSample ? 'Showing sample student data.' : ''}
              {isSample && updatedAt ? ' ' : ''}
              {updatedAt ? `Updated ${formatNumericDate(updatedAt)}.` : ''}
            </p>
          )}
        </header>

        <ParentChat
          state={state}
          studentName={studentName}
          blobName={blobName}
          note={note}
          look={state.settings.look}
        />

        <section className="parent-section" aria-labelledby="parent-week-h">
          <h2 id="parent-week-h">This week</h2>
          <dl className="parent-week">
            <div>
              <dt>Hours studied</dt>
              <dd>{formatHours(summary.focusMinutes)}</dd>
              <p className="parent-sub">
                {summary.daysStudied} of 7 days · {summary.focusSessions}{' '}
                {summary.focusSessions === 1 ? 'session' : 'sessions'}
              </p>
            </div>
            <div>
              <dt>Work on time</dt>
              <dd>{summary.workOnTime}</dd>
              <p className={`parent-sub ${summary.workLateOrOverdue > 0 ? 'is-late' : ''}`}>
                {summary.workLateOrOverdue > 0
                  ? `${summary.workLateOrOverdue} late or overdue`
                  : 'None overdue'}
              </p>
            </div>
          </dl>
        </section>

        <section className="parent-section" aria-labelledby="parent-imp-h">
          <h2 id="parent-imp-h">Improvements</h2>
          <ul className="parent-list">
            {improvements.map((row) => (
              <li key={row.subject.id}>
                <span className="parent-list-name">{row.subject.name}</span>
                <span className={row.delta !== null && row.delta < 0 ? 'parent-list-val is-down' : 'parent-list-val'}>
                  {row.count === 0
                    ? 'No marks yet'
                    : row.count === 1
                      ? `${row.latest!.percent}% (1 mark)`
                      : `${row.first!.percent}% to ${row.latest!.percent}% (${
                          row.delta! > 0 ? `up ${row.delta}` : row.delta! < 0 ? `down ${Math.abs(row.delta!)}` : 'no change'
                        })`}
                </span>
              </li>
            ))}
            <li>
              <span className="parent-list-name">Focus</span>
              <span className="parent-list-val">{focusCompare.line.replace(/^Focus:\s*/, '')}</span>
            </li>
          </ul>
        </section>

        <ParentCalendar tasks={state.tasks} subjects={state.subjects} nowMs={nowMs} />
      </main>
    </div>
  )
}

function ParentCodeEntry({
  initialCode = '',
  error,
  onSubmit,
  onBack,
}: {
  initialCode?: string
  error?: string
  onSubmit: (code: string) => void
  onBack: () => void
}) {
  const [code, setCode] = useState(() => formatCodeInput(initialCode))
  const valid = isValidParentCode(code)

  return (
    <div className="parent-page">
      <ParentTopBar onBack={onBack} backText="Back" />
      <main className="parent-main parent-enter">
        <div className="parent-blob-stage">
          <LiquidBlob mood="idle" size={128} followPointer />
        </div>
        <h1>Parent view</h1>
        <p className="parent-enter-sub">Enter the 6-character code from the student&apos;s Profile.</p>
        <form
          className="parent-code-form"
          onSubmit={(e) => {
            e.preventDefault()
            const norm = normalizeParentCode(code)
            if (norm) onSubmit(norm)
          }}
        >
          <input
            className="parent-code-input"
            value={code}
            onChange={(e) => setCode(formatCodeInput(e.target.value))}
            placeholder="K7M-4QX"
            autoFocus
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={7}
            aria-label="Student link code"
          />
          <button type="submit" className="parent-code-go" disabled={!valid}>
            Open
          </button>
        </form>
        {error && <p className="parent-enter-err" role="alert">{error}</p>}
      </main>
    </div>
  )
}

/** Calm, all-white, read-only parent overview. Works locally (#parent) or via a linked code (#parent=CODE). */
export function Parent({
  mode = 'local',
  code,
  onBack,
  onOpenCode,
  onEnterCode,
}: {
  mode?: 'local' | 'enter' | 'code'
  code?: string
  onBack: () => void
  onOpenCode?: (code: string) => void
  onEnterCode?: () => void
}) {
  const localState = useAlar((x) => x)
  const [remote, setRemote] = useState<
    | { status: 'loading'; forCode: string }
    | { status: 'ready'; forCode: string; code: string; snapshot: ParentSnapshot }
    | { status: 'error'; forCode: string; message: string }
  >(() => ({ status: 'loading', forCode: code ?? '' }))

  useEffect(() => {
    if (mode !== 'code' || !code) return
    let active = true
    void fetchParentSnapshot(code).then((res) => {
      if (!active) return
      if (res.ok) setRemote({ status: 'ready', forCode: code, code: res.code, snapshot: res.snapshot })
      else setRemote({ status: 'error', forCode: code, message: res.message })
    })
    return () => {
      active = false
    }
  }, [mode, code])

  const openCode = (next: string) => {
    if (onOpenCode) onOpenCode(next)
    else location.hash = `parent=${next}`
  }

  const enterCode = () => {
    if (onEnterCode) onEnterCode()
    else location.hash = 'parent=enter'
  }

  if (mode === 'local') {
    return (
      <ParentOverview
        state={localState}
        isSample={isSampleStudent(localState)}
        onBack={onBack}
        backText="Back to student"
      />
    )
  }

  if (mode === 'enter') {
    return <ParentCodeEntry onSubmit={openCode} onBack={onBack} />
  }

  if (remote.status === 'loading' || remote.forCode !== (code ?? '')) {
    return (
      <div className="parent-page">
        <ParentTopBar onBack={onBack} backText="Back" />
        <main className="parent-main parent-enter">
          <div className="parent-blob-stage">
            <LiquidBlob mood="thinking" size={128} followPointer />
          </div>
          <p className="parent-enter-sub">Loading student summary...</p>
        </main>
      </div>
    )
  }

  if (remote.status === 'error') {
    return <ParentCodeEntry initialCode={code ?? ''} error={remote.message} onSubmit={openCode} onBack={onBack} />
  }

  const snapState = snapshotToAppState(remote.snapshot)
  return (
    <ParentOverview
      state={snapState}
      isSample={Boolean(remote.snapshot.isSample)}
      code={remote.code}
      updatedAt={remote.snapshot.updatedAt}
      onChangeCode={enterCode}
    />
  )
}
