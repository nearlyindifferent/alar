import { useState } from 'react'
import { addMark, grade, gradeAdvice, parseMark, predict, removeMark } from '../lib/actions'
import { useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { Subject } from '../lib/types'

const WEEK = 7 * 86_400_000

/** Progress: how the game is going (XP, rating, stars, work done) and a grade tracker that predicts the next mark. */
export function Progress() {
  const s = useAlar((x) => x)
  const stars = Object.values(s.journeys).reduce((n, j) => n + j.levels.reduce((m, l) => m + l.stars, 0), 0)
  const doneThisWeek = s.tasks.filter((t) => t.done && (t.doneAt ?? 0) > Date.now() - WEEK).length
  const advice = gradeAdvice(s)
  return (
    <div className="work progress">
      <h1>Progress</h1>
      <dl className="stats">
        <div><dt>XP</dt><dd>{s.xp ?? 0}</dd></div>
        <div><dt>Rating</dt><dd>{s.rating}</dd></div>
        <div><dt>Stars</dt><dd>{stars}</dd></div>
        <div><dt>Work done this week</dt><dd>{doneThisWeek}</dd></div>
      </dl>
      <h2>Grades</h2>
      {advice && <p className="advice"><b>{s.settings.blobName}:</b> {advice}</p>}
      <div className="grades">
        {s.subjects.map((sub) => <GradeRow key={sub.id} sub={sub} />)}
      </div>
      <p className="warn">The next mark is a guess from the trend of your last three marks, not a promise.</p>
    </div>
  )
}

function GradeRow({ sub }: { sub: Subject }) {
  const marks = useAlar((x) => x.marks).filter((m) => m.subjectId === sub.id).sort((a, b) => a.at - b.at)
  const [text, setText] = useState('')
  const next = predict(marks.map((m) => m.percent))
  const ok = !!parseMark(text)
  return (
    <section className="grade-row" style={{ ['--sub' as string]: accent(sub.color) }}>
      <h3>{sub.name}</h3>
      <ol>
        {marks.map((m) => (
          <li key={m.id}><span>{m.label}</span><b>{m.percent}%</b>
            <button className="mark-x" onClick={() => removeMark(m.id)} aria-label={`Remove ${m.label} ${m.percent}%`}>×</button>
          </li>
        ))}
        {next !== null && <li className="next"><span>Next, about</span><b>{next}%</b><em>{grade(next)}</em></li>}
      </ol>
      <form onSubmit={(e) => { e.preventDefault(); if (addMark(sub.id, text)) setText('') }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={marks.length ? 'Add a mark, e.g. Mock 72' : 'Your first mark, e.g. Term 1 65'} aria-label={`Add a ${sub.name} mark`} />
        <button className="chip" disabled={!ok}>Add</button>
      </form>
    </section>
  )
}
