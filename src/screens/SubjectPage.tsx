import { useEffect, useRef, useState } from 'react'
import { reduced } from '../anim/motion'
import { FileGlyph } from '../anim/FileGlyph'
import { addTask, toggleTask } from '../lib/actions'
import { normalizeTaskKind } from '../lib/calendar'
import { ALL_NOTES_LABEL, getJourney, LEVEL_COUNT } from '../lib/journey'
import { dueLabel, isOverdue, sortLearnUnits } from '../lib/planner'
import { addChapter, addNote, chaptersOf } from '../lib/subjects'
import { useAlar } from '../lib/store'
import { dragKey } from '../lib/nav'
import { accent } from '../lib/theme'
import type { Task } from '../lib/types'
import '../styles/sources.css'

export function dueIn(due: number) {
  return dueLabel(due)
}

function PlusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg className="src-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

function taskKindInfo(t: Task, blobName: string): { label: string; tone: 'test' | 'study' | 'work' } {
  const kind = normalizeTaskKind(t.kind)
  if (t.fromTask) return { label: `${blobName}'s study session`, tone: 'study' }
  if (kind === 'study') return { label: 'Study session', tone: 'study' }
  if (kind === 'test') return { label: 'Test', tone: 'test' }
  if (kind === 'exam') return { label: 'Exam', tone: 'test' }
  if (kind === 'halfyearly') return { label: 'Half-yearly', tone: 'test' }
  if (kind === 'custom') return { label: t.customKind?.trim() || 'Task', tone: 'work' }
  return { label: 'Homework', tone: 'work' }
}

type SourcesProps = {
  subjectId: string
  open?: string
  learning: boolean
  reading?: boolean
  onAddFile?: (file?: File) => void
  onLearn: () => void
  onOpen: (noteId: string, row: HTMLElement) => void
  onBack: () => void
}

