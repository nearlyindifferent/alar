import { useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { grade, gradeAdvice, predict } from '../lib/actions'
import {
  formatDayRange,
  kindLabel,
  normalizeTaskKind,
  parentNote,
  parentWeekSummary,
  upcomingDeadlines,
  type FocusDay,
} from '../lib/calendar'
import { askAboutStudent } from '../lib/blob'
import { getState, useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { Mark, Subject } from '../lib/types'
import '../styles/parent.css'

function ArrowLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  )
}

function TrendArrow({ direction }: { direction: 'up' | 'down' | 'flat' }) {
  const label = direction === 'up' ? 'Trending up' : direction === 'down' ? 'Trending down' : 'Steady'
  return (
    <span className={`parent-trend trend-${direction}`} aria-label={label} title={label}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {direction === 'up' && <path d="M7 17L17 7M9 7h8v8" />}
        {direction === 'down' && <path d="M7 7l10 10M17 9v8H9" />}
        {direction === 'flat' && <path d="M5 12h14M13 6l6 6-6 6" />}
      </svg>
    </span>
  )
}

function formatWeekSpan(days: FocusDay[]): string {
  if (days.length < 7) return ''
  const start = new Date(days[0].dayMs)
  const end = new Date(days[6].dayMs)
  const startStr = start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  const endStr = end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  return `Week of ${startStr} – ${endStr}`
}

