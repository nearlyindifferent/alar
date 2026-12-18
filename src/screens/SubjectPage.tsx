import { holdPosition } from '../anim/startMotion'
import { useAskPopup } from '../anim/askPopup'
import { useCallback, useEffect, useRef, useState } from 'react'
import { reduced } from '../anim/motion'
import { nod } from '../anim/blobGestures'
import { tickTask } from '../anim/taskInk'
import { FileGlyph } from '../anim/FileGlyph'
import { LiquidBlob } from '../anim/LiquidBlob'
import { isMakingLearn, learnStartedAt, makeLearnNotes } from '../lib/learnNotes'
import { addTask, toggleTask } from '../lib/actions'
import { normalizeTaskKind, shortChapterName } from '../lib/calendar'
import { ALL_NOTES_LABEL, getJourney, LEVEL_COUNT } from '../lib/journey'
import { dueLabel, isOverdue, sortLearnUnits } from '../lib/planner'
import { addChapter, addNote, addPage, chaptersOf, deleteNote, renameChapter, restoreNote, setChapterLook } from '../lib/subjects'
import { dropFile } from '../lib/files'
import { useAlar } from '../lib/store'
import { dragKey } from '../lib/nav'
import { accent, THEMES } from '../lib/theme'
import type { ChapterLook, Task, ThemeName } from '../lib/types'
import { ChapterMark, CHAPTER_SYMBOLS, PageGlyph } from '../components/icons'
import { openLearnTab, useCloseOnOutside } from '../components/AtMenu'
import '../styles/sources.css'
import '../styles/notePage.css'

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

function PanelHideIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="3.5" />
      <path d="M9 4v16" />
      <path d="M16 9.5L13.5 12 16 14.5" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
    </svg>
  )
}

