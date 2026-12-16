import { useState } from 'react'
import { FileGlyph } from '../anim/FileGlyph'
import { addTask, toggleTask } from '../lib/actions'
import { ALL_NOTES_LABEL, getJourney, LEVEL_COUNT } from '../lib/journey'
import { addChapter, addNote, chaptersOf } from '../lib/subjects'
import { useAlar } from '../lib/store'
import { dragKey } from '../lib/nav'
import { accent } from '../lib/theme'

function dueIn(due: number) {
  const days = Math.round((new Date(due).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
  return days < 0 ? 'Overdue' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
}

type Props = {
  subjectId: string
  chapter: string | null
  onChapter: (c: string | null) => void
  onOpen: (noteId: string) => void
  onQuiz: () => void
  onPlay: (chapter?: string) => void
  onBack: () => void
}

/** One subject: its chapters and notes, its work with due dates, and a quiz. */
export function SubjectPage({ subjectId, chapter, onChapter, onOpen, onQuiz, onPlay, onBack }: Props) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const [work, setWork] = useState('')
  const [newChapter, setNewChapter] = useState<string | null>(null)
  if (!sub) return null
  const notes = s.sources.filter((x) => x.subjectId === subjectId)
  const tasks = s.tasks.filter((t) => t.subjectId === subjectId).sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)
  const groups: [string | undefined, typeof notes][] = [
    ...chaptersOf(subjectId, s).map((c) => [c, notes.filter((n) => n.chapter === c)] as [string, typeof notes]),
    [undefined, notes.filter((n) => !n.chapter)],
  ]

  return (
    <div className="subj">
      <button className="quiz-x" onClick={onBack}>My subjects</button>
      <header className="subj-head" style={{ color: accent(sub.color) }}>
        <span className="subj-folder"><FileGlyph kind="folder" /></span>
        <h1>{sub.name}</h1>
      </header>

      <section>
        <div className="subj-row">
          <h2>Notes</h2>
          <span className="grow" />
          <button className="chip" onClick={() => setNewChapter('')}>+ Chapter</button>
          <button className="chip" onClick={() => onOpen(addNote(subjectId, chapter ?? undefined))}>+ Note</button>
        </div>
        {newChapter !== null && (
          <form className="subj-add" onSubmit={(e) => { e.preventDefault(); addChapter(subjectId, newChapter); onChapter(newChapter.trim() || null); setNewChapter(null) }}>
            <input autoFocus value={newChapter} onChange={(e) => setNewChapter(e.target.value)} placeholder="Chapter name, e.g. Chapter 1" aria-label="Chapter name" />
            <button className="chip on">Add</button>
          </form>
        )}
        {groups.map(([c, list]) => {
          if (!c && !list.length) return null
          const prog = getJourney(s, subjectId, c)
          const doneCount = prog.levels.filter((l) => l.done).length
          return (
            <div key={c ?? '_'} className={`subj-group ${c && chapter === c ? 'on' : ''}`}>
              <div className="subj-group-head">
                {c ? (
                  <button className="subj-chapter" onClick={() => onChapter(chapter === c ? null : c)} aria-pressed={chapter === c}>
                    {c}{chapter === c && <span> · Blob talks only about this chapter</span>}
                  </button>
                ) : (
                  <span className="subj-chapter subj-chapter-static">{ALL_NOTES_LABEL}</span>
                )}
                <span className="grow" />
                {doneCount > 0 && (
                  <span className="subj-journey-progress">{doneCount}/{LEVEL_COUNT}</span>
                )}
                <button type="button" className="chip on journey-play-btn" onClick={() => onPlay(c)}>
                  Play
                </button>
              </div>
              {list.map((n) => (
                <button key={n.id} {...dragKey('n:' + n.id)} className="sb-row" onClick={() => onOpen(n.id)}>
                  <FileGlyph kind="file" /><span className="grow">{n.title}</span>
                </button>
              ))}
              {c && !list.length && <div className="sb-empty">No notes in {c} yet.</div>}
            </div>
          )
        })}
        {!notes.length && !chaptersOf(subjectId, s).length && <div className="sb-empty">No notes yet. Add one, or drop a file on the first-run screen.</div>}
      </section>

      <section>
        <div className="subj-row"><h2>Work</h2></div>
        <form className="subj-add" onSubmit={(e) => { e.preventDefault(); if (work.trim()) { addTask(work, subjectId); setWork('') } }}>
          <input value={work} onChange={(e) => setWork(e.target.value)} placeholder="Add homework or a test, e.g. “worksheet due Friday”" aria-label="Add work" />
          <button className="chip on" disabled={!work.trim()}>Add</button>
        </form>
        {tasks.map((t) => (
          <label key={t.id} className={`subj-task ${t.done ? 'done' : ''}`}>
            <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} />
            <span className="grow">{t.title}{t.kind === 'test' && <em> test</em>}</span>
            <span className="subj-due">{t.done ? 'Done' : dueIn(t.due)}</span>
          </label>
        ))}
        {!tasks.length && <div className="sb-empty">No homework or tests yet.</div>}
      </section>

      <section>
        <div className="subj-row"><h2>Learn</h2></div>
        <button className="cap blue" onClick={onQuiz}>Quiz me on {sub.name}</button>
      </section>
    </div>
  )
}