function FocusWeekChart({ days }: { days: FocusDay[] }) {
  const maxMinutes = Math.max(60, ...days.map((d) => d.minutes))

  return (
    <div className="parent-chart-wrap" role="list" aria-label="Focus minutes per day, Monday to Sunday">
      {days.map((day, index) => {
        const hasFocus = day.minutes > 0
        const pct = hasFocus ? Math.max(8, Math.round((day.minutes / maxMinutes) * 84)) : 0
        const sessionText =
          day.sessions === 0 ? 'No sessions' : day.sessions === 1 ? '1 session' : `${day.sessions} sessions`
        const tooltipText = `${day.minutes} min · ${sessionText}`
        const alignClass = index === 0 ? 'align-left' : index === days.length - 1 ? 'align-right' : ''

        return (
          <div
            key={day.key}
            role="listitem"
            tabIndex={0}
            className={`parent-bar-col ${day.isToday ? 'is-today' : ''} ${hasFocus ? 'has-focus' : 'is-empty'} ${alignClass}`}
            aria-label={`${day.fullLabel}${day.isToday ? ' (today)' : ''}: ${day.minutes} minutes, ${sessionText}`}
          >
            <div className="parent-bar-tooltip" role="tooltip">
              <strong>{day.label}</strong>
              <span>{tooltipText}</span>
            </div>

            <div className="parent-bar-stage">
              <div className="parent-bar-track">
                {hasFocus ? (
                  <>
                    <span className="parent-bar-val" aria-hidden>{day.minutes}m</span>
                    <div className="parent-bar-fill" style={{ height: `${pct}%` }} />
                  </>
                ) : (
                  <div className="parent-bar-baseline" />
                )}
              </div>
            </div>

            <div className="parent-bar-axis">
              <span className="parent-bar-day">{day.label}</span>
              {day.isToday && <span className="parent-today-dot" aria-label="Today" title="Today" />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Compact read-only grade sparkline matching Profile's GradeChart idea. */
function CompactGradeChart({ marks, next }: { marks: Mark[]; next: number }) {
  const W = 280
  const H = 96
  const L = 30
  const R = 52
  const T = 14
  const B = 18
  const all = [...marks.map((m) => m.percent), next]
  const lo = Math.max(0, Math.floor((Math.min(...all) - 10) / 10) * 10)
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, all.length - 1)
  const y = (p: number) => T + ((100 - p) * (H - T - B)) / Math.max(10, 100 - lo)
  const bands = [90, 80, 70, 60, 50, 40].filter((b) => b > lo)
  const last = marks.length - 1

  return (
    <svg
      className="parent-grade-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Marks: ${marks.map((m) => `${m.label} ${m.percent}%`).join(', ')}. Predicted next: about ${next}%, grade ${grade(next)}.`}
    >
      {bands.map((b) => (
        <g key={b} className="parent-grade-band">
          <line x1={L} x2={W - R + 16} y1={y(b)} y2={y(b)} />
          <text x={L - 8} y={y(b) + 3}>{grade(b)}</text>
        </g>
      ))}
      <path d={marks.map((m, i) => `${i ? 'L' : 'M'}${x(i)},${y(m.percent)}`).join(' ')} className="parent-grade-line" />
      <path d={`M${x(last)},${y(marks[last].percent)} L${x(last + 1)},${y(next)}`} className="parent-grade-line guess" />
      {marks.map((m, i) => (
        <g key={m.id}>
          <circle cx={x(i)} cy={y(m.percent)} r={3.8} className="parent-grade-dot" />
          <circle cx={x(i)} cy={y(m.percent)} r={11} className="parent-grade-hit">
            <title>{`${m.label}: ${m.percent}% (${grade(m.percent)})`}</title>
          </circle>
          <text x={x(i)} y={H - 4} className="parent-grade-x">{m.label.slice(0, 9)}</text>
        </g>
      ))}
      <circle cx={x(last + 1)} cy={y(next)} r={3.8} className="parent-grade-dot guess" />
      <circle cx={x(last + 1)} cy={y(next)} r={11} className="parent-grade-hit">
        <title>{`Predicted next: about ${next}% (${grade(next)})`}</title>
      </circle>
      <text x={x(last + 1) + 8} y={y(next) + 3.5} className="parent-grade-val">{`~${next}%`}</text>
      <text x={x(last + 1)} y={H - 4} className="parent-grade-x">Next</text>
    </svg>
  )
}

function SubjectGradeCard({ subject, marks }: { subject: Subject; marks: Mark[] }) {
  const sorted = useMemo(() => [...marks].sort((a, b) => a.at - b.at), [marks])
  const color = accent(subject.color)
  const latest = sorted[sorted.length - 1]
  const next = predict(sorted.map((m) => m.percent))

  let trend: 'up' | 'down' | 'flat' = 'flat'
  if (latest && next !== null) {
    if (next > latest.percent) trend = 'up'
    else if (next < latest.percent) trend = 'down'
  }

  return (
    <article
      className={`parent-grade-card ${latest ? '' : 'is-empty'}`}
      style={{ ['--sub' as string]: color }}
    >
      <div className="parent-grade-head">
        <h3>
          <i className="parent-sub-dot" style={{ background: color }} aria-hidden />
          <span>{subject.name}</span>
        </h3>
        {latest && next !== null ? (
          <div className="parent-grade-summary">
            <div className="parent-grade-stat">
              <span className="parent-grade-kicker">Latest</span>
              <span className="parent-grade-num">
                <strong>{latest.percent}%</strong>
                <em>{grade(latest.percent)}</em>
              </span>
            </div>
            <TrendArrow direction={trend} />
            <div className="parent-grade-stat is-next">
              <span className="parent-grade-kicker">Next</span>
              <span className="parent-grade-num">
                <strong>~{next}%</strong>
                <em>{grade(next)}</em>
              </span>
            </div>
          </div>
        ) : (
          <span className="parent-grade-none">No marks recorded yet</span>
        )}
      </div>

      {latest && next !== null && <CompactGradeChart marks={sorted} next={next} />}
    </article>
  )
}

type Turn = { role: 'user' | 'assistant'; content: string }

/** The parent talks to Blob about the student. Blob answers only from what Alar holds; nothing here changes the student's data. */
function ParentChat({ studentName, blobName, note }: { studentName: string; blobName: string; note: string }) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLLIElement>(null)
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [turns.length, busy])
  const ask = async (q: string) => {
    q = q.trim()
    if (!q || busy) return
    const history = turns
    setTurns([...history, { role: 'user', content: q }])
    setDraft('')
    setBusy(true)
    const reply = await askAboutStudent(q, [{ role: 'assistant', content: note }, ...history], getState(), note)
    setTurns((t) => [...t, { role: 'assistant', content: reply }])
    setBusy(false)
  }
  const ideas = [`How is ${studentName} doing this week?`, 'Which subject needs the most help?', 'How can I help at home?']
  return (
    <section className="parent-section" aria-labelledby="parent-chat-h">
      <div className="parent-note-card parent-chat">
        <div className="parent-chat-head">
          <div className="parent-note-blob" aria-hidden>
            <LiquidBlob mood={busy ? 'thinking' : 'idle'} size={48} compact followPointer={false} />
          </div>
          <h2 id="parent-chat-h">Ask {blobName} about {studentName}</h2>
        </div>
        <ol className="parent-chat-log" aria-live="polite">
          <li className="from-blob">{note}</li>
          {turns.map((t, i) => <li key={i} className={t.role === 'user' ? 'from-you' : 'from-blob'}>{t.content}</li>)}
          {busy && <li className="from-blob is-thinking">Thinking</li>}
          <li ref={end} aria-hidden className="parent-chat-end" />
        </ol>
        {!turns.length && (
          <div className="parent-chat-ideas">
            {ideas.map((q) => <button key={q} type="button" onClick={() => void ask(q)}>{q}</button>)}
          </div>
        )}
        <form className="parent-chat-ask" onSubmit={(e) => { e.preventDefault(); void ask(draft) }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Ask anything about ${studentName}'s studies`} aria-label={`Ask ${blobName} about ${studentName}`} />
          <button type="submit" disabled={busy || !draft.trim()}>Ask</button>
        </form>
        <p className="parent-chat-fine">{blobName} answers from what is in Alar. AI can make mistakes.</p>
      </div>
    </section>
  )
}

/** Calm, read-only parent overview reached via #parent. No data-modifying controls exist on this page. */
export function Parent({ onBack }: { onBack: () => void }) {
  const s = useAlar((x) => x)
  const [nowMs] = useState(() => Date.now())

  const summary = useMemo(() => parentWeekSummary(s, nowMs), [s, nowMs])
  const upcoming = useMemo(() => upcomingDeadlines(s.tasks, nowMs, 5), [s.tasks, nowMs])
  const advice = useMemo(() => gradeAdvice(s), [s])
  const note = useMemo(() => parentNote(s, advice, nowMs), [s, advice, nowMs])

  const subById = useMemo(() => new Map(s.subjects.map((sub) => [sub.id, sub])), [s.subjects])
  const marksBySubject = useMemo(() => {
    const map = new Map<string, Mark[]>()
    for (const m of s.marks) {
      const list = map.get(m.subjectId)
      if (list) list.push(m)
      else map.set(m.subjectId, [m])
    }
    return map
  }, [s.marks])

  const studentName = s.settings.studentName.trim() || 'Student'
  const blobName = s.settings.blobName.trim() || 'Blob'
  const weekSpan = useMemo(() => formatWeekSpan(summary.days), [summary.days])
  const sessionLabel =
    summary.focusSessions === 1 ? '1 session' : `${summary.focusSessions} sessions`

  return (
    <div className="parent-page">
      <div className="parent-banner" role="region" aria-label="Parent view status">
        <div className="parent-banner-inner">
          <div className="parent-banner-label">
            <span className="parent-banner-dot" aria-hidden />
            <span>Parent view · read only</span>
          </div>
          <button type="button" className="parent-back-btn" onClick={onBack}>
            <ArrowLeftIcon />
            <span>Back to student</span>
          </button>
        </div>
      </div>

      <main className="parent-main">
        <header className="parent-header">
          <h1>{studentName}</h1>
          <p className="parent-week-span">{weekSpan}</p>
        </header>

        <ParentChat studentName={studentName} blobName={blobName} note={note} />

        {/* 1. This week at a glance */}
        <section className="parent-section" aria-labelledby="parent-glance-h">
          <div className="parent-section-head">
            <h2 id="parent-glance-h">This week at a glance</h2>
          </div>
          <dl className="parent-glance">
            <div className="parent-stat-card">
              <dt>Focus minutes</dt>
              <dd>
                <strong>{summary.focusMinutes}</strong>
                <span>min</span>
              </dd>
              <p className="parent-stat-sub">Since Monday</p>
            </div>
            <div className="parent-stat-card">
              <dt>Days studied</dt>
              <dd>
                <strong>{summary.daysStudied}</strong>
                <span>/ 7</span>
              </dd>
              <p className="parent-stat-sub">This week</p>
            </div>
            <div className="parent-stat-card">
              <dt>Work done on time</dt>
              <dd>
                <strong>{summary.workOnTime}</strong>
              </dd>
              <p className="parent-stat-sub">Completed on schedule</p>
            </div>
            <div className={`parent-stat-card ${summary.workLateOrOverdue > 0 ? 'is-alert' : ''}`}>
              <dt>Work late or overdue</dt>
              <dd>
                <strong>{summary.workLateOrOverdue}</strong>
              </dd>
              <p className="parent-stat-sub">
                {summary.workLateOrOverdue > 0 ? 'Needs attention' : 'All caught up'}
              </p>
            </div>
          </dl>
        </section>

        {/* 2. Focus this week */}
        <section className="parent-section" aria-labelledby="parent-focus-h">
          <div className="parent-panel">
            <div className="parent-section-head">
              <h2 id="parent-focus-h">Focus this week</h2>
              <span className="parent-section-meta">
                {summary.focusMinutes > 0
                  ? `${summary.focusMinutes} min · ${sessionLabel}`
                  : 'No focus sessions yet'}
              </span>
            </div>
            <FocusWeekChart days={summary.days} />
          </div>
        </section>

        {/* 3. Coming up */}
        <section className="parent-section" aria-labelledby="parent-upcoming-h">
          <div className="parent-panel">
            <div className="parent-section-head">
              <h2 id="parent-upcoming-h">Coming up</h2>
              <span className="parent-section-meta">
                {upcoming.length === 1 ? '1 deadline' : `${upcoming.length} deadlines`}
              </span>
            </div>
            {upcoming.length > 0 ? (
              <ul className="parent-up-list">
                {upcoming.map((item) => {
                  const sub = subById.get(item.task.subjectId)
                  const color = accent(sub?.color ?? 'blue')
                  const kind = normalizeTaskKind(item.task.kind)
                  return (
                    <li key={item.task.id} className="parent-up-row">
                      <span
                        className={`parent-up-days ${item.daysLeft < 0 ? 'late' : item.urgent ? 'urgent' : ''}`}
                      >
                        {item.badge}
                      </span>
                      <div className="parent-up-copy">
                        <b>{item.task.title}</b>
                        <span className="parent-up-meta">
                          <span className="parent-subj-inline">
                            <i className="parent-sub-dot" style={{ background: color }} aria-hidden />
                            <span>{sub?.name ?? 'Subject'}</span>
                          </span>
                          <span className="parent-sep" aria-hidden>·</span>
                          <span>{formatDayRange(item.task.due, item.task.endDue)}</span>
                          <span className="parent-sep" aria-hidden>·</span>
                          <span className={item.daysLeft < 0 ? 'is-late' : ''}>{item.phrase}</span>
                        </span>
                      </div>
                      <span className={`parent-kind-pill kind-${kind}`}>
                        {kindLabel(kind, item.task.customKind)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="parent-empty-note">No upcoming deadlines on the calendar.</p>
            )}
          </div>
        </section>

        {/* 4. Grades */}
        <section className="parent-section" aria-labelledby="parent-grades-h">
          <div className="parent-section-head">
            <h2 id="parent-grades-h">Grades</h2>
          </div>
          {s.subjects.length > 0 ? (
            <>
              <div className="parent-grades-grid">
                {s.subjects.map((sub) => (
                  <SubjectGradeCard key={sub.id} subject={sub} marks={marksBySubject.get(sub.id) ?? []} />
                ))}
              </div>
              <p className="parent-footnote">
                Predicted marks follow the trend of the last three results — an estimate, not a guarantee.
              </p>
            </>
          ) : (
            <div className="parent-panel">
              <p className="parent-empty-note">No subjects have been added yet.</p>
            </div>
          )}
        </section>

      </main>
    </div>
  )
}
