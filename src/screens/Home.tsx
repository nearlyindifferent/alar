import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { AnimatedLogo } from '../anim/AnimatedLogo'
import { FileGlyph } from '../anim/FileGlyph'
import { reduced } from '../anim/motion'
import { changeSubject, convertChat, fitBoard, openSource, toggleBlob } from '../anim/workspaceMotion'
import { askBlob, explainNote, setBlob, useBlob } from '../lib/blob'
import { say } from '../lib/voice'
import type { Source } from '../lib/types'
import { checkMaths } from '../lib/check'
import { useAlar } from '../lib/store'
import { noteFromChat, updateNote } from '../lib/subjects'
import { Rich } from '../components/Rich'
import { ArrowUp, Close } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import { Learn, Sources } from './SubjectPage'
import { Subjects } from './Subjects'
import { Journey } from './Journey'
import { Work } from './Work'

const Draw = lazy(() => import('./Draw'))

/** Two levels, like NotebookLM. My subjects is a page of its own. Opening a subject takes you inside it:
 * sources on the left, the Learn path or an open note in the middle, tabs only for that subject's notes,
 * and Blob waiting in the top-right corner. */
export function Home() {
  const s = useAlar((x) => x)
  const [subId, setSubId] = useState<string | null>(null)
  const [tabs, setTabs] = useState<string[]>([]) // note ids
  const [open, setOpen] = useState<string | null>(null) // note id, or null for the Learn path
  const [playing, setPlaying] = useState<{ chapter?: string } | null>(null)
  const [side, setSide] = useState(() => innerWidth > 700)
  const [blobOpen, setBlobOpen] = useState(false)
  const [custom, setCustom] = useState(false)
  const [page, setPage] = useState<'subjects' | 'work'>('subjects')
  const [tips, setTips] = useState(() => !localStorage.getItem('alar.tips.seen'))
  const [learn, setLearn] = useState(false) // false: Blob waits in the middle; true: the Learn path
  const [explaining, setExplaining] = useState<string | null>(null) // note id Blob is explaining out loud
  useLayoutEffect(() => {
    if (open) document.querySelector('.ws .tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [open, side])
  useEffect(() => { // a source link in Blob's answer opens that source
    const on = (e: Event) => {
      const n = s.sources.find((x) => x.id === (e as CustomEvent<string>).detail)
      if (n) { setSubId(n.subjectId); setTabs((t) => (t.includes(n.id) ? t : [...t, n.id])); setOpen(n.id) }
    }
    addEventListener('alar:open', on)
    return () => removeEventListener('alar:open', on)
  }, [s.sources])

  const sub = s.subjects.find((x) => x.id === subId)
  const enter = (id: string, card: HTMLElement | null) => changeSubject(card, () => {
    setSubId(id); setTabs([]); setOpen(null); setPlaying(null); setLearn(false); setExplaining(null); setSide(innerWidth > 700)
    setBlobOpen(false); setBlob({ msgs: [] })
  })
  // Keep the grid and its scroll position underneath the workspace for the return trip.
  const grid = (
    <div className="home-subjects" inert={!!sub}>
      <header className="brand"><AnimatedLogo size={34} play="intro" /><span>alar</span>
        <nav className="top-nav" aria-label="Main">
          <button className={page === 'subjects' ? 'on' : ''} aria-current={page === 'subjects'} onClick={() => setPage('subjects')}>My subjects</button>
          <button className={page === 'work' ? 'on' : ''} aria-current={page === 'work'} onClick={() => setPage('work')}>My work</button>
        </nav>
      </header>
      {tips && page === 'subjects' && (
        <ol className="tips" aria-label="How Alar works">
          <li><b>1</b><span>Make a subject and add your notes to it.</span></li>
          <li><b>2</b><span>Put homework and tests in <em>My work</em>. {s.settings.blobName} plans what to do first.</span></li>
          <li><b>3</b><span>Open a subject to ask {s.settings.blobName}, or play the <em>Learn</em> levels.</span></li>
          <button className="bp-x" onClick={() => { localStorage.setItem('alar.tips.seen', '1'); setTips(false) }} aria-label="Hide tips"><Close /></button>
        </ol>
      )}
      {page === 'work' ? <Work onOpenSubject={(id) => enter(id, null)} /> : <Subjects onOpen={enter} />}
    </div>
  )
  if (!sub) return grid

  const note = s.sources.find((x) => x.id === open && x.subjectId === sub.id)
  const subTabs = tabs.filter((id) => s.sources.some((x) => x.id === id && x.subjectId === sub.id))
  const openNote = (id: string) => { setTabs((t) => (t.includes(id) ? t : [...t, id])); setOpen(id); if (innerWidth <= 700) setSide(false) }
  const back = () => {
    const card = document.querySelector<HTMLElement>(`[data-subject="${CSS.escape(sub.id)}"]`)
    changeSubject(card, () => setSubId(null), true)
  }
  const closeTab = (id: string) => {
    const rest = subTabs.filter((x) => x !== id)
    setTabs((t) => t.filter((x) => x !== id))
    if (open === id) setOpen(rest[subTabs.indexOf(id) - 1] ?? rest[0] ?? null)
  }

  const workspace = (
    <div className={`home ws ${side ? 'side-open' : ''}`}>
      <button className="side-btn" onClick={() => setSide(!side)} aria-label={side ? 'Hide sources' : 'Show sources'} aria-expanded={side}><span /><span /></button>
      {side && <Sources subjectId={sub.id} open={note?.id} learning={!note && learn}
        onLearn={() => { setOpen(null); setPlaying(null); setLearn(true); if (innerWidth <= 700) setSide(false) }}
        onOpen={(id, row) => openSource(row, () => openNote(id))} onBack={back} />}

      <main className="ws-main">
        <div className="tabs" role="tablist" aria-label="Open notes"
          onDragOver={(e) => { if (e.dataTransfer.types.includes('text/alar-tab')) e.preventDefault() }}
          onDrop={(e) => { const id = e.dataTransfer.getData('text/alar-tab'); if (id) openNote(id) }}>
          {subTabs.map((id) => {
            const n = s.sources.find((x) => x.id === id)!
            return (
              <div key={id} role="tab" aria-selected={open === id} className={`tab ${open === id ? 'on' : ''}`}>
                <button onClick={() => setOpen(id)}><FileGlyph kind="file" height={17} />{n.title}</button>
                <button className="tab-x" onClick={() => closeTab(id)} aria-label={`Close ${n.title}`}>×</button>
              </div>
            )
          })}
        </div>

        {note ? (
          note.kind === 'text' ? (
            <div className="note-board" key={note.id} ref={fitBoard}>
              <div className="note-head">
                <span className="note-sub">{sub.name}{note.chapter ? ` · ${note.chapter}` : ''}</span>
                <input className="note-title" value={note.title} onChange={(e) => updateNote(note.id, { title: e.target.value })} aria-label="Note title" />
              </div>
              <Suspense fallback={<div className="draw" />}><Draw note={note} /></Suspense>
              {explaining === note.id && <Explain note={note} onAsk={() => { setExplaining(null); setBlobOpen(true) }} onClose={() => setExplaining(null)} />}
            </div>
          ) : (
            <article className="note">
              <div className="note-sub">{sub.name}{note.chapter ? ` · ${note.chapter}` : ''}</div>
              <h1>{note.title}</h1>
              {note.text.split('\n').filter(Boolean).map((l, i) => <div key={i} className="note-p"><Rich text={l} subjectId={note.subjectId} /></div>)}
            </article>
          )
        ) : playing ? (
          <Journey key={playing.chapter ?? ''} subjectId={sub.id} chapter={playing.chapter} onClose={() => setPlaying(null)} />
        ) : learn ? (
          <Learn subjectId={sub.id} onPlay={(c) => setPlaying({ chapter: c })} />
        ) : (
          <SubjectHome name={sub.name} onAsk={(t) => { void askBlob(t, sub.id); setBlobOpen(true) }} onLearn={() => setLearn(true)} />
        )}
      </main>

      {blobOpen
        ? <BlobPanel subjectId={sub.id} chapter={note?.chapter ?? playing?.chapter} scene={note?.scene} noteName={note ? 'this note' : sub.name}
            onClose={() => setBlobOpen(false)} onCustomise={() => setCustom(true)} onNote={openNote} />
        : (note || playing || learn) && explaining !== note?.id && (
          <button className="blob-orb" onClick={() => note ? setExplaining(note.id) : toggleBlob(() => setBlobOpen(true))}
            aria-label={note ? `${s.settings.blobName}, explain this note` : `Ask ${s.settings.blobName}`} title={note ? 'Explain this note' : undefined}>
            <LiquidBlob mood="idle" size={46} compact />
          </button>)}
      {custom && <BlobSettings onClose={() => setCustom(false)} />}
    </div>
  )
  return <>{grid}{workspace}</>
}

/** Opening a subject: Blob waits in the middle, like a fresh chat. Asking moves the chat into the right-hand column. */
function SubjectHome({ name, onAsk, onLearn }: { name: string; onAsk: (t: string) => void; onLearn: () => void }) {
  const blobName = useAlar((s) => s.settings.blobName)
  const [text, setText] = useState('')
  return (
    <div className="subject-home">
      <LiquidBlob mood="idle" size={120} />
      <h1>What shall we study in {name}?</h1>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAsk(text.trim()); setText('') } }}>
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${blobName} about ${name}`} aria-label={`Ask ${blobName}`} />
        <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
      </form>
      <button className="chip" onClick={onLearn}>Or play the Learn path</button>
    </div>
  )
}

/** Blob comes onto the note and talks the student through it out loud (ElevenLabs, or the browser voice), with captions. */
function Explain({ note, onAsk, onClose }: { note: Source; onAsk: () => void; onClose: () => void }) {
  const name = useAlar((s) => s.settings.blobName)
  const [line, setLine] = useState('')
  const [state, setState] = useState<'thinking' | 'talking' | 'done'>('thinking')
  useEffect(() => {
    let stop = () => {}
    let live = true
    void (async () => {
      const image = note.scene ? await import('./Draw').then((m) => m.drawingPng(note.scene)) : undefined
      const text = await explainNote(note, image)
      if (!live) return
      setState('talking')
      stop = say(text, setLine, () => setState('done'))
    })()
    return () => { live = false; stop() }
    // Explain once per opening; edits to the note while Blob talks do not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id])
  return (
    <div className="explain" role="status" aria-live="polite">
      <LiquidBlob mood={state === 'thinking' ? 'thinking' : state === 'talking' ? 'talking' : 'happy'} size={84} />
      <p className="grow">{state === 'thinking' ? `${name} is reading your note...` : line || '...'}<small>{name} can make mistakes. Check important answers.</small></p>
      <button className="chip" onClick={onAsk}>Ask a question</button>
      <button className="bp-x" onClick={onClose} aria-label="Stop explaining"><Close /></button>
    </div>
  )
}

type PanelProps = { subjectId: string; chapter?: string; scene?: string; noteName: string; onClose: () => void; onCustomise: () => void; onNote: (id: string) => void }

/** Blob grows out of the corner into this panel. One chat per subject; the + menu turns the chat into a note. */
function BlobPanel({ subjectId, chapter, scene, noteName, onClose, onCustomise, onNote }: PanelProps) {
  const name = useAlar((s) => s.settings.blobName)
  const b = useBlob()
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [how, setHow] = useState(false)
  const [checks, setChecks] = useState<Record<string, string[]>>({})
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' }) }, [b.msgs.length, b.mood])

  const send = async (t: string) => {
    if (!t.trim()) return
    setText('')
    const image = scene ? await import('./Draw').then((m) => m.drawingPng(scene)) : undefined
    void askBlob(t.trim(), subjectId, chapter, image)
  }
  const toNote = () => {
    if (!b.msgs.length) return
    setMenu(false)
    const id = noteFromChat(subjectId, b.msgs, chapter)
    convertChat(() => { onNote(id); setBlob({ msgs: [] }); onClose() })
  }

  return (
    <section className="blob-panel" aria-label={name}>
      <div className="bp-content">
        <header className="bp-head">
          <button className="blob-btn" onClick={onCustomise} aria-label={`Customise ${name}`}><LiquidBlob mood={b.status ? 'thinking' : b.mood} size={56} /></button>
          <b className="grow">{name}</b>
          <button className="chip" onClick={() => setBlob({ msgs: [] })} disabled={!b.msgs.length}>New chat</button>
          <button className="bp-x" onClick={() => toggleBlob(onClose, true)} aria-label={`Close ${name}`}><Close /></button>
        </header>
        <div className="bp-chat">
          {!b.msgs.length && <div className="bp-empty">Ask me anything about {noteName}.</div>}
          {b.msgs.map((m, i) => m.role === 'user'
            ? <div key={m.id} className="msg-user">{m.content}</div>
            : <div key={m.id} className="msg-ai">
                <Rich text={m.content} subjectId={m.subjectId} />
                <div className="msg-meta">
                  <button onClick={() => setChecks((c) => ({ ...c, [m.id]: checkMaths(b.msgs.slice(0, i).reverse().find((x) => x.role === 'user' && x.content.includes('='))?.content ?? '', m.content) }))}>Check maths</button>
                  {m.brain === 'rules' && <span>Offline mode</span>}
                </div>
                {checks[m.id] && <div className="msg-meta">{checks[m.id].length ? `Calculator check: ${checks[m.id].join('; ')}` : 'Nothing numeric to check.'}</div>}
              </div>)}
          {b.mood === 'thinking' && <div className="msg-ai muted">{name} is thinking...</div>}
          <div ref={end} />
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
          <button type="button" className="bp-plus" onClick={() => setMenu(!menu)} aria-label="More" aria-expanded={menu}>+</button>
          {menu && (
            <div className="bp-menu" role="menu">
              <button type="button" role="menuitem" onClick={toNote} disabled={!b.msgs.length}>Turn this chat into a note</button>
            </div>
          )}
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${name} about ${noteName}`} aria-label={`Ask ${name}`} />
          <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
        </form>
        <div className="warn">{name} can make mistakes. Check important answers. <button className="bp-how" onClick={() => setHow(!how)}>How {name} works</button></div>
        {how && (
          <div className="bp-howtext">
            With live AI on, {name} sends your question and only this subject's notes (and your drawing, if you have one) to an AI model, so answers stay about what you study. If the AI is down, {name} uses offline rules: it solves quadratics step by step, finds the sentence in your notes that matches your words, and plans from your deadlines and quiz scores. Answers marked "Offline mode" come from those rules. Quiz questions marked "checked by our team" were checked by us; ones marked "made by AI" were not.
          </div>
        )}
      </div>
    </section>
  )
}
