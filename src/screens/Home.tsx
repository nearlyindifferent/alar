import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { FileGlyph } from '../anim/FileGlyph'
import { MotionHome } from '../anim/MotionHome'
import { reduced, useSidebar } from '../anim/motion'
import { askBlob, setBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { makePlan } from '../lib/planner'
import { dragKey, setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { noteFromChat, updateNote } from '../lib/subjects'
import { accent } from '../lib/theme'
import { Rich } from '../components/Rich'
import { ArrowUp, Close } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import { Journey } from './Journey'
import { SubjectPage } from './SubjectPage'
import { Subjects } from './Subjects'
import { Quiz } from './Quiz'
import { DEFAULT_RATING } from '../lib/journey'
import type { Source } from '../lib/types'

const Draw = lazy(() => import('./Draw'))

/** Tabs. The first tab is always My subjects (organise first). A subject opens as its own tab; notes open as tabs too.
 * Blob is in the ask box everywhere and only talks about what is open: the note, the subject, or its chapter. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const [side, setSide] = useState(() => new URLSearchParams(location.search).has('side'))
  const [tabs, setTabs] = useState<string[]>([]) // 's:<subjectId>' or 'n:<noteId>'
  const [active, setActive] = useState('home')
  const [chapter, setChapter] = useState<Record<string, string | null>>({})
  const [quiz, setQuiz] = useState<Record<string, string | true>>({}) // subjectId -> topic, or true for mixed
  const [journey, setJourney] = useState<Record<string, { chapter?: string } | undefined>>({}) // subjectId -> active chapter journey
  const [editing, setEditing] = useState<string | null>(null)
  const [custom, setCustom] = useState(false)
  const [split, setSplit] = useState<string | null | 'pick'>(null)
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState(false) // in a note, Blob waits in the corner until tapped
  const [dropping, setDropping] = useState(false)
  const [lastScope, setLastScope] = useState<{ sub?: string; chapter?: string }>({}) // the chat keeps the scope it was started in
  const end = useRef<HTMLDivElement>(null)

  const note = active.startsWith('n:') ? s.sources.find((x) => x.id === active.slice(2)) : undefined
  const subId = active.startsWith('s:') ? active.slice(2) : note?.subjectId ?? tabs.find((t) => t.startsWith('s:'))?.slice(2) ?? s.subjects[0]?.id ?? ''
  const sub = s.subjects.find((x) => x.id === subId)
  const sidebar = useSidebar(side, subId)
  const subjectNotes = s.sources.filter((x) => x.subjectId === subId)
  const newest = subjectNotes.reduce<Source | undefined>((last, n) => !last || n.addedAt > last.addedAt ? n : last, undefined)
  const notes = subjectNotes.filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
  const splitNote = s.sources.find((x) => x.id === split)
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])
  const fresh = next ? undefined : s.sources.reduce<Source | undefined>((l, n) => !l || n.addedAt > l.addedAt ? n : l, undefined)
  const chatting = active === 'chat'
  const name = s.settings.blobName

  useEffect(() => { end.current?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' }) }, [b.msgs.length, b.mood])

  const open = (key: string) => { setTabs((t) => (t.includes(key) ? t : [...t, key])); setActive(key); if (innerWidth < 700) setSide(false) }
  const openSubject = (id: string) => open('s:' + id)
  const openNote = (id: string) => open('n:' + id)
  const closeTab = (key: string) => {
    const rest = tabs.filter((x) => x !== key)
    setTabs(rest)
    if (active === key) setActive(rest[tabs.indexOf(key) - 1] ?? 'home')
  }
  const startQuiz = (subjectId: string, topic?: string) => {
    setJourney((m) => ({ ...m, [subjectId]: undefined }))
    setQuiz((m) => ({ ...m, [subjectId]: topic ?? true }))
    openSubject(subjectId)
  }

  // What Blob may talk about: the open note (its subject and chapter), else the open subject and chapter, else everything.
  const scopeSub = active === 'home' ? undefined : active === 'chat' ? lastScope.sub : subId
  const scopeChapter = active === 'chat' ? lastScope.chapter : note ? note.chapter : active.startsWith('s:') ? chapter[subId] ?? undefined : undefined
  const scopeName = scopeChapter ?? (note ? 'this note' : scopeSub ? s.subjects.find((x) => x.id === scopeSub)?.name : undefined)
  const send = async (t: string) => {
    if (!t.trim()) return
    setLastScope({ sub: scopeSub, chapter: scopeChapter }); setText(''); setAsking(false)
    const image = note?.scene ? await import('./Draw').then((m) => m.drawingPng(note.scene)) : undefined
    void askBlob(t.trim(), scopeSub, scopeChapter, image); open('chat')
  }
  const saveChat = () => {
    const sub = lastScope.sub ?? s.subjects[0]?.id
    if (sub && b.msgs.length) openNote(noteFromChat(sub, b.msgs, lastScope.chapter))
  }
  const start = () => {
    if (next?.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else if (next) startQuiz(next.subjectId, next.topic)
    else if (fresh) startQuiz(fresh.subjectId)
  }
  const blob = (size: number) => (
    <button className="blob-btn" onClick={() => setCustom(true)} aria-label={`Customise ${name}`}>
      <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={size} />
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
      {n.kind === 'text' && <Suspense fallback={<div className="draw" />}><Draw key={n.id} note={n} /></Suspense>}
    </>
  )
  const rating = typeof s.rating === 'number' ? s.rating : DEFAULT_RATING
  const nextUp = (
    <div className="next-strip">
      {blob(76)}
      <div className="grow">
        <span>Next up</span>
        <b>{next ? next.title : fresh ? `Learn: ${fresh.title}` : 'All caught up.'}</b>
      </div>
      <div className="next-rating" aria-label={`Rating ${rating}`}>
        <span>Rating</span>
        <b>{rating}</b>
      </div>
      {(next || fresh) && <button className="cap blue home-go" onClick={start}>Start</button>}
    </div>
  )

  return (
    <MotionHome side={side} split={!!note && !!split} tabs={tabs} subject={subId} pick={false}>
      <button className="side-btn" onClick={() => setSide(!side)} aria-label={side ? 'Hide sidebar' : 'Show sidebar'} aria-expanded={side}><span /><span /></button>
      {sidebar.mounted && (
        <nav ref={sidebar.ref} inert={!side} className="sidebar" aria-label="Notes">
          <input className="sb-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes" />
          <button className="sb-row sb-new" onClick={() => { setBlob({ msgs: [] }); setLastScope({}); open('chat') }}>New chat</button>
          <div className="sb-list" key={subId}>
            {notes.map((n) => (
              <button key={n.id} {...dragKey('n:' + n.id)} data-newest={n === newest || undefined} className={`sb-row ${note?.id === n.id ? 'on' : ''}`} onClick={() => openNote(n.id)}>
                <FileGlyph kind="file" />
                <span className="grow">{n.title}</span>
              </button>
            ))}
            {!notes.length && <div className="sb-empty">{q ? 'No notes match.' : 'No notes yet.'}</div>}
          </div>
          <div className="sb-foot">{sub?.name ?? 'No subjects'}</div>
        </nav>
      )}
      <main className="stage chatting">
        <div className={`tabs ${dropping ? 'dropping' : ''}`} role="tablist"
          onDragOver={(e) => { if (e.dataTransfer.types.includes('text/alar-tab')) { e.preventDefault(); setDropping(true) } }}
          onDragLeave={() => setDropping(false)}
          onDrop={(e) => { e.preventDefault(); setDropping(false); const k = e.dataTransfer.getData('text/alar-tab'); if (k) open(k) }}>
          <button role="tab" aria-selected={active === 'home'} aria-label="My subjects" title="My subjects" className={`tab tab-icon ${active === 'home' ? 'on' : ''}`} onClick={() => setActive('home')}>
            <span className="tab-home"><FileGlyph kind="folder" /></span><LiquidBlob mood="idle" size={24} compact />
          </button>
          {tabs.map((key) => {
            if (key === 'chat') return (
              <div key={key} role="tab" aria-selected={active === key} className={`tab ${active === key ? 'on' : ''}`}>
                <button onClick={() => setActive(key)}><i className="tab-dot" style={{ background: 'var(--accent)' }} />{name}</button>
                <button className="tab-x" onClick={() => { closeTab(key); setBlob({ msgs: [] }) }} aria-label="Close chat">×</button>
              </div>
            )
            const isNote = key.startsWith('n:')
            const item = isNote ? s.sources.find((x) => x.id === key.slice(2)) : s.subjects.find((x) => x.id === key.slice(2))
            if (!item) return null
            const label = 'title' in item ? item.title : item.name
            return (
              <div key={key} role="tab" aria-selected={active === key} className={`tab ${active === key ? 'on' : ''}`}>
                <button onClick={() => setActive(key)}>
                  {isNote ? <FileGlyph kind="file" height={17} /> : <i className="tab-dot" style={{ background: accent((item as { color: Parameters<typeof accent>[0] }).color) }} />}
                  {label}
                </button>
                <button className="tab-x" onClick={() => closeTab(key)} aria-label={`Close ${label}`}>×</button>
              </div>
            )
          })}
        </div>

        {note ? (
          <>
            {!split && (
              <button className="split-btn" onClick={() => setSplit('pick')} aria-label="Open a note side by side" title="Side by side">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M12 4v16" /></svg>
              </button>
            )}
            <article className="note">{noteBody(note)}</article>
          </>
        ) : active.startsWith('s:') && sub ? (
          journey[subId] ? (
            <Journey
              key={`${subId}::${journey[subId]?.chapter ?? ''}`}
              subjectId={subId}
              chapter={journey[subId]?.chapter}
              onClose={() => setJourney((m) => ({ ...m, [subId]: undefined }))}
            />
          ) : quiz[subId] ? (
            <Quiz key={subId} subjectId={subId} topic={quiz[subId] === true ? undefined : (quiz[subId] as string)} onClose={() => setQuiz((m) => ({ ...m, [subId]: '' }))} />
          ) : (
            <SubjectPage subjectId={subId} chapter={chapter[subId] ?? null} onChapter={(c) => setChapter((m) => ({ ...m, [subId]: c }))}
              onQuiz={() => setQuiz((m) => ({ ...m, [subId]: true }))}
              onPlay={(ch) => setJourney((m) => ({ ...m, [subId]: { chapter: ch } }))}
              onBack={() => setActive('home')}
              onOpen={(id) => { if (!s.sources.find((x) => x.id === id)?.text) setEditing(id); openNote(id) }} />
          )
        ) : chatting ? (
          <>
            <header className="chat-top">{blob(64)}<span className="chat-name">{name}</span>
              {b.msgs.some((m) => m.role === 'assistant') && <button className="chip chat-save" onClick={saveChat}>Save as note</button>}
            </header>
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
        ) : (
          <Subjects top={nextUp} onOpen={openSubject} />
        )}

        {note && (
          <button className="note-blob" onClick={() => setAsking(!asking)} aria-label={`Ask ${name}`} aria-expanded={asking}>
            <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={72} />
          </button>
        )}
        {(!note || asking) && <div className={`composer-wrap ${note ? 'corner' : ''}`}>
          <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
            <input autoFocus={!!note} value={text} onChange={(e) => setText(e.target.value)} placeholder={scopeName ? `Ask ${name} about ${scopeName}` : `Ask ${name}`} aria-label={`Ask ${name}`} />
            <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
          </form>
          {chatting && <div className="warn">{name} can make mistakes. Check important answers.</div>}
          {note?.scene && note.scene !== '[]' && <div className="warn">{name} will look at your drawing too.</div>}
        </div>}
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