/** Rename a chapter and pick its colour and symbol. Colour and symbol apply at once; the name on Done or Enter. */
function ChapterEditor({ subjectId, name, look, onDone }: { subjectId: string; name: string; look?: ChapterLook; onDone: (to: string) => void }) {
  const [v, setV] = useState(name)
  const save = () => {
    const to = v.trim()
    const ok = !!to && to !== name && !chaptersOf(subjectId).includes(to)
    if (ok) renameChapter(subjectId, name, to)
    onDone(ok ? to : name)
  }
  const colour = look?.color ? accent(look.color) : undefined
  return (
    <div className="chapter-edit" role="group" aria-label={`Edit ${name}`}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onDone(name) }} aria-label="Chapter name" />
        <button type="submit" className="src-chapter-save">Done</button>
      </form>
      <div className="chapter-edit-row" role="group" aria-label="Colour">
        {(Object.keys(THEMES) as ThemeName[]).map((c) => (
          <button key={c} type="button" className="chapter-colour" style={{ background: accent(c) }} aria-pressed={look?.color === c} aria-label={THEMES[c].label} title={THEMES[c].label}
            onClick={() => setChapterLook(subjectId, name, { color: c })} />
        ))}
      </div>
      <div className="chapter-edit-row" role="group" aria-label="Symbol">
        {CHAPTER_SYMBOLS.map((sym) => (
          <button key={sym} type="button" className="chapter-symbol" aria-pressed={(look?.symbol ?? 'dot') === sym && !!look} aria-label={sym} title={sym}
            onClick={() => setChapterLook(subjectId, name, { symbol: sym })}>
            <ChapterMark symbol={sym} color={colour} size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}

function ChevronIcon() {
  return (
    <svg className="src-group-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

const FOLD_KEY_PREFIX = 'alar.chapters.folded.'
const OTHER_CHAPTER_KEY = '__other__'

function readFoldedChapters(subjectId: string): Set<string> {
  try {
    const raw = localStorage.getItem(FOLD_KEY_PREFIX + subjectId)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'))
    }
  } catch {
    /* ignore storage issues */
  }
  return new Set()
}

function writeFoldedChapters(subjectId: string, folded: Set<string>) {
  try {
    localStorage.setItem(FOLD_KEY_PREFIX + subjectId, JSON.stringify([...folded]))
  } catch {
    /* ignore storage issues */
  }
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
  panelOpen?: boolean
  onAddFile?: (file?: File) => void
  onLearn: () => void
  onOpen: (noteId: string, row: HTMLElement) => void
  onBack: () => void
  onHide?: () => void
  onDeleted?: (noteId: string) => void // a note was deleted: close its tab
}

/** The left panel inside a subject: back to My subjects, the Learn path, the sources (notes and files), and what is due. */
export function Sources({ subjectId, open, panelOpen = true, onAddFile, onOpen, onBack, onHide, onDeleted }: SourcesProps) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const fileRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [work, setWork] = useState('')
  const [newChapter, setNewChapter] = useState<string | null>(null)
  const [undo, setUndo] = useState<{ gone: NonNullable<ReturnType<typeof deleteNote>>; timer: number } | null>(null)
  const [editing, setEditing] = useState<string | null>(null) // chapter whose name, colour and symbol are being changed
  const [searching, setSearching] = useState(false)
  const [making, setMaking] = useState(false) // the Create note menu: a board or a notes page
  const closeMaking = useCallback(() => setMaking(false), [])
  useCloseOnOutside(making, closeMaking, '.new-pick')
  const newMenu = useAskPopup<HTMLSpanElement>(making)
  const makeBtn = useRef<HTMLButtonElement>(null)
  const [showSources, setShowSources] = useState(false)
  const [foldedState, setFoldedState] = useState<{ subjectId: string; set: Set<string> }>(() => ({
    subjectId,
    set: readFoldedChapters(subjectId),
  }))

  const folded = foldedState.subjectId === subjectId ? foldedState.set : readFoldedChapters(subjectId)
  const allNotes = s.sources.filter((x) => x.subjectId === subjectId)
  const files = allNotes.filter((x) => (x.kind !== 'text' && x.kind !== 'page') || !!x.original) // boards and notes pages are notes, not files
  const openNote = open ? allNotes.find((x) => x.id === open) : undefined
  const filesVisible = showSources || (!!openNote && files.includes(openNote) && !openNote.chapter)
  const openGroupKey = openNote ? (openNote.chapter ?? OTHER_CHAPTER_KEY) : null

  if (!sub) return null

  const updateFolded = (mutate: (next: Set<string>) => boolean) => {
    setFoldedState((prev) => {
      const base = prev.subjectId === subjectId ? prev.set : readFoldedChapters(subjectId)
      const next = new Set(base)
      if (!mutate(next)) return prev.subjectId === subjectId ? prev : { subjectId, set: base }
      writeFoldedChapters(subjectId, next)
      return { subjectId, set: next }
    })
  }

  const toggleChapter = (key: string) => updateFolded((next) => {
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return true
  })

  const unfoldChapter = (key: string) => {
    updateFolded((next) => next.delete(key))
  }

  const blobName = s.settings.blobName || 'Blob'
  const query = q.trim().toLowerCase()
  const notes = query
    ? allNotes.filter((x) => x.title.toLowerCase().includes(query) || (x.chapter?.toLowerCase().includes(query) ?? false))
    : allNotes.filter((x) => !files.includes(x) || !!x.chapter) // unfiled files live only under Sources; filed ones also sit in their chapter
  const chapters = chaptersOf(subjectId, s)
  const chapterGroups = chapters
    .map((c) => ({ name: c, items: notes.filter((n) => n.chapter === c) }))
    .filter((g) => !query || g.items.length > 0)
  const otherNotes = notes.filter((n) => !n.chapter)
  const markOf = (c: string) => { const l = sub.looks?.[c]; return l && <ChapterMark symbol={l.symbol} color={l.color ? accent(l.color) : undefined} size={13} /> }
  const doneEditing = () => setEditing(null)
  // Delete straight away, with a few seconds to undo; the kept original file goes once the undo is gone.
  const remove = (id: string) => {
    const gone = deleteNote(id)
    if (!gone) return
    onDeleted?.(id)
    if (undo) { window.clearTimeout(undo.timer); void dropFile(undo.gone.note.id) }
    const timer = window.setTimeout(() => { setUndo(null); void dropFile(id) }, 6000)
    setUndo({ gone, timer })
  }
  const row = (n: (typeof notes)[number]) => (
    <div key={n.id} className="sb-row-wrap">
      <button data-source={n.id} type="button" {...dragKey(n.id)} className={`sb-row ${open === n.id ? 'on' : ''}`} onClick={(e) => onOpen(n.id, e.currentTarget)}>
        {n.kind === 'page' ? <PageGlyph height={18} /> : <FileGlyph kind="file" height={18} />}
        <span className="grow">{n.title}</span>
        {n.reading
          ? <span className="src-reading" title="Blob is reading this file. You can keep working.">{n.reading.total > 1 ? `${n.reading.done}/${n.reading.total}` : 'Reading'}</span>
          : n.kind === 'pdf' ? <span className="src-kind-pill">PDF</span> : n.original && <span className="src-kind-pill">{n.original.startsWith('image') ? 'PHOTO' : 'TXT'}</span>}
      </button>
      <button type="button" className="sb-row-delete" onClick={() => remove(n.id)} aria-label={`Delete ${n.title}`} title="Delete">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" /></svg>
      </button>
    </div>
  )
  // Chapters show by topic; the number appears when the chapter is open ("Chapter 2: Forces" or its place in the list).
  const numberOf = (c: string) => Number(c.match(/^chapter\s+(\d+)/i)?.[1] ?? chapters.indexOf(c) + 1)
  const otherLocked = openGroupKey === OTHER_CHAPTER_KEY
  const otherFolded = !query && folded.has(OTHER_CHAPTER_KEY)
  const all = s.tasks
    .filter((t) => t.subjectId === subjectId)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)
  // Blob's study sessions show one at a time (the next one), not the same line five times
  const nextSession = all.find((t) => t.fromTask && !t.done)
  const tasks = all.filter((t) => !t.fromTask || t === nextSession)
  const laterSessions = all.filter((t) => t.fromTask && !t.done).length - (nextSession ? 1 : 0)

  return (
    <nav onPointerDownCapture={holdPosition} className={`ws-side ${panelOpen ? '' : 'is-closed'}`} style={{ ['--subj' as string]: accent(sub.color) } as React.CSSProperties} aria-label={`${sub.name} sources`} inert={!panelOpen}>
      <div className="ws-side-top">
        <button type="button" className="ws-back" onClick={onBack}>‹ My subjects</button>
        {onHide && (
          <button
            type="button"
            className="side-hide-btn"
            onClick={onHide}
            aria-label="Hide panel"
            aria-expanded={panelOpen}
            title="Hide panel"
            data-tip="Hide panel"
          >
            <PanelHideIcon />
          </button>
        )}
      </div>
      <div className="ws-subj-row">
        <div className="ws-subj" style={{ color: accent(sub.color) }}>
          <FileGlyph kind="folder" />
          <span className="ws-subj-text">
            <b>{sub.name}</b>
            <button type="button" className="src-sources" aria-expanded={showSources} onClick={() => setShowSources((v) => !v)}>
              Sources · {files.length}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
            </button>
          </span>
        </div>
        <button type="button" className={`sb-icon-btn ${searching ? 'on' : ''}`} aria-label="Search notes" title="Search notes" aria-expanded={searching}
          onClick={() => { setQ(''); setSearching((v) => !v) }}>
          <SearchIcon />
        </button>
        <span className="new-pick">
          <button ref={makeBtn} type="button" className={`sb-icon-btn ${making ? 'on' : ''}`} aria-label="Create note" title="Create note" aria-expanded={making} onClick={() => setMaking(!making)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M11 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5" /><path d="M17.5 3.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z" />
            </svg>
          </button>
          {making && (
            <span ref={newMenu} className="new-menu" role="menu">
              <button type="button" role="menuitem" autoFocus onClick={() => { setMaking(false); onOpen(addNote(subjectId), makeBtn.current!) }}>
                <FileGlyph kind="file" height={18} /><span><b>Board</b>Draw and ask {blobName}</span>
              </button>
              <button type="button" role="menuitem" onClick={() => { setMaking(false); onOpen(addPage(subjectId), makeBtn.current!) }}>
                <PageGlyph height={18} /><span><b>Notes page</b>Type, like a document</span>
              </button>
            </span>
          )}
        </span>
      </div>

      {/* Sources open right under the Sources line and push Learn down. They are only the files Blob reads (PDFs, photos, uploaded text), not the notes and chats you make. */}
      <div className="src-drawer" inert={!filesVisible}>
        <div className="src-clip">
          <div className="src-files" aria-label="Sources">
            {files.map(row)}
            {!files.length && <div className="src-group-empty">No files yet. Add a PDF, photo or text file for Blob to read.</div>}
            <button type="button" className="src-add-file" onClick={() => fileRef.current?.click()} title="Add a PDF, photo or text file">
              <PlusIcon size={14} /><span>Add a file</span>
            </button>
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.md,image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onAddFile?.(f)
          e.target.value = ''
        }}
      />

      {searching && (
        <div className="src-search-wrap">
          <SearchIcon />
          <input autoFocus className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes"
            onKeyDown={(e) => { if (e.key === 'Escape') { setQ(''); setSearching(false) } }}
            onBlur={() => { if (!q.trim()) setSearching(false) }} />
          {q && (
            <button type="button" className="src-search-clear" onClick={() => setQ('')} aria-label="Clear search">×</button>
          )}
        </div>
      )}

      <div className="sb-list">
        {chapterGroups.map((group) => {
          const locked = openGroupKey === group.name
          const isFolded = !query && folded.has(group.name)
          return (
            <section key={group.name} className={`src-group ${isFolded ? 'is-folded' : ''} ${locked ? 'has-open' : ''}`} aria-label={group.name}>
              <div className="src-group-head">
                <h3 className="src-group-title">
                  <button
                    type="button"
                    className="src-group-toggle"
                    aria-expanded={!isFolded}
                    title={isFolded ? `Unfold ${group.name}` : `Fold ${group.name}`}
                    onClick={() => toggleChapter(group.name)}
                  >
                    <ChevronIcon />
                    {markOf(group.name)}
                    <span className="src-group-name">{shortChapterName(group.name)}</span>
                    {locked && <span className="src-group-num">Chapter {numberOf(group.name)}</span>}
                    {group.items.length > 0 && (
                      <span className="src-group-count" aria-hidden={!isFolded || undefined} aria-label={`${group.items.length} note${group.items.length === 1 ? '' : 's'}`}>
                        {group.items.length}
                      </span>
                    )}
                  </button>
                </h3>
                <button
                  type="button"
                  className="src-group-add src-group-edit"
                  aria-expanded={editing === group.name}
                  onClick={() => setEditing(editing === group.name ? null : group.name)}
                  aria-label={`Edit ${group.name}`}
                  title="Rename, colour and symbol"
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  className="src-group-add"
                  onClick={(e) => {
                    unfoldChapter(group.name)
                    onOpen(addNote(subjectId, group.name), e.currentTarget)
                  }}
                  aria-label={`New note in ${group.name}`}
                  title={`New note in ${group.name}`}
                >
                  <PlusIcon size={13} />
                </button>
              </div>
              {editing === group.name && (
                <ChapterEditor subjectId={subjectId} name={group.name} look={sub.looks?.[group.name]} onDone={doneEditing} />
              )}
              <div className="src-group-body" inert={isFolded}>
                <div className="src-group-items">
                  {group.items.map(row)}
                  {group.items.length === 0 && <div className="src-group-empty">No notes yet</div>}
                </div>
              </div>
            </section>
          )
        })}

        {otherNotes.length > 0 && (
          <section className={`src-group src-group-other ${otherFolded ? 'is-folded' : ''} ${otherLocked ? 'has-open' : ''}`} aria-label="Other notes">
            <div className="src-group-head">
              <h3 className="src-group-title">
                <button
                  type="button"
                  className="src-group-toggle"
                  aria-expanded={!otherFolded}
                  title={otherFolded ? 'Unfold Other notes' : 'Fold Other notes'}
                  onClick={() => toggleChapter(OTHER_CHAPTER_KEY)}
                >
                  <ChevronIcon />
                  <span className="src-group-name">Other notes</span>
                  <span className="src-group-count" aria-hidden={!otherFolded || undefined} aria-label={`${otherNotes.length} note${otherNotes.length === 1 ? '' : 's'}`}>
                    {otherNotes.length}
                  </span>
                </button>
              </h3>
            </div>
            <div className="src-group-body" inert={otherFolded}>
              <div className="src-group-items">
                {otherNotes.map(row)}
              </div>
            </div>
          </section>
        )}

        {undo && (
          <div className="sb-undo" role="status">
            <span>Deleted <b>{undo.gone.note.title}</b></span>
            <button type="button" onClick={() => { window.clearTimeout(undo.timer); restoreNote(undo.gone); setUndo(null) }}>Undo</button>
          </div>
        )}

        {!chapterGroups.length && !otherNotes.length && (
          <div className="sb-empty"><span className="empty-shapes" aria-hidden><i /></span>{query ? 'Nothing matches.' : 'No notes yet. Ask Blob, or make one with the compose button.'}</div>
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
                <label key={t.id} data-task={t.id} className={`subj-task src-due-item ${t.done ? 'done' : ''}`}>
                  <input type="checkbox" checked={t.done} onChange={(e) => {
                    if (!t.done) nod()
                    tickTask(e.currentTarget, () => toggleTask(t.id))
                  }} />
                  <span className="src-due-body">
                    <span className="src-due-title"><span className="task-ink">{t.title}</span></span>
                    <span className="src-due-meta">
                      <span className={`src-due-kind tone-${kind.tone}`}>{kind.label}</span>
                      <span className={`subj-due src-due-when ${late ? 'late' : isToday ? 'is-today' : ''}`}>{when}</span>
                    </span>
                    {kind.tone === 'study' && !t.done && <button type="button" className="src-due-start" onClick={openLearnTab}>Start in Learn</button>}
                  </span>
                </label>
              )
            })}
            {laterSessions > 0 && <span className="src-due-more">{laterSessions} more study session{laterSessions === 1 ? '' : 's'} planned in My work</span>}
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

