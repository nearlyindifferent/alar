import { useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { FileGlyph } from '../anim/FileGlyph'
import { MotionHome } from '../anim/MotionHome'
import { reduced, useSidebar } from '../anim/motion'
import { askBlob, setBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { makePlan } from '../lib/planner'
import { setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { Rich } from '../components/Rich'
import { ArrowUp, Close } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import { SubjectPage } from './SubjectPage'
import { Quiz } from './Quiz'
import { addSubject, updateNote } from '../lib/subjects'
import { THEMES, accent } from '../lib/theme'
import type { ThemeName } from '../lib/types'
import type { Source } from '../lib/types'

/** Home. Subjects sit as pills at the top; a subject opens its own page (chapters, notes, work, quiz).
 * The stage shows the next thing, a subject, a quiz, the chat or an open note. Blob is always in the ask box and knows what is open. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const [side, setSide] = useState(() => new URLSearchParams(location.search).has('side'))
  const [subId, setSubId] = useState(() => s.subjects[0]?.id ?? '')
  const sidebar = useSidebar(side, subId)
  const [page, setPage] = useState<'home' | 'subjects' | 'subject' | 'quiz'>('home')
  const [quizTopic, setQuizTopic] = useState<string | undefined>()
  const [chapter, setChapter] = useState<string | null>(null)
  const [newSub, setNewSub] = useState<{ name: string; color: ThemeName } | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [tabs, setTabs] = useState<string[]>([])
  const [noteId, setNoteId] = useState<string | null>(null)
  const sub = s.subjects.find((x) => x.id === subId)
  const subjectNotes = s.sources.filter((x) => x.subjectId === subId)
  const newest = subjectNotes.reduce<Source | undefined>((last, n) => !last || n.addedAt > last.addedAt ? n : last, undefined)
  const notes = subjectNotes.filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
  const openSubject = (id: string) => { setSubId(id); setPage('subject'); setChapter(null); setNoteId(null); setBlob({ msgs: [] }) }
  const openSubjects = () => { setPage('subjects'); setChapter(null); setNoteId(null); setBlob({ msgs: [] }) }
  const goHome = () => { setPage('home'); setChapter(null); setNoteId(null); setBlob({ msgs: [] }) }
  const openNote = (id: string) => { setNoteId(id); setTabs((t) => (t.includes(id) ? t : [...t, id])); if (innerWidth < 700) setSide(false) }
  const closeTab = (id: string) => { setTabs((t) => t.filter((x) => x !== id)); if (noteId === id) setNoteId(null) }
  const note = s.sources.find((x) => x.id === noteId)
  const [custom, setCustom] = useState(false)
  const [split, setSplit] = useState<string | null | 'pick'>(null)
  const splitNote = s.sources.find((x) => x.id === split)
  const end = useRef<HTMLDivElement>(null)
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])
  const chatting = b.msgs.length > 0
  // Nothing planned yet (no tasks or quiz scores): learn from the newest note instead.
  const fresh = next ? undefined : s.sources.reduce<Source | undefined>((l, n) => !l || n.addedAt > l.addedAt ? n : l, undefined)
  const name = s.settings.blobName

  useEffect(() => { end.current?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' }) }, [b.msgs.length, b.mood])

  // What Blob may talk about: the open note's subject and chapter, else the open subject (and chapter), else everything.
  const scopeSub = note?.subjectId ?? (page === 'subject' || page === 'quiz' ? subId : undefined)
  const scopeChapter = note ? note.chapter : chapter ?? undefined
  const scopeName = scopeChapter ?? (note ? 'this note' : scopeSub ? sub?.name : undefined)
  const send = (t: string) => { if (t.trim()) { void askBlob(t.trim(), scopeSub, scopeChapter); setText(''); setNoteId(null) } }
  const start = () => {
    if (!next) return
    if (next.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else { setSubId(next.subjectId); setQuizTopic(next.topic); setPage('quiz') }
  }
  const blob = (
    <button className="blob-btn" onClick={() => setCustom(true)} aria-label={`Customise ${name}`}>
      <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={chatting ? 64 : 180} />
    </button>
  )
  const noteBody = (n: Source) => editing === n.id ? (
    <>
      <div className="note-sub">{s.subjects.find((x) => x.id === n.subjectId)?.name}{n.chapter ? ` · ${n.chapter}` : ''}<button className="note-edit" onClick={() => setEditing(null)}>Done</button></div>
      <input className="note-title" value={n.title} onChange={(e) => updateNote(n.id, { title: e.target.value })} aria-label="Title" />
      <textarea className="note-text" value={n.text} onChange={(e) => updateNote(n.id, { text: e.target.value })} placeholder="Write here. Maths can go between $ signs, like $x^2$." aria-label="Note" autoFocus />
    </>
  ) : (
    <>
      <div className="note-sub">{s.subjects.find((x) => x.id === n.subjectId)?.name}{n.chapter ? ` · ${n.chapter}` : ''}{n.kind === 'text' && <button className="note-edit" onClick={() => setEditing(n.id)}>Edit</button>}</div>
      <h1>{n.title}</h1>
      {n.text.split('\n').filter(Boolean).map((l, i) => <div key={i} className="note-p"><Rich text={l} subjectId={n.subjectId} /></div>)}
    </>
  )

  return (
    <MotionHome side={side} split={!!note && !!split} tabs={tabs} subject={subId} pick={false}>
      <button className="side-btn" onClick={() => setSide(!side)} aria-label={side ? 'Hide sidebar' : 'Show sidebar'} aria-expanded={side}><span /><span /></button>
      {sidebar.mounted && (
        <nav ref={sidebar.ref} inert={!side} className="sidebar" aria-label="Notes">
          <input className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes" />
          <button className="sb-row sb-new" onClick={() => { setBlob({ msgs: [] }); setNoteId(null) }}>New chat</button>
          <div className="sb-list" key={subId}>
            {notes.map((n) => (
              <button key={n.id} data-newest={n === newest || undefined} className={`sb-row ${noteId === n.id ? 'on' : ''}`} onClick={() => openNote(n.id)}>
                <FileGlyph kind="file" />
                <span className="grow">{n.title}</span>
              </button>
            ))}
            {!notes.length && <div className="sb-empty">{q ? 'No notes match.' : 'No notes yet.'}</div>}
          </div>
          <div className="sb-foot">{sub?.name ?? 'No subjects'}</div>
        </nav>
      )}
      <main className={`stage ${chatting || note || page !== 'home' ? 'chatting' : ''}`}>
      <button className={`subjects-btn ${page === 'subjects' ? 'on' : ''}`} onClick={() => (page === 'subjects' ? goHome() : openSubjects())} aria-label="My subjects" title="My subjects">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l2.1 2.2h7.7A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /></svg>
      </button>
      {tabs.length > 0 && (
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={!note} className={`tab ${!note ? 'on' : ''}`} onClick={() => setNoteId(null)}>{name}</button>
          {tabs.map((id) => {
            const t = s.sources.find((x) => x.id === id)
            return t && (
              <div key={id} role="tab" aria-selected={noteId === id} className={`tab ${noteId === id ? 'on' : ''}`}>
                <button onClick={() => setNoteId(id)}><FileGlyph kind="file" height={17} />{t.title}</button>
                <button className="tab-x" onClick={() => closeTab(id)} aria-label={`Close ${t.title}`}>×</button>
              </div>
            )
          })}
        </div>
      )}
      {note ? (
        <>
          {!split && (
            <button className="split-btn" onClick={() => setSplit('pick')} aria-label="Open a note side by side" title="Side by side">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M12 4v16" /></svg>
            </button>
          )}
          <article className="note">{noteBody(note)}</article>
        </>
      ) : chatting ? (
        <>
          <header className="chat-top">{blob}<span className="chat-name">{name}</span></header>
          <div className="chat">
            {b.msgs.map((m, i) => m.role === 'user'
              ? <div key={m.id} className="msg-user">{m.content}</div>
              : <div key={m.id} className="msg-ai">
                  <Rich text={m.content} subjectId={m.subjectId} />
                  <div className="msg-meta">
                    <button onClick={() => setChecks((c) => ({ ...c, [m.id]: checkMaths(b.msgs.slice(0, i).reverse().find((x) => x.role === 'user' && x.content.includes('='))?.content ?? '', m.content) }))}>Check maths</button>
                    <button onClick={() => send('show me the full working')}>Show me</button>
                    {m.brain === 'rules' && <span>Offline mode</span>}
                  </div>
                  {checks[m.id] && <div className="msg-meta">{checks[m.id].length ? `Calculator check: ${checks[m.id].join('; ')}` : 'Nothing numeric to check.'}</div>}
                </div>)}
            {b.mood === 'thinking' && <div className="msg-ai muted">{name} is thinking...</div>}
            <div ref={end} />
          </div>
        </>
      ) : page === 'quiz' ? (
        <Quiz subjectId={subId} topic={quizTopic} onClose={() => { setPage('subject'); setQuizTopic(undefined) }} />
      ) : page === 'subjects' ? (
        <div className="subjects">
          <button className="quiz-x" onClick={goHome}>Home</button>
          <h1>My subjects</h1>
          <div className="subjects-grid">
            {s.subjects.map((x) => {
              const due = s.tasks.filter((t) => t.subjectId === x.id && !t.done).sort((a, b) => a.due - b.due)[0]
              const n = s.sources.filter((y) => y.subjectId === x.id).length
              return (
                <button key={x.id} className="subject-card" onClick={() => openSubject(x.id)}>
                  <span className="subject-icon" style={{ color: accent(x.color) }}><FileGlyph kind="folder" /></span>
                  <b>{x.name}</b>
                  <span>{n} note{n === 1 ? '' : 's'}{due ? ` · ${due.title}` : ''}</span>
                </button>
              )
            })}
            {newSub ? (
              <form className="subject-card subject-make" onSubmit={(e) => { e.preventDefault(); if (newSub.name.trim()) { openSubject(addSubject(newSub.name, newSub.color)); setNewSub(null) } }}>
                <span className="subject-icon" style={{ color: accent(newSub.color) }}><FileGlyph kind="folder" /></span>
                <input autoFocus value={newSub.name} onChange={(e) => setNewSub({ ...newSub, name: e.target.value })} placeholder="Subject name" aria-label="Subject name" maxLength={30} />
                <div className="subj-colors">
                  {(Object.keys(THEMES) as ThemeName[]).map((t) => (
                    <button type="button" key={t} aria-label={THEMES[t].label} aria-pressed={newSub.color === t} className={newSub.color === t ? 'on' : ''} style={{ background: accent(t) }} onClick={() => setNewSub({ ...newSub, color: t })} />
                  ))}
                </div>
                <div className="subj-new-actions">
                  <button type="button" className="chip" onClick={() => setNewSub(null)}>Cancel</button>
                  <button className="chip on" disabled={!newSub.name.trim()}>Create</button>
                </div>
              </form>
            ) : (
              <button className="subject-card subject-add" onClick={() => setNewSub({ name: '', color: 'blue' })}>
                <span className="subject-plus">+</span><b>New subject</b>
              </button>
            )}
          </div>
        </div>
      ) : page === 'subject' ? (
        <SubjectPage subjectId={subId} onBack={openSubjects} chapter={chapter} onChapter={setChapter} onQuiz={() => setPage('quiz')}
          onOpen={(id) => { if (!s.sources.find((x) => x.id === id)?.text) setEditing(id); openNote(id) }} />
      ) : (
        <div className="home-center">
          {blob}
          <h1 className="home-line">{next ? next.title : fresh ? `Learn: ${fresh.title}` : 'All caught up.'}</h1>
          {next ? <button className="cap blue home-go" onClick={start}>Start</button>
            : fresh && <button className="cap blue home-go" onClick={() => { setSubId(fresh.subjectId); setPage('quiz') }}>Start</button>}
        </div>
      )}

      <div className="composer-wrap">
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text) }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={scopeName ? `Ask ${name} about ${scopeName}` : `Ask ${name}`} aria-label={`Ask ${name}`} />
          <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
        </form>
        {chatting && <div className="warn">{name} can make mistakes. Check important answers.</div>}
      </div>
      </main>
      {note && split && (
        <section className="stage side-card" aria-label="Side by side">
          <button className="split-btn" onClick={() => setSplit(null)} aria-label="Close side by side"><Close /></button>
          {splitNote ? <article className="note">{noteBody(splitNote)}</article> : (
            <div className="split-pick">
              <h2>Open beside</h2>
              {s.sources.filter((x) => x.id !== note.id).map((x) => (
                <button key={x.id} className="sb-row" onClick={() => setSplit(x.id)}>
                  <span className="grow">{x.title}</span><span className="sb-kind">{s.subjects.find((y) => y.id === x.subjectId)?.name}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {custom && <BlobSettings onClose={() => setCustom(false)} />}
    </MotionHome>
  )
}
