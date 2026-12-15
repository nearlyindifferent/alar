import { useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { askBlob, setBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { makePlan } from '../lib/planner'
import { go, setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { Rich } from '../components/Rich'
import { ArrowUp } from '../components/icons'

/** Home: subject folders with their notes in the sidebar; the stage shows the next thing, the chat, or an open note. Blob is always in the ask box. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const [side, setSide] = useState(() => new URLSearchParams(location.search).has('side'))
  const [openSub, setOpenSub] = useState<string | null>(null)
  const [noteId, setNoteId] = useState<string | null>(null)
  const note = s.sources.find((x) => x.id === noteId)
  const end = useRef<HTMLDivElement>(null)
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])
  const chatting = b.msgs.length > 0
  const name = s.settings.blobName

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [b.msgs.length, b.mood])

  const send = (t: string) => { if (t.trim()) { void askBlob(t.trim(), note?.subjectId); setText(''); setNoteId(null) } }
  const start = () => {
    if (!next) return
    if (next.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else go({ screen: 'learning', quiz: { subjectId: next.subjectId, topic: next.topic, count: 3 } })
  }
  const blob = <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={chatting ? 64 : 180} />

  return (
    <div className={`home ${side ? 'side-open' : ''}`}>
      <button className="side-btn" onClick={() => setSide(!side)} aria-label={side ? 'Hide sidebar' : 'Show sidebar'} aria-expanded={side}><span /><span /></button>
      {side && (
        <nav className="sidebar" aria-label="Subjects">
          <div className="sb-brand">alar</div>
          <button className="sb-new" onClick={() => { setBlob({ msgs: [] }); setNoteId(null) }}>New chat</button>
          <div className="sb-head">Subjects</div>
          {s.subjects.map((sub) => {
            const notes = s.sources.filter((x) => x.subjectId === sub.id)
            const open = openSub === sub.id
            return (
              <div key={sub.id}>
                <button className={`sb-folder ${open ? 'open' : ''}`} onClick={() => setOpenSub(open ? null : sub.id)} aria-expanded={open}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
                  <span className="grow">{sub.name}</span><span className="sb-count">{notes.length}</span>
                </button>
                {open && notes.map((n) => (
                  <button key={n.id} className={`sb-note ${noteId === n.id ? 'on' : ''}`} onClick={() => { setNoteId(n.id); if (innerWidth < 700) setSide(false) }}>{n.title}</button>
                ))}
              </div>
            )
          })}
        </nav>
      )}
      <main className={`stage ${chatting || note ? 'chatting' : ''}`}>
      {note ? (
        <article className="note">
          <div className="note-sub">{s.subjects.find((x) => x.id === note.subjectId)?.name}</div>
          <h1>{note.title}</h1>
          {note.text.split('\n').filter(Boolean).map((l, i) => <p key={i}><Rich text={l} subjectId={note.subjectId} /></p>)}
        </article>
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
    </div>
  )
}
