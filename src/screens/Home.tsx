import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { AnimatedLogo } from '../anim/AnimatedLogo'
import { FileGlyph } from '../anim/FileGlyph'
import { changeSubject, fitBoard, openSource } from '../anim/workspaceMotion'
import { useAlar } from '../lib/store'
import { addNote, addSource, updateNote } from '../lib/subjects'
import { readFile } from '../lib/readFile'
import { makeQuiz } from '../lib/blob'
import { Rich } from '../components/Rich'
import { ArrowUp, Close } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import { Learn, Sources } from './SubjectPage'
import { Subjects } from './Subjects'
import { Journey } from './Journey'
import { Work } from './Work'
import { Profile } from './Profile'
import { Parent } from './Parent'
import { cardTier, overallFromRating } from '../lib/profile'
import '../styles/game.css'

const Draw = lazy(() => import('./Draw'))

/** Two levels, like NotebookLM. My subjects (and My work) is a page of its own. Opening a subject takes you inside it:
 * sources on the left, and in the middle either Blob waiting for a question, the Learn path, or an open board.
 * A board is a note and a chat at once: Blob answers on it. */
export function Home() {
  const s = useAlar((x) => x)
  const [subId, setSubId] = useState<string | null>(null)
  const [tabs, setTabs] = useState<string[]>([]) // board ids
  const [open, setOpen] = useState<string | null>(null) // board id, or null
  const [playing, setPlaying] = useState<{ chapter?: string } | null>(null)
  const [side, setSide] = useState(() => innerWidth > 700)
  const [custom, setCustom] = useState(false)
  const [page, setPage] = useState<'subjects' | 'work' | 'profile'>('subjects')
  const [tips, setTips] = useState(() => !localStorage.getItem('alar.tips.seen'))
  const [learn, setLearn] = useState(false) // false: Blob waits in the middle; true: the Learn path
  const [reading, setReading] = useState(false) // a dropped file is being read
  const [firstAsk, setFirstAsk] = useState<{ id: string; q: string } | null>(null) // a question asked before its board existed
  const [parentView, setParentView] = useState(() => location.hash === '#parent')
  useEffect(() => {
    const onHash = () => setParentView(location.hash === '#parent')
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])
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

  if (parentView) {
    return (
      <Parent
        onBack={() => {
          location.hash = ''
          setParentView(false)
        }}
      />
    )
  }

  const sub = s.subjects.find((x) => x.id === subId)
  const enter = (id: string, card: HTMLElement | null) => changeSubject(card, () => {
    setSubId(id); setTabs([]); setOpen(null); setPlaying(null); setLearn(false); setSide(innerWidth > 700)
  })
  const enterLearn = (id: string, chapter?: string) => changeSubject(null, () => {
    setSubId(id); setTabs([]); setOpen(null); setLearn(true); setPlaying(chapter ? { chapter } : null); setSide(innerWidth > 700)
  })
  const overall = overallFromRating(s.rating)
  const tier = cardTier(overall)
  // Keep the grid and its scroll position underneath the workspace for the return trip.
  const grid = (
    <div className="home-subjects home-shell" inert={!!sub}>
      <aside className="rail" aria-label="Main">
        <button className="rail-brand" onClick={() => setPage('subjects')} aria-label="Alar home">
          <AnimatedLogo size={30} play="intro" />
          <span>alar</span>
        </button>
        <nav className="rail-nav" aria-label="Spaces">
          <button
            className={`rail-btn ${page === 'subjects' ? 'on' : ''}`}
            aria-current={page === 'subjects' ? 'page' : undefined}
            onClick={() => setPage('subjects')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
            </svg>
            <span>My subjects</span>
          </button>
          <button
            className={`rail-btn ${page === 'work' ? 'on' : ''}`}
            aria-current={page === 'work' ? 'page' : undefined}
            onClick={() => setPage('work')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M8 3v4M16 3v4M3 10h18" />
            </svg>
            <span>My work</span>
          </button>
        </nav>
        <button
          id="rail-profile-btn"
          className={`rail-profile ${page === 'profile' ? 'on' : ''} tier-${tier}`}
          aria-current={page === 'profile' ? 'page' : undefined}
          onClick={() => setPage('profile')}
        >
          <span className="rail-blob">
            <LiquidBlob mood="idle" size={32} compact followPointer={false} />
          </span>
          <span className="rail-profile-meta">
            <b>Profile</b>
            <em className={`rail-ovr tier-${tier}`} aria-label={`Overall rating ${overall}`}>{overall}</em>
          </span>
        </button>
      </aside>
      <div className="home-stage">
        {tips && page === 'subjects' && (
          <ol className="tips" aria-label="How Alar works">
            <li><b>1</b><span>Make a subject and add your notes to it.</span></li>
            <li><b>2</b><span>Put homework and tests in <em>My work</em>. {s.settings.blobName} plans what to do first.</span></li>
            <li><b>3</b><span>Open a subject to ask {s.settings.blobName} on a board, or play the <em>Learn</em> levels.</span></li>
            <button className="bp-x" onClick={() => { localStorage.setItem('alar.tips.seen', '1'); setTips(false) }} aria-label="Hide tips"><Close /></button>
          </ol>
        )}
        {page === 'work' ? (
          <Work onOpenSubject={(id) => enter(id, null)} onStartLearn={(id, chapter) => enterLearn(id, chapter)} />
        ) : page === 'profile' ? (
          <Profile />
        ) : (
          <Subjects onOpen={enter} />
        )}
      </div>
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
  // Asking from the middle starts a new board named after the question; Blob answers on it.
  const newBoard = (q: string) => {
    const id = addNote(sub.id)
    updateNote(id, { title: q.length > 48 ? q.slice(0, 47).trimEnd() + '…' : q })
    setFirstAsk({ id, q })
    openNote(id)
  }

  // A file dropped anywhere in the subject (or picked) becomes a source. Scans and photos are read by Blob.
  const takeFile = async (f?: File) => {
    if (!f || reading) return
    setReading(true)
    try {
      const id = addSource(sub.id, await readFile(f))
      openNote(id)
      void makeQuiz(id) // the Codex CLI writes a quiz for the Learn path in the background
    } catch { /* unreadable file: nothing added */ } finally { setReading(false) }
  }

  const workspace = (
    <div className={`home ws ${side ? 'side-open' : ''}`}>
      <button className="side-btn" onClick={() => setSide(!side)} aria-label={side ? 'Hide sources' : 'Show sources'} aria-expanded={side}><span /><span /></button>
      {side && <Sources subjectId={sub.id} open={note?.id} learning={!note && learn} reading={reading}
        onAddFile={takeFile}
        onLearn={() => { setOpen(null); setPlaying(null); setLearn(true); if (innerWidth <= 700) setSide(false) }}
        onOpen={(id, row) => openSource(row, () => openNote(id))} onBack={back} />}

      <main className="ws-main" aria-busy={reading}
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void takeFile(e.dataTransfer.files[0]) } }}>
        <div className="tabs" role="tablist" aria-label="Open boards"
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
                <input className="note-title" value={note.title} onChange={(e) => updateNote(note.id, { title: e.target.value })} aria-label="Board title" />
              </div>
              <Suspense fallback={<div className="draw" />}>
                <Draw note={note} subjectName={sub.name} firstAsk={firstAsk?.id === note.id ? firstAsk.q : undefined} />
              </Suspense>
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
          <SubjectHome name={sub.name} reading={reading} onFile={takeFile} onAsk={newBoard} onLearn={() => setLearn(true)} onCustomise={() => setCustom(true)} />
        )}
      </main>
      {custom && <BlobSettings onClose={() => setCustom(false)} />}
    </div>
  )
  return <>{grid}{workspace}</>
}