/** The left panel inside a subject: back to My subjects, the Learn path, the sources (notes and files), and what is due. */
export function Sources({ subjectId, open, learning, reading = false, onAddFile, onLearn, onOpen, onBack }: SourcesProps) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const fileRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [work, setWork] = useState('')
  const [newChapter, setNewChapter] = useState<string | null>(null)
  if (!sub) return null

  const blobName = s.settings.blobName || 'Blob'
  const query = q.trim().toLowerCase()
  const allNotes = s.sources.filter((x) => x.subjectId === subjectId)
  const notes = query
    ? allNotes.filter((x) => x.title.toLowerCase().includes(query) || (x.chapter?.toLowerCase().includes(query) ?? false))
    : allNotes
  const chapters = chaptersOf(subjectId, s)
  const chapterGroups = chapters
    .map((c) => ({ name: c, items: notes.filter((n) => n.chapter === c) }))
    .filter((g) => !query || g.items.length > 0)
  const otherNotes = notes.filter((n) => !n.chapter)
  const tasks = s.tasks
    .filter((t) => t.subjectId === subjectId)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)

  return (
    <nav className="ws-side" aria-label={`${sub.name} sources`}>
      <button type="button" className="ws-back" onClick={onBack}>‹ My subjects</button>
      <div className="ws-subj" style={{ color: accent(sub.color) }}><FileGlyph kind="folder" /><b>{sub.name}</b></div>

      <button type="button" className={`sb-row ws-learn ${learning ? 'on' : ''}`} onClick={onLearn}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" /></svg>
        <span className="grow">Learn</span>
        <svg className="ws-learn-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

      <div className="src-head">
        <span className="src-head-label">Sources</span>
        {allNotes.length > 0 && <span className="src-head-count">{allNotes.length}</span>}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.md,image/*"
        hidden
        disabled={reading}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onAddFile?.(f)
          e.target.value = ''
        }}
      />

      <div className="src-actions">
        <button
          type="button"
          className={`src-btn ${reading ? 'is-reading' : ''}`}
          disabled={reading}
          onClick={() => fileRef.current?.click()}
          title="Add a PDF, photo or text file"
        >
          {!reading && <PlusIcon size={14} />}
          <span>{reading ? 'Reading…' : 'Add sources'}</span>
        </button>
        <button
          type="button"
          className="src-btn"
          onClick={(e) => onOpen(addNote(subjectId), e.currentTarget)}
        >
          <PlusIcon size={14} />
          <span>Create note</span>
        </button>
      </div>

      <div className="src-search-wrap">
        <SearchIcon />
        <input className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sources" aria-label="Search sources" />
        {q && (
          <button type="button" className="src-search-clear" onClick={() => setQ('')} aria-label="Clear search">×</button>
        )}
      </div>

      <div className="sb-list">
        {chapterGroups.map((group) => (
          <section key={group.name} className="src-group" aria-label={group.name}>
            <div className="src-group-head">
              <h3 className="src-group-title">{group.name}</h3>
              <button
                type="button"
                className="src-group-add"
                onClick={(e) => onOpen(addNote(subjectId, group.name), e.currentTarget)}
                aria-label={`New note in ${group.name}`}
                title={`New note in ${group.name}`}
              >
                <PlusIcon size={13} />
              </button>
            </div>
            <div className="src-group-items">
              {group.items.map((n) => (
                <button key={n.id} type="button" {...dragKey(n.id)} className={`sb-row ${open === n.id ? 'on' : ''}`} onClick={(e) => onOpen(n.id, e.currentTarget)}>
                  <FileGlyph kind="file" height={18} />
                  <span className="grow">{n.title}</span>
                  {n.kind === 'pdf' && <span className="src-kind-pill">PDF</span>}
                </button>
              ))}
              {group.items.length === 0 && <div className="src-group-empty">No notes yet</div>}
            </div>
          </section>
        ))}

        {otherNotes.length > 0 && (
          <section className="src-group src-group-other" aria-label="Other notes">
            <div className="src-group-head">
              <h3 className="src-group-title">Other notes</h3>
            </div>
            <div className="src-group-items">
              {otherNotes.map((n) => (
                <button key={n.id} type="button" {...dragKey(n.id)} className={`sb-row ${open === n.id ? 'on' : ''}`} onClick={(e) => onOpen(n.id, e.currentTarget)}>
                  <FileGlyph kind="file" height={18} />
                  <span className="grow">{n.title}</span>
                  {n.kind === 'pdf' && <span className="src-kind-pill">PDF</span>}
                </button>
              ))}
            </div>
          </section>
        )}

        {!chapterGroups.length && !otherNotes.length && (
          <div className="sb-empty">{query ? 'Nothing matches.' : 'No sources yet. Add a file or create a note.'}</div>
        )}

        {newChapter !== null ? (
          <form
            className="src-chapter-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (newChapter.trim()) addChapter(subjectId, newChapter)
              setNewChapter(null)
            }}
          >
            <input
              autoFocus
              value={newChapter}
              onChange={(e) => setNewChapter(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setNewChapter(null) }}
              onBlur={() => { if (!newChapter.trim()) setNewChapter(null) }}
              placeholder="Chapter name"
              aria-label="Chapter name"
            />
            <button type="submit" className="src-chapter-save" disabled={!newChapter.trim()}>Add</button>
          </form>
        ) : (
          <button type="button" className="src-new-chapter" onClick={() => setNewChapter('')}>
            <PlusIcon size={13} />
            <span>New chapter</span>
          </button>
        )}
      </div>

      <section className="src-due-block" aria-label={`Coming up in ${sub.name}`}>
        <h2 className="src-due-heading">Coming up in {sub.name}</h2>
        {tasks.length > 0 ? (
          <div className="src-due-list">
            {tasks.slice(0, 5).map((t) => {
              const kind = taskKindInfo(t, blobName)
              const when = t.done ? 'Done' : dueIn(t.due)
              const late = !t.done && isOverdue(t.due)
              const isToday = !t.done && when === 'Today'
              return (
                <label key={t.id} className={`subj-task src-due-item ${t.done ? 'done' : ''}`}>
                  <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} />
                  <span className="src-due-body">
                    <span className="src-due-title">{t.title}</span>
                    <span className="src-due-meta">
                      <span className={`src-due-kind tone-${kind.tone}`}>{kind.label}</span>
                      <span className={`subj-due src-due-when ${late ? 'late' : isToday ? 'is-today' : ''}`}>{when}</span>
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        ) : (
          <div className="src-due-empty">Nothing due yet.</div>
        )}
        <form className="ws-due-add" onSubmit={(e) => { e.preventDefault(); if (work.trim()) { addTask(work, subjectId); setWork('') } }}>
          <input value={work} onChange={(e) => setWork(e.target.value)} placeholder="Add: Worksheet due Friday" aria-label="Add homework or a test" />
        </form>
      </section>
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
            style={{ '--unit': 'var(--accent)', animationDelay: `${260 + Math.min(i, 8) * 125}ms` } as React.CSSProperties}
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
