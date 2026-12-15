import { useEffect, useRef, useState } from 'react'
import { askBlob, setBlob, useBlob } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { setState, useAlar } from '../lib/store'
import { Mascot } from './Mascot'
import { Rich } from './Rich'
import { ArrowUp, Close } from './icons'
import type { Settings } from '../lib/types'

const BRAIN_LABEL = { openrouter: 'Live AI', codex: 'Live AI (Codex)', rules: 'Offline mode (rules)' }
const STYLES: Settings['answerStyle'][] = ['socratic', 'concise', 'friendly', 'critique']

/** Blob: one character at the top centre. Pill when quiet, panel when talking. */
export function BlobBar({ subjectId }: { subjectId?: string }) {
  const b = useBlob()
  const settings = useAlar((s) => s.settings)
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [b.msgs.length, b.mood])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBlob({ open: true }) }
      if (e.key === 'Escape') setBlob({ open: false })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const send = (t = text) => {
    if (!t.trim()) return
    setText('')
    void askBlob(t.trim(), subjectId)
  }
  const pillText = b.status || (b.mood === 'thinking' ? 'Thinking...' : `Ask ${settings.blobName} anything`)

  return (
    <div className="blob-wrap">
      <button className="pill" onClick={() => setBlob({ open: !b.open })} aria-expanded={b.open}>
        <span className="mini-blob"><Mascot mood={b.status ? 'thinking' : b.mood} size={52} /></span>
        <span className="pill-text">{pillText}</span>
        <span className="pill-text" style={{ opacity: 0.4, marginLeft: 6 }}>Ctrl K</span>
      </button>

      {b.open && (
        <div className="panel" role="dialog" aria-label={settings.blobName}>
          <div className="panel-head">
            <span className="label">{settings.blobName}</span>
            <span className="grow" />
            <div className="chips">
              {STYLES.map((st) => (
                <button key={st} className={`chip ${settings.answerStyle === st ? 'on' : ''}`} style={{ padding: '3px 10px', fontSize: 12 }}
                  onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, answerStyle: st } }))}>
                  {st[0].toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
            <button className={`chip ${settings.voice ? 'on' : ''}`} style={{ padding: '3px 10px', fontSize: 12 }} title="Blob speaks its answers"
              onClick={() => { setState((s) => ({ ...s, settings: { ...s.settings, voice: !s.settings.voice } })); speechSynthesis?.cancel() }}>
              Voice {settings.voice ? 'on' : 'off'}
            </button>
            <button className="x" onClick={() => setBlob({ open: false })} aria-label="Close"><Close /></button>
          </div>

          <div className="msgs">
            {!b.msgs.length && (
              <div className="muted" style={{ textAlign: 'center', padding: '18px 0' }}>
                <Mascot mood="happy" size={110} />
                <p>I answer from your own notes, and I'll show you where.</p>
                <div className="chips" style={{ justifyContent: 'center' }}>
                  {['What should I study next?', 'Solve x^2 - 5x + 6 = 0', 'Explain F = ma from my notes'].map((q) => (
                    <button key={q} className="chip" onClick={() => send(q)}>{q}</button>
                  ))}
                </div>
              </div>
            )}
            {b.msgs.map((m, i) =>
              m.role === 'user' ? (
                <div key={m.id} className="msg-user">{m.content}</div>
              ) : (
                <div key={m.id} className="msg-ai">
                  <Rich text={m.content} subjectId={m.subjectId} />
                  <div className="msg-meta">
                    <span>{BRAIN_LABEL[m.brain ?? 'rules']}</span>
                    <button onClick={() => setChecks((c) => ({ ...c, [m.id]: checkMaths(b.msgs.slice(0, i).reverse().find((x) => x.role === 'user' && x.content.includes('='))?.content ?? '', m.content) }))}>Check maths</button>
                    <button onClick={() => send('show me the full working')}>Show me</button>
                  </div>
                  {checks[m.id] && (
                    <div className="msg-meta" style={{ color: 'var(--ink-2)' }}>
                      {checks[m.id].length ? `Calculator check: ${checks[m.id].join('; ')}` : 'Nothing numeric to check in this answer.'}
                    </div>
                  )}
                </div>
              ),
            )}
            {b.mood === 'thinking' && <div className="muted" style={{ fontSize: 13 }}>{settings.blobName} is thinking...</div>}
            <div ref={end} />
          </div>

          <div className="panel-foot">
            <form className="ask" onSubmit={(e) => { e.preventDefault(); send() }}>
              <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${settings.blobName}...`} />
              <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
            </form>
            <div className="warn">{settings.blobName} can make mistakes. Check important answers.</div>
          </div>
        </div>
      )}
    </div>
  )
}
