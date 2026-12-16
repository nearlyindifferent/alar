import { useEffect, useMemo, useRef, useState } from 'react'
import { addTask, parseTask, toggleTask } from '../lib/actions'
import { makePlan } from '../lib/planner'
import { useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import '../styles/game.css'
import { dueIn } from './SubjectPage'

const DAY = 86_400_000
const XP_FLASH_MS = 1400
const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0)

/** My work: every subject's homework and tests in one list, with Blob's plan for what to do first. */
export function Work({ onOpenSubject }: { onOpenSubject: (id: string) => void }) {
  const s = useAlar((x) => x)
  const [text, setText] = useState('')
  const [showDone, setShowDone] = useState(false)
  const [justDone, setJustDone] = useState<Record<string, number>>({})
  const timers = useRef<Record<string, number>>({})
  const plan = useMemo(() => makePlan(s, Date.now()).slice(0, 3), [s])
  const preview = text.trim() ? parseTask(text, s) : null
  const sub = (id: string) => s.subjects.find((x) => x.id === id)
  const totalXp = typeof s.xp === 'number' ? s.xp : 0

  useEffect(
    () => () => {
      for (const id of Object.values(timers.current)) window.clearTimeout(id)
    },
    [],
  )

  const handleToggle = (id: string) => {
    const res = toggleTask(id)
    if (!res) return
    if (timers.current[id]) {
      window.clearTimeout(timers.current[id])
      delete timers.current[id]
    }
    if (res.done && res.xpDelta > 0) {
      setJustDone((prev) => ({ ...prev, [id]: res.xpDelta }))
      timers.current[id] = window.setTimeout(() => {
        delete timers.current[id]
        setJustDone((prev) => {
          const next = { ...prev }
          delete next[id]
          return next
        })
      }, XP_FLASH_MS)
    } else {
      setJustDone((prev) => {
        if (!(id in prev)) return prev
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  const today = startOfDay(Date.now())
  const open = s.tasks.filter((t) => !t.done || t.id in justDone).sort((a, b) => a.due - b.due)
  const groups: [string, typeof open][] = [
    ['Overdue', open.filter((t) => startOfDay(t.due) < today)],
    ['Today', open.filter((t) => startOfDay(t.due) === today)],
    ['This week', open.filter((t) => startOfDay(t.due) > today && t.due < today + 7 * DAY)],
    ['Later', open.filter((t) => t.due >= today + 7 * DAY)],
  ]
  const doneCount = s.tasks.filter((t) => t.done).length
  const done = s.tasks.filter((t) => t.done && !(t.id in justDone)).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))

  return (
    <div className="work">
      <div className="work-head">
        <h1>My work</h1>
        <span className="journey-pill">{totalXp} XP</span>
      </div>

      {plan.length > 0 && (
        <section className="work-plan" aria-label="Blob's plan">
          <div className="work-plan-head"><b>{s.settings.blobName}'s plan for today</b><span>Worked out from your deadlines and quiz scores</span></div>
          <ol>
            {plan.map((b) => (
              <li key={b.id}>
                <i style={{ background: accent(sub(b.subjectId)?.color ?? 'blue') }} />
                <span className="grow"><b>{b.title}</b><span>{b.reason}</span></span>
                <span className="work-min">{b.minutes} min</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <form className="work-add" onSubmit={(e) => { e.preventDefault(); if (text.trim() && addTask(text)) setText('') }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type homework or a test, e.g. “Physics worksheet due Friday”" aria-label="Add homework or a test" />
        <button className="cap blue" disabled={!text.trim() || !s.subjects.length}>Add</button>
      </form>
      {preview && (
        <div className="work-preview">
          Adds <b>{preview.title}</b> to <b>{sub(preview.subjectId)?.name ?? 'no subject yet'}</b>
          {preview.chapter && <> · <b>{preview.chapter}</b></>}, due <b>{new Date(preview.due).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
          {!preview.matchedSubject && s.subjects.length > 0 && <span> (say the subject name to change it)</span>}
        </div>
      )}

      {groups.map(([label, list]) => list.length > 0 && (
        <section key={label} className="work-group">
          <h2 className={label === 'Overdue' ? 'late' : ''}>{label}</h2>
          {list.map((t) => (
            <div key={t.id} className={`work-row ${t.done ? 'done' : ''}`}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => handleToggle(t.id)}
                aria-label={t.done ? `Mark ${t.title} not done` : `Mark ${t.title} done`}
              />
              <span className="grow">{t.title}{t.kind === 'test' && <em> test</em>}</span>
              {justDone[t.id] && <span className="work-xp" role="status">+{justDone[t.id]} XP</span>}
              <button className="work-subj" onClick={() => onOpenSubject(t.subjectId)}><i style={{ background: accent(sub(t.subjectId)?.color ?? 'blue') }} />{sub(t.subjectId)?.name}</button>
              <span className={`work-due ${label === 'Overdue' ? 'late' : ''}`}>{dueIn(t.due)}</span>
            </div>
          ))}
        </section>
      ))}
      {!open.length && <div className="sb-empty">Nothing due. Add homework or a test above.</div>}

      {doneCount > 0 && (
        <section className="work-group">
          <button className="chip" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide' : 'Show'} done ({doneCount})</button>
          {showDone && done.map((t) => (
            <div key={t.id} className="work-row done">
              <input type="checkbox" checked onChange={() => handleToggle(t.id)} aria-label={`Mark ${t.title} not done`} />
              <span className="grow">{t.title}</span>
              <span className="work-subj"><i style={{ background: accent(sub(t.subjectId)?.color ?? 'blue') }} />{sub(t.subjectId)?.name}</span>
              <span className="work-due">Done</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