/** While Blob makes a subject's levels: the time so far and what it is doing now. */
const LEARN_STAGES = ['Reading your notes', 'Building the levels', 'Choosing your questions']
function LearnTimer({ subjectId }: { subjectId: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id) }, [])
  const secs = Math.max(0, Math.floor((now - learnStartedAt(subjectId)) / 1000))
  const stage = LEARN_STAGES[Math.min(LEARN_STAGES.length - 1, Math.floor(secs / 3))]
  return (
    <div className="learn-timer" role="status">
      <b>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</b>
      <span key={stage}>{stage}</span>
    </div>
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
  const [failed, setFailed] = useState(false)
  if (!sub) return null
  // Learn starts empty: one button, and Blob writes the first study notes the levels are built from.
  if (!sub.learnReady) {
    const making = sub.learnMaking && isMakingLearn(subjectId) ? 'busy' : failed ? 'failed' : 'idle' // busy lives on the subject, so it survives leaving the page
    const begin = () => {
      setFailed(false)
      makeLearnNotes(subjectId).catch(() => setFailed(true))
    }
    return (
      <div className="learn learn-start">
        <LiquidBlob mood={making === 'busy' ? 'thinking' : 'idle'} size={200} expressive />
        <h2>{making === 'busy' ? `${s.settings.blobName || 'Blob'} is getting your ${sub.name} levels ready` : `Learn ${sub.name} with levels and quizzes`}</h2>
        {making === 'busy' && <LearnTimer subjectId={subjectId} />}
        <p>{making === 'busy' ? '' : making === 'failed' ? 'That did not work. Check your connection and try again.' : `${s.settings.blobName || 'Blob'} writes short study notes${s.sources.some((n) => n.subjectId === subjectId) ? ' from your files' : ''}, then turns them into levels.`}</p>
        {making !== 'busy' && <button type="button" className="learn-start-btn" onClick={begin}>{making === 'failed' ? 'Try again' : 'Start learning'}</button>}
      </div>
    )
  }
  const chapters = chaptersOf(subjectId, s)
  const loose = s.sources.some((n) => n.subjectId === subjectId && !n.chapter)
  const rawUnits: (string | undefined)[] = [...chapters, ...(loose || !chapters.length ? [undefined] : [])]
  const orderedUnits = sortLearnUnits(rawUnits, s.tasks, subjectId)
  return (
    <div onPointerDownCapture={holdPosition} className="learn" style={{ ['--unit' as string]: 'var(--accent)' } as React.CSSProperties}>
      {orderedUnits.map(({ chapter: c, unitNumber, urgentTest }, i) => {
        const unit = getJourney(s, subjectId, c)
        const done = unit.levels.filter((l) => l.done).length
        const started = done > 0 || unit.xp > 0 || !!unit.start // a unit you have begun says Continue, even before a level is finished
        return (
          <button
            key={c ?? '_'}
            className={`unit ${urgentTest ? 'has-test' : ''}`}
            style={{ animationDelay: `${150 + Math.min(i, 6) * 52}ms` } as React.CSSProperties}
            onClick={(e) => start(e.currentTarget, c)}
          >
            <span className="unit-kicker">Unit {unitNumber}</span>
            <b>{c ?? ALL_NOTES_LABEL}</b>
            {urgentTest && <span className="unit-test">{urgentTest.message}</span>}
            <span className="unit-dots" aria-label={`${done} of ${LEVEL_COUNT} levels done`}>
              {Array.from({ length: LEVEL_COUNT }, (_, k) => <i key={k} className={k < done ? 'on' : ''} />)}
            </span>
            <span className="unit-go">{!started ? 'Start' : done >= LEVEL_COUNT ? 'Play again' : 'Continue'}</span>
          </button>
        )
      })}
    </div>
  )
}