/** Opening a subject: Blob waits in the middle. Asking starts a new board with Blob's answer written on it. */
function SubjectHome({ name, reading, onFile, onAsk, onLearn, onCustomise }: { name: string; reading: boolean; onFile: (f?: File) => void; onAsk: (t: string) => void; onLearn: () => void; onCustomise: () => void }) {
  const blobName = useAlar((s) => s.settings.blobName)
  const [text, setText] = useState('')
  return (
    <div className="subject-home">
      <div className="subject-brand" aria-hidden><AnimatedLogo size={22} play="still" /><span>alar</span></div>
      <button className="blob-btn" onClick={onCustomise} aria-label={`Customise ${blobName}`} title={`Customise ${blobName}`}><LiquidBlob mood="idle" size={120} /></button>
      <h1>What shall we study in {name}?</h1>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAsk(text.trim()); setText('') } }}>
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${blobName} about ${name}`} aria-label={`Ask ${blobName}`} />
        <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
      </form>
      <div className="warn">Your question opens a new board. {blobName} writes the answer on it, and you can draw on it too.</div>
      <div className="subject-home-more">
        <label className="chip">{reading ? `${blobName} is reading it…` : 'Add notes: PDF, photo or text'}
          <input type="file" accept=".pdf,.txt,.md,image/*" hidden disabled={reading} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <button className="chip" onClick={onLearn}>Play the Learn path</button>
      </div>
    </div>
  )
}
