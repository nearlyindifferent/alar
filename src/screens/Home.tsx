import { useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { FileGlyph } from '../anim/FileGlyph'
import { MotionHome } from '../anim/MotionHome'
import { reduced, useSidebar } from '../anim/motion'
import { askBlob, setBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { makePlan } from '../lib/planner'
import { go, setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { Rich } from '../components/Rich'
import { ArrowUp, Close } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import type { Source } from '../lib/types'

/** Home: subject folders with their notes in the sidebar; the stage shows the next thing, the chat, or an open note. Blob is always in the ask box. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const [side, setSide] = useState(() => new URLSearchParams(location.search).has('side'))
  const [subId, setSubId] = useState(() => s.subjects[0]?.id ?? '')
  const sidebar = useSidebar(side, subId)
  const [pick, setPick] = useState(false)
  const [q, setQ] = useState('')
  const [tabs, setTabs] = useState<string[]>([])
  const [noteId, setNoteId] = useState<string | null>(null)
  const sub = s.subjects.find((x) => x.id === subId)
  const subjectNotes = s.sources.filter((x) => x.subjectId === subId)
  const newest = subjectNotes.reduce<Source | undefined>((last, n) => !last || n.addedAt > last.addedAt ? n : last, undefined)
  const notes = subjectNotes.filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
  const openNote = (id: string) => { setNoteId(id); setTabs((t) => (t.includes(id) ? t : [...t, id])); if (innerWidth < 700) setSide(false) }
  const closeTab = (id: string) => { setTabs((t) => t.filter((x) => x !== id)); if (noteId === id) setNoteId(null) }
  const note = s.sources.find((x) => x.id === noteId)
  const [custom, setCustom] = useState(false)
  const [split, setSplit] = useState<string | null | 'pick'>(null)
  const splitNote = s.sources.find((x) => x.id === split)
  const end = useRef<HTMLDivElement>(null)
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])
  const chatting = b.msgs.length > 0
  const name = s.settings.blobName

  useEffect(() => { end.current?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' }) }, [b.msgs.length, b.mood])

  const send = (t: string) => { if (t.trim()) { void askBlob(t.trim(), note?.subjectId); setText(''); setNoteId(null) } }
  const start = () => {
    if (!next) return
    if (next.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else go({ screen: 'learning', quiz: { subjectId: next.subjectId, topic: next.topic, count: 3 } })
  }
  const blob = (
    <button className="blob-btn" onClick={() => setCustom(true)} aria-label={`Customise ${name}`}>
      <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={chatting ? 64 : 180} />
    </button>
  )
  const noteBody = (n: Source) => (
    <>
      <div className="note-sub">{s.subjects.find((x) => x.id === n.subjectId)?.name}</div>
      <h1>{n.title}</h1>
      {n.text.split('\n').filter(Boolean).map((l, i) => <div key={i} className="note-p"><Rich text={l} subjectId={n.subjectId} /></div>)}
    </>
  )

  return (
    <MotionHome side={side} split={!!note && !!split} tabs={tabs} subject={subId} pick={pick}>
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
          {pick && (
            <div className="sb-pick" role="listbox" aria-label="Subjects">
              {s.subjects.map((x) => (
                <button key={x.id} role="option" aria-selected={x.id === subId} className={`sb-row ${x.id === subId ? 'on' : ''}`} onClick={() => { setSubId(x.id); setPick(false) }}>{x.name}</button>
              ))}
            </div>
          )}
          <button className="sb-subject" onClick={() => setPick(!pick)} aria-expanded={pick}>
            <b>{sub?.name ?? 'No subjects'}</b>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m7 15 5-5 5 5" /></svg>
            <span>{((n) => `${n} note${n === 1 ? '' : 's'}`)(s.sources.filter((x) => x.subjectId === subId).length)}</span>
          </button>
        </nav>
      )}
      <main className={`stage ${chatting || note ? 'chatting' : ''}`}>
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
      ) : (
        <div className="home-center">
          {blob}
          <h1 className="home-line">{next ? next.title : 'All caught up.'}</h1>
          {next && <button className="cap blue home-go" onClick={start}>Start</button>}
        </div>
      )}

      <div className="composer-wrap">
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text) }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={note ? `Ask ${name} about this note` : `Ask ${name}`} aria-label={`Ask ${name}`} />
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
