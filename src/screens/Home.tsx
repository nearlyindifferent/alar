import { useEffect, useMemo, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { askBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { makePlan } from '../lib/planner'
import { go, setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { Rich } from '../components/Rich'
import { ArrowUp } from '../components/icons'

/** Home is the chat. Empty: Blob, the next thing, Start. Once you ask: Blob moves up, the talk happens here. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const end = useRef<HTMLDivElement>(null)
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])
  const chatting = b.msgs.length > 0
  const name = s.settings.blobName

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [b.msgs.length, b.mood])

  const send = (t: string) => { if (t.trim()) { void askBlob(t.trim()); setText('') } }
  const start = () => {
    if (!next) return
    if (next.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else go({ screen: 'learning', quiz: { subjectId: next.subjectId, topic: next.topic, count: 3 } })
  }
  const blob = <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={chatting ? 64 : 180} />

  return (
    <div className={`home ${chatting ? 'chatting' : ''}`}>
      {chatting ? (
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
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${name}`} aria-label={`Ask ${name}`} />
          <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
        </form>
        {chatting && <div className="warn">{name} can make mistakes. Check important answers.</div>}
      </div>
    </div>
  )
}
