import { useEffect, useRef, useState } from 'react'
import { reduced } from '../anim/motion'
import { FileGlyph } from '../anim/FileGlyph'
import { addTask, toggleTask } from '../lib/actions'
import { ALL_NOTES_LABEL, getJourney, LEVEL_COUNT } from '../lib/journey'
import { dueLabel, isOverdue, sortLearnUnits } from '../lib/planner'
import { addChapter, addNote, chaptersOf } from '../lib/subjects'
import { useAlar } from '../lib/store'
import { dragKey } from '../lib/nav'
import { accent } from '../lib/theme'

export function dueIn(due: number) {
  return dueLabel(due)
}

type SourcesProps = { subjectId: string; open?: string; learning: boolean; onLearn: () => void; onOpen: (noteId: string, row: HTMLElement) => void; onBack: () => void }

/** The left panel inside a subject: back to My subjects, the Learn path, the sources (notes and files), and what is due. */
export function Sources({ subjectId, open, learning, onLearn, onOpen, onBack }: SourcesProps) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const [q, setQ] = useState('')
  const [work, setWork] = useState('')
  const [newChapter, setNewChapter] = useState<string | null>(null)
  if (!sub) return null
  const notes = s.sources.filter((x) => x.subjectId === subjectId && x.title.toLowerCase().includes(q.toLowerCase()))
  const groups: [string | undefined, typeof notes][] = [
    ...chaptersOf(subjectId, s).map((c) => [c, notes.filter((n) => n.chapter === c)] as [string, typeof notes]),
    [undefined, notes.filter((n) => !n.chapter)],
  ]
  const tasks = s.tasks.filter((t) => t.subjectId === subjectId).sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)

  return (
    <nav className="ws-side" aria-label={`${sub.name} sources`}>
      <button className="ws-back" onClick={onBack}>‹ My subjects</button>
      <div className="ws-subj" style={{ color: accent(sub.color) }}><FileGlyph kind="folder" /><b>{sub.name}</b></div>
      <button className={`sb-row ws-learn ${learning ? 'on' : ''}`} onClick={onLearn}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" /></svg>
        <span className="grow">Learn</span>
      </button>

      <div className="ws-label">Sources<span className="grow" />
        <button className="ws-mini" onClick={() => setNewChapter('')} aria-label="New chapter" title="New chapter">+ Chapter</button>
        <button className="ws-mini" onClick={(e) => onOpen(addNote(subjectId), e.currentTarget)} aria-label="New note" title="New note">+ Note</button>
      </div>
      <input className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sources" aria-label="Search sources" />
      {newChapter !== null && (
        <form className="subj-add" onSubmit={(e) => { e.preventDefault(); addChapter(subjectId, newChapter); setNewChapter(null) }}>
          <input autoFocus value={newChapter} onChange={(e) => setNewChapter(e.target.value)} onBlur={() => !newChapter.trim() && setNewChapter(null)} placeholder="Chapter 1" aria-label="Chapter name" />
        </form>
      )}
      <div className="sb-list">
        {groups.map(([c, list]) => (!c && !list.length) ? null : (
          <div key={c ?? '_'}>
            {c && <div className="ws-chapter">{c}<span className="grow" /><button className="ws-mini" onClick={(e) => onOpen(addNote(subjectId, c), e.currentTarget)} aria-label={`New note in ${c}`}>+</button></div>}
            {list.map((n) => (
              <button key={n.id} {...dragKey(n.id)} className={`sb-row ${open === n.id ? 'on' : ''}`} onClick={(e) => onOpen(n.id, e.currentTarget)}>
                <FileGlyph kind="file" /><span className="grow">{n.title}</span>
              </button>
            ))}
          </div>
        ))}
        {!notes.length && <div className="sb-empty">{q ? 'Nothing matches.' : 'No sources yet. Add a note.'}</div>}
      </div>

      <div className="ws-label">Due</div>
      <form className="ws-due-add" onSubmit={(e) => { e.preventDefault(); if (work.trim()) { addTask(work, subjectId); setWork('') } }}>
        <input value={work} onChange={(e) => setWork(e.target.value)} placeholder="Worksheet due Friday" aria-label="Add homework or a test" />
      </form>
      {tasks.slice(0, 5).map((t) => (
        <label key={t.id} className={`subj-task ${t.done ? 'done' : ''}`}>
          <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} />
          <span className="grow">{t.title}</span>
          <span className={`subj-due ${!t.done && isOverdue(t.due) ? 'late' : ''}`}>{t.done ? 'Done' : dueIn(t.due)}</span>
        </label>
      ))}
    </nav>
  )
}

/** The middle of a subject when no note is open: one unit per chapter, like a game path. */
export function Learn({ subjectId, onPlay }: { subjectId: string; onPlay: (chapter?: string) => void }) {
  const s = useAlar((x) => x)
  const press = useRef(0)
  useEffect(() => () => clearTimeout(press.current), [])
  const start = (button: HTMLButtonElement, chapter?: string) => {
    if (press.current) return
    if (reduced()) return onPlay(chapter)
    button.classList.add('pressed')
    press.current = window.setTimeout(() => onPlay(chapter), 230)
  }
  const sub = s.subjects.find((x) => x.id === subjectId)
  if (!sub) return null
  const chapters = chaptersOf(subjectId, s)
  const loose = s.sources.some((n) => n.subjectId === subjectId && !n.chapter)
  const rawUnits: (string | undefined)[] = [...chapters, ...(loose || !chapters.length ? [undefined] : [])]
  const orderedUnits = sortLearnUnits(rawUnits, s.tasks, subjectId)
  return (
    <div className="learn">
      {orderedUnits.map(({ chapter: c, unitNumber, urgentTest }, i) => {
        const done = getJourney(s, subjectId, c).levels.filter((l) => l.done).length
        return (
          <button
            key={c ?? '_'}
            className={`unit ${urgentTest ? 'has-test' : ''}`}
            style={{ '--unit': accent(sub.color), animationDelay: `${260 + Math.min(i, 8) * 125}ms` } as React.CSSProperties}
            onClick={(e) => start(e.currentTarget, c)}
          >
            <span className="unit-kicker">Unit {unitNumber}</span>
            <b>{c ?? ALL_NOTES_LABEL}</b>
            {urgentTest && <span className="unit-test">{urgentTest.message}</span>}
            <span className="unit-dots" aria-label={`${done} of ${LEVEL_COUNT} levels done`}>
              {Array.from({ length: LEVEL_COUNT }, (_, k) => <i key={k} className={k < done ? 'on' : ''} />)}
            </span>
            <span className="unit-go">{done === 0 ? 'Start' : done >= LEVEL_COUNT ? 'Play again' : 'Continue'}</span>
          </button>
        )
      })}
    </div>
  )
}
