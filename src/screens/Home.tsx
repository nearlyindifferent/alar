import { AskInput } from '../components/AskInput'
import { FocusTimer, useFocusCommands } from '../components/FocusTimer'
import { ActionPills } from '../components/ActionPills'
import { useAskPopup } from '../anim/askPopup'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { MotionPaused } from '../anim/Gooey'
import { useDock, enterBoard } from '../anim/askMotion'
import { AnimatedLogo } from '../anim/AnimatedLogo'
import { FileGlyph } from '../anim/FileGlyph'
import { flushSync } from 'react-dom'
import { profileBloom, type Bloom } from '../anim/profileBloom'
import { holdPosition, slidePage, slidePanel } from '../anim/startMotion'
import { changeSubject, fitBoard, openSource, openLearn } from '../anim/workspaceMotion'
import { tabDrag, menuOrigin, dismissMenu, changeSplit, openMerged } from '../anim/combineMotion'
import { accent } from '../lib/theme'
import { getState, setState, useAlar } from '../lib/store'
import { addNote, addSource, updateNote } from '../lib/subjects'
import { keepFile, openFile } from '../lib/files'
import { mergeNotes } from '../lib/combine'
import { pitchCommand } from '../lib/live'
import { agentCommand, runTool } from '../lib/agent'
import { dragKey } from '../lib/nav'
import type { Source } from '../lib/types'
import { readFile } from '../lib/readFile'
import { canListen, say } from '../lib/voice'
import { useDictation, Waveform } from '../components/Dictation'
import { makeQuiz } from '../lib/blob'
import { Rich } from '../components/Rich'
import { ArrowUp, PageGlyph } from '../components/icons'
import { BlobSettings } from './BlobSettings'
import { openedFrom } from '../anim/blobMotion'
import { AtMenu, AtToken, applyAt, atPrompt, openLearnTab, useCloseOnOutside, type AtItem } from '../components/AtMenu'
import { Learn, Sources } from './SubjectPage'
import { PlanButton, PlanPanel } from './PlanPanel'
import { Subjects } from './Subjects'
import { Journey } from './Journey'
import { Work } from './Work'
import { Profile } from './Profile'
import { hasPlayed } from '../lib/profile'
import { levelInfo } from '../lib/level'
import '../styles/game.css'
import '../styles/shell.css'

const Draw = lazy(() => import('./Draw'))
const NotePage = lazy(() => import('./NotePage'))

function PanelShowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="3.5" />
      <path d="M9 4v16" />
      <path d="M13.5 9.5L16 12l-2.5 2.5" />
    </svg>
  )
}

/** Two levels, like NotebookLM. My subjects (and My work) is a page of its own. Opening a subject takes you inside it:
 * sources on the left, and in the middle either Blob waiting for a question, the Learn path, or an open board.
 * A board is a note and a chat at once: Blob answers on it. */
export function Home() {
  const s = useAlar((x) => x)
  const [subId, setSubId] = useState<string | null>(null)
  const [tabs, setTabs] = useState<string[]>([]) // board ids
  const [pair, setPair] = useState<[string, string] | null>(null) // two boards side by side
  const [combine, setCombine] = useState<{ a: string; b: string; x: number; y: number } | null>(null) // a tab dropped on a tab
  const [open, setOpen] = useState<string | null>(null) // board id, or null
  const [playing, setPlaying] = useState<{ chapter?: string } | null>(null)
  const [side, setSide] = useState(() => innerWidth > 700)
  const [sideMounted, setSideMounted] = useState(() => innerWidth > 700)
  const [custom, setCustom] = useState(false)
  // The Plan panel on the right: stays as the student left it; Blob opens it when a plan is approved.
  const [planOpen, setPlanOpenState] = useState(() => localStorage.getItem('alar.plan.open') === '1' && innerWidth > 1100)
  const setPlanOpen = (v: boolean) => { setPlanOpenState(v); if (innerWidth > 1100) localStorage.setItem('alar.plan.open', v ? '1' : '0') }
  const [page, setPage] = useState<'subjects' | 'work' | 'profile'>('subjects')
  const [lastMainPage, setLastMainPage] = useState<'subjects' | 'work'>('subjects')
  const [profileClosing, setProfileClosing] = useState(false)
  const [learn, setLearn] = useState(false) // false: Blob waits in the middle; true: the Learn path
  // Learn opens as its own tab when a board or the start page asks for it (+ menu or @Learn)
  const learnIn = useRef<(id: string, chapter?: string) => void>(() => {})
  useEffect(() => {
    const start = (e: Event) => {
      const target = (e as CustomEvent<{ subjectId?: string; chapter?: string }>).detail
      if (target?.subjectId) return learnIn.current(target.subjectId, target.chapter)
      openLearn(() => { setOpen(null); setPair(null); setPlaying(null); setLearn(true) })
    }
    window.addEventListener('alar:learn', start)
    return () => window.removeEventListener('alar:learn', start)
  }, [])
  // Learn's 'Explain on a board' and 'Ask Blob' open a new board in this subject where Blob explains
  const askRef = useRef<((q: string) => void) | null>(null)
  useEffect(() => {
    const go = (e: Event) => { const q = (e as CustomEvent<{ q?: string }>).detail?.q; if (q) askRef.current?.(q) }
    window.addEventListener('alar:ask', go)
    return () => window.removeEventListener('alar:ask', go)
  }, [])
  const [firstAsk, setFirstAsk] = useState<{ id: string; q: string; spoken?: boolean; focus?: number; call?: boolean } | null>(null) // started on the start page before its board existed
  const shellRef = useRef<HTMLDivElement>(null)
  const bloom = useRef<Bloom | null>(null)
  const showBtnRef = useRef<HTMLButtonElement>(null)
  // Browser Back steps back inside Alar (profile, a board or Learn, the subject, My work) instead of leaving it.
  const stepBack = useRef<() => void>(() => {})
  const [pops, setPops] = useState(0)
  const skipPop = useRef(false)
  const guard = useRef(false) // this page pushed the one history entry that Back uses
  const deep = page !== 'subjects' || !!subId
  useEffect(() => {
    if (deep && !guard.current) { history.pushState({ alar: 1 }, ''); guard.current = true }
    else if (!deep && guard.current) { guard.current = false; skipPop.current = true; history.back() }
  }, [deep, pops])
  useEffect(() => {
    const on = () => {
      if (skipPop.current) { skipPop.current = false; return }
      if (history.state?.alar) { guard.current = true; return } // Forward: nothing to undo
      guard.current = false
      stepBack.current(); setPops((n) => n + 1)
    }
    addEventListener('popstate', on)
    return () => removeEventListener('popstate', on)
  }, [])
  useLayoutEffect(() => {
    if (open) document.querySelector('.ws .tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [open, side])
  useLayoutEffect(() => () => bloom.current?.cancel(), [])
  useEffect(() => { // a source link in Blob's answer opens that source
    const on = (e: Event) => {
      const n = getState().sources.find((x) => x.id === (e as CustomEvent<string>).detail) // read fresh: a page made a moment ago is not in this render yet
      if (n) {
        setPair(null); setPlaying(null); setSubId(n.subjectId); setTabs((t) => (t.includes(n.id) ? t : [...t, n.id])); setOpen(n.id)
        if (innerWidth <= 700) setSide(false)
      }
    }
    addEventListener('alar:open', on)
    return () => removeEventListener('alar:open', on)
  }, [s.sources])

  const changeProfile = (opening: boolean, target = lastMainPage) => {
    flushSync(() => {
      setLastMainPage(target)
      setProfileClosing(!opening)
      setPage(opening ? 'profile' : target)
    })
    if (bloom.current) return bloom.current.reverse()
    bloom.current = profileBloom(shellRef.current!, opening, () => {
      bloom.current = null
      flushSync(() => setProfileClosing(false))
    })
    if (!bloom.current) setProfileClosing(false)
  }

  const goPage = (target: 'subjects' | 'work') => {
    if (page === 'profile') return changeProfile(false, target)
    if (target === page) return
    slidePage(shellRef.current!, target === 'work' ? 1 : -1, () => {
      setLastMainPage(target)
      setPage(target)
    })
  }

  const sub = s.subjects.find((x) => x.id === subId)
  const enter = (id: string, card: HTMLElement | null) => changeSubject(card, () => {
    const openSide = innerWidth > 700
    setSubId(id); setTabs([]); setOpen(null); setPlaying(null); setLearn(false); setSide(openSide); setSideMounted(openSide)
  })
  const enterLearn = (id: string, chapter?: string) => changeSubject(null, () => {
    const openSide = innerWidth > 700
    setSubId(id); setTabs([]); setOpen(null); setLearn(true); setPlaying(chapter ? { chapter } : null); setSide(openSide); setSideMounted(openSide)
  })
  learnIn.current = (id, chapter) => { setPair(null); enterLearn(id, chapter) }
  useEffect(() => {
    const go = (event: Event) => {
      const target = (event as CustomEvent<{ page?: 'subjects' | 'work' | 'profile'; subjectId?: string }>).detail
      if (!target) return
      const plan = event.type === 'alar:plan'
      if (plan) {
        setPlanOpenState(true)
        if (!target.subjectId || target.subjectId === subId) return
      }
      setPair(null); setPlaying(null); setLearn(false); setOpen(null); setFirstAsk(null)
      if (target.subjectId) {
        if (target.subjectId !== subId) setTabs([])
        setSubId(target.subjectId); setSide(innerWidth > 700); setSideMounted(innerWidth > 700)
      } else if (target.page) {
        setSubId(null); setPage(target.page)
        if (target.page !== 'profile') setLastMainPage(target.page)
      }
    }
    addEventListener('alar:go', go)
    addEventListener('alar:plan', go)
    return () => { removeEventListener('alar:go', go); removeEventListener('alar:plan', go) }
  }, [subId])
  // A voice call folds the panel away, but its Show panel button stays so the student can still go back.
  useEffect(() => {
    const mo = new MutationObserver(() => { if ('call' in document.documentElement.dataset) setSide(false) })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-call'] })
    return () => mo.disconnect()
  }, [])
  const showPanel = () => slidePanel(() => { setSideMounted(true); setSide(true) })
  const hidePanel = () => {
    const insideSide = document.activeElement instanceof HTMLElement && !!document.activeElement.closest('.ws-side')
    slidePanel(() => setSide(false))
    if (insideSide) requestAnimationFrame(() => showBtnRef.current?.focus({ preventScroll: true }))
  }
  const { level: overall, tier } = levelInfo(s.xp) // the corner badge shows the level
  const showProfile = page === 'profile' || profileClosing
  // Keep the grid and its scroll position underneath the workspace for the return trip.
  const grid = (
    <div ref={shellRef} className="home-subjects home-shell" inert={!!sub}>
      <header className="topbar">
        <button type="button" className="topbar-brand" onClick={() => goPage('subjects')} aria-label="Alar home">
          <AnimatedLogo size={28} play="intro" />
          <span>alar</span>
        </button>
        <nav className="topbar-nav" aria-label="Main">
          <div className="topbar-pills">
            <button
              type="button"
              className={`topbar-pill ${page === 'subjects' ? 'on' : ''}`}
              aria-current={page === 'subjects' ? 'page' : undefined}
              aria-label="My subjects"
              onClick={() => goPage('subjects')}
            >
              <span className="tab-fill" aria-hidden />
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
              </svg>
              <span className="topbar-pill-label">My subjects</span>
            </button>
            <button
              type="button"
              className={`topbar-pill ${page === 'work' ? 'on' : ''}`}
              aria-current={page === 'work' ? 'page' : undefined}
              aria-label="My work"
              onClick={() => goPage('work')}
            >
              <span className="tab-fill" aria-hidden />
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M8 3v4M16 3v4M3 10h18" />
              </svg>
              <span className="topbar-pill-label">My work</span>
            </button>
          </div>
        </nav>
        <div aria-hidden="true" />
      </header>

      <div className="home-stage">
        <div className="home-stage-base" inert={page === 'profile'}>
          {lastMainPage === 'work' ? (
            <Work onOpenSubject={(id) => enter(id, null)} onStartLearn={(id, chapter) => enterLearn(id, chapter)} />
          ) : (
            <Subjects onOpen={enter} onLearn={enterLearn} />
          )}
        </div>
        {showProfile && (
          <div className="profile-sheet" inert={profileClosing}>
            <Profile />
          </div>
        )}
      </div>

      <button
        id="rail-profile-btn"
        type="button"
        className={`corner-blob ${page === 'profile' ? 'on' : ''} tier-${tier}`}
        aria-current={page === 'profile' ? 'page' : undefined}
        aria-label={page === 'profile' ? `Close profile, rating ${overall}` : `Open profile, rating ${overall}`}
        title={page === 'profile' ? 'Back' : 'Profile'}
        onAnimationEnd={e => {
          if (e.animationName === 'corner-xp-pop') e.currentTarget.classList.remove('xp-hit')
        }}
        onClick={() => changeProfile(page !== 'profile')}
      >
        <span className="corner-blob-tip" aria-hidden="true">{page === 'profile' ? 'Back' : 'Profile'}</span>
        <span className="corner-blob-figure">
          <MotionPaused value={!!sub}><LiquidBlob mood="idle" size={222} compact expressive /></MotionPaused>
        </span>
        {hasPlayed(s) && <em className={`corner-blob-badge tier-${tier}`} aria-hidden="true">{overall}</em>}
      </button>
    </div>
  )
  stepBack.current = () => { if (page === 'profile') changeProfile(false); else if (page === 'work') goPage('subjects') }
  if (!sub) return <><ActionPills />{grid}</>

  const note = s.sources.find((x) => x.id === open && x.subjectId === sub.id)
  const subTabs = tabs.filter((id) => s.sources.some((x) => x.id === id && x.subjectId === sub.id))
  const inSub = (id: string) => s.sources.find((x) => x.id === id && x.subjectId === sub.id)
  const pairNotes = pair && inSub(pair[0]) && inSub(pair[1]) ? [inSub(pair[0])!, inSub(pair[1])!] : null
  const closeCombine = () => dismissMenu(() => setCombine(null))
  const openNote = (id: string) => { setTabs((t) => (t.includes(id) ? t : [...t, id])); setOpen(id); if (innerWidth <= 700) setSide(false) }
  const back = () => {
    const card = document.querySelector<HTMLElement>(`[data-subject="${CSS.escape(sub.id)}"]`)
    changeSubject(card, () => setSubId(null), true)
  }
  const newChat = () => { if (learn || open) openLearn(() => { setOpen(null); setPair(null); setPlaying(null); setLearn(false) }) }
  stepBack.current = () => { if (custom) setCustom(false); else if (learn || open) newChat(); else back() }
  const closeTab = (id: string) => {
    if (pair?.includes(id)) setPair(null)
    const rest = subTabs.filter((x) => x !== id)
    setTabs((t) => t.filter((x) => x !== id))
    if (open === id) setOpen(rest[subTabs.indexOf(id) - 1] ?? rest[0] ?? null)
  }
  // Asking from the middle starts a new board named after the question; Blob answers on it.
  const newBoard = (q: string, spoken = false, focus?: number, call = false) => enterBoard(() => {
    const id = addNote(sub.id)
    if (q) updateNote(id, { title: q.length > 48 ? q.slice(0, 47).trimEnd() + '…' : q })
    else if (call) updateNote(id, { title: 'Talking with ' + (getState().settings.blobName || 'Blob') })
    setFirstAsk({ id, q, spoken, focus, call })
    openNote(id)
  }, !!focus)
  askRef.current = (q: string) => { setPlaying(null); newBoard(q) }

  // A file dropped anywhere in the subject (or picked) becomes a source straight away and is read in the background,
  // page by page, so the student keeps working. Blob can already use the pages read so far. Scans and photos go to Blob's
  // vision model. Several files can be read at once.
  const takeFile = async (f?: File) => {
    if (!f) return
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    const id = addSource(sub.id, { title: f.name.replace(/\.[^.]+$/, ''), kind: isPdf ? 'pdf' : 'text', text: '' })
    updateNote(id, { reading: { done: 0, total: 1 } })
    void keepFile(id, f).then(() => updateNote(id, { original: f.type || 'application/pdf' })).catch(() => {})
    let saved = 0
    try {
      const got = await readFile(f, (text, done, total) => {
        if (Date.now() - saved < 500) return // saving rewrites all of Alar's data, so at most twice a second
        saved = Date.now()
        updateNote(id, { text, reading: { done, total } })
      })
      updateNote(id, { text: got.text, reading: undefined })
      void makeQuiz(id) // the Codex CLI writes a quiz for the Learn path in the background
    } catch {
      updateNote(id, { text: 'Blob could not read this file. Try a PDF with selectable text, a photo, or paste the notes.', reading: undefined })
    }
  }

  const noteView = (n: Source, main: boolean) => (
    n.doc ? (
      <div className="note-board" key={n.id}>
        <div className="note-head">
          <span className="note-sub" style={{ color: accent(sub.color) }}>{sub.name}{n.chapter ? ` · ${n.chapter}` : ''}</span>
          <h1 className="note-title">{n.title}</h1>
          <button type="button" className="jump-back note-ask" onClick={() => askRef.current?.(`Explain the key ideas in my notes "${n.title}" simply, step by step.`)}><b>Ask {s.settings.blobName} about this</b></button>
        </div>
        <iframe className="note-doc" src={n.doc + '#toolbar=0&view=FitH'} title={n.title} />
      </div>
    ) : n.kind === 'page' ? (
      <div className="note-board note-page" key={n.id}>
        <div className="note-head">
          <span className="note-sub" style={{ color: accent(sub.color) }}>{sub.name}{n.chapter ? ` · ${n.chapter}` : ''}</span>
          <input className="note-title" value={n.title} placeholder="Untitled page" title="Rename" onChange={(e) => updateNote(n.id, { title: e.target.value })}
            onBlur={(e) => { if (!e.target.value.trim()) updateNote(n.id, { title: 'Untitled page' }) }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur() }} aria-label="Page title" />
        </div>
        <Suspense fallback={<div className="page" />}>
          <NotePage note={n} subjectName={sub.name} />
        </Suspense>
      </div>
    ) : n.kind === 'text' ? (
      <div className="note-board" key={n.id} ref={main ? fitBoard : undefined}>
        <div className="note-head">
          <span className="note-sub" style={{ color: accent(sub.color) }}>{sub.name}{n.chapter ? ` · ${n.chapter}` : ''}</span>
          <input className="note-title" value={n.title} placeholder="Name this note" title="Rename" onChange={(e) => updateNote(n.id, { title: e.target.value, autoTitle: undefined })}
            onBlur={(e) => { if (!e.target.value.trim()) updateNote(n.id, { title: 'Untitled note', autoTitle: true }) }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur() }} aria-label="Note title" />
          {n.original && <button type="button" className="note-original" onClick={() => void openFile(n.id)}>View original</button>}
        </div>
        <Suspense fallback={<div className="draw" />}>
          <Draw note={n} subjectName={sub.name} {...(main && firstAsk?.id === n.id ? { firstAsk: firstAsk.q || undefined, firstSpoken: firstAsk.spoken, firstFocus: firstAsk.focus, firstCall: firstAsk.call, onFirstAskDone: () => setFirstAsk(null) } : {})} />
        </Suspense>
      </div>
    ) : (
      <article className="note">
        <div className="note-sub" style={{ color: accent(sub.color) }}>{sub.name}{n.chapter ? ` · ${n.chapter}` : ''}</div>
        <h1>{n.title}</h1>
        {n.original && <button type="button" className="note-original" onClick={() => void openFile(n.id)}>View original</button>}
        {n.text.split('\n').filter(Boolean).map((l, i) => <div key={i} className="note-p"><Rich text={l} subjectId={n.subjectId} /></div>)}
      </article>
    )
  )

  const workspace = (
    <div className={`home ws ${side ? 'side-open' : 'side-closed'} ${planOpen ? 'plan-open' : ''}`}>
      {side && <div className="ws-scrim" onClick={hidePanel} aria-hidden="true" />}
      {sideMounted && <Sources subjectId={sub.id} open={note?.id} learning={!note && learn} panelOpen={side}
        onAddFile={takeFile}
        onLearn={() => openLearn(() => { setOpen(null); setPlaying(null); setLearn(true); if (innerWidth <= 700) setSide(false) })}
        onOpen={(id, row) => openSource(row, () => openNote(id), s.sources.some(n => n.id === id && (n.kind === 'text' || n.kind === 'page')))}
        onBack={back} onHide={hidePanel} onDeleted={closeTab} />}

      <main className="ws-main"
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void takeFile(e.dataTransfer.files[0]) } }}>
        <button
          ref={showBtnRef}
          type="button"
          className={`side-btn side-show-btn ${side ? 'is-hidden' : ''}`}
          onClick={showPanel}
          aria-label="Show panel"
          aria-expanded={side}
          title="Show panel"
          data-tip="Show panel"
          tabIndex={side ? -1 : 0}
          aria-hidden={side}
        >
          <PanelShowIcon />
        </button>
        <PlanButton subjectId={sub.id} open={planOpen} onClick={() => setPlanOpen(true)} />
        <div onPointerDownCapture={holdPosition} className="tabs" role="tablist" aria-label="Open boards" {...tabDrag}
          onDragOver={(e) => { if (e.dataTransfer.types.includes('text/alar-tab')) e.preventDefault() }}
          onDrop={(e) => { const id = e.dataTransfer.getData('text/alar-tab'); if (id) openNote(id) }}>
          {/* Learn is always the first tab, in Blob's colour; + starts a new chat */}
          <div role="tab" aria-selected={learn && !open} className={`tab tab-learn ${learn && !open ? 'on' : ''}`} style={{ ['--subj' as string]: 'var(--blob-accent, var(--accent))' } as React.CSSProperties}>
            <button onClick={() => { if (!learn || open) openLearn(() => { setOpen(null); setPair(null); setLearn(true) }) }}><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" /></svg>Learn</button>
          </div>
          {subTabs.map((id) => {
            const n = s.sources.find((x) => x.id === id)!
            return (
              <div key={id} role="tab" aria-selected={open === id} className={`tab ${open === id || pair?.includes(id) ? 'on' : ''}`}
                {...dragKey(id)} data-board={id} title="Drag onto another tab to put them side by side or merge them"
                onDragOver={(e) => { if (e.dataTransfer.types.includes('text/alar-tab')) { e.preventDefault(); e.stopPropagation() } }}
                onDrop={(e) => {
                  const b = e.dataTransfer.getData('text/alar-tab')
                  if (!b || b === id) return
                  e.preventDefault(); e.stopPropagation()
                  setCombine({ a: id, b, x: e.clientX, y: e.clientY })
                }}>
                <button onClick={() => { setOpen(id); setPair(null) }}>{n.kind === 'page' ? <PageGlyph height={17} /> : <FileGlyph kind="file" height={17} />}{n.title}</button>
                <button className="tab-x" onClick={() => closeTab(id)} aria-label={`Close ${n.title}`}>×</button>
              </div>
            )
          })}
          <button type="button" className={`tab-new ${!learn && !open ? 'on' : ''}`} onClick={newChat} aria-label="New chat" title="New chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
          </button>
        </div>

        {pairNotes ? (
          <div className="note-split">
            {pairNotes.map((n, i) => (
              <div key={n.id} className="note-split-pane">
                {noteView(n, i === 0)}
                {i === 1 && <button type="button" className="note-split-close" onClick={() => changeSplit(() => setPair(null))}>Single view</button>}
              </div>
            ))}
          </div>
        ) : note ? (
          noteView(note, true)
        ) : playing ? (
          <Journey key={playing.chapter ?? ''} subjectId={sub.id} chapter={playing.chapter} onClose={() => setPlaying(null)} />
        ) : learn ? (
          <Learn subjectId={sub.id} onPlay={(c) => setPlaying({ chapter: c })} />
        ) : (
          <MotionPaused value={custom}>
            <SubjectHome name={sub.name} subjectId={sub.id} onAsk={newBoard} onCustomise={() => setCustom(true)} />
          </MotionPaused>
        )}
      </main>
      {planOpen && <div className="plan-scrim" onClick={() => setPlanOpen(false)} aria-hidden="true" />}
      <PlanPanel subjectId={sub.id} open={planOpen} onClose={() => setPlanOpen(false)}
        onAsk={(q) => askRef.current?.(q)}
        onLearn={() => openLearn(() => { setOpen(null); setPair(null); setPlaying(null); setLearn(true) })} />
      {custom && <BlobSettings onClose={() => setCustom(false)} />}
      {combine && (
        <>
          <div className="combine-backdrop" onClick={closeCombine} />
          <div className="combine-menu" role="menu" style={menuOrigin(combine)} onKeyDown={(e) => e.key === 'Escape' && closeCombine()}>
            <button type="button" role="menuitem" autoFocus onClick={() => {
              const { a, b } = combine
              closeCombine()
              changeSplit(() => { setTabs((t) => [...new Set([...t, a, b])]); setPair([a, b]); setOpen(a) })
            }}>Side by side</button>
            <button type="button" role="menuitem" onClick={() => {
              const a = inSub(combine.a), b = inSub(combine.b)
              closeCombine()
              if (a && b) void mergeNotes(a, b).then(id => openMerged(a, b, id, openNote))
            }}>Merge into one board</button>
            <button type="button" role="menuitem" className="combine-cancel" onClick={closeCombine}>Cancel</button>
          </div>
        </>
      )}
    </div>
  )
  return <><ActionPills />{grid}{workspace}</>
}

/** Opening a subject: Blob waits in the middle. Asking starts a new board with Blob's answer written on it. */
/** The same ask bar as a board: talk to Blob, start focus, read answers aloud. Anything started here opens a new board. */
function SubjectHome({ name, subjectId, onAsk, onCustomise }: { name: string; subjectId: string; onAsk: (t: string, spoken?: boolean, focus?: number, call?: boolean) => void; onCustomise: () => void }) {
  useFocusCommands(undefined, false, minutes => onAsk('', false, minutes))
  const blobName = useAlar((s) => s.settings.blobName)
  const [text, setText] = useState('')
  const [atItem, setAtItem] = useState<AtItem | null>(null) // an @ action chosen for the next question
  const [docked, setDocked] = useState(false)
  const home = useDock(docked)
  const [glance, setGlance] = useState(false)
  const type = (value: string) => {
    setText(value)
    // Blob stays above the question now (as on boards); he no longer slides into the bar while you type
  }
  const voice = useAlar((s) => s.settings.voice) // the same switch as the board and Customise Blob
  const [micError, setMicError] = useState('')
  const [picking, setPicking] = useState(false)
  const closePlus = useCallback(() => setPicking(false), [])
  useCloseOnOutside(picking, closePlus, '.plus-pick')
  const [note, setNote] = useState('')
  const toggleVoice = () => ((v: boolean) => setState((st) => ({ ...st, settings: { ...st.settings, voice: v } })))(!voice)
  const dict = useDictation(type, setMicError) // the mic: words go in the box; nothing is sent on a pause
  const plusMenu = useAskPopup<HTMLSpanElement>(picking && !dict.on)
  const submit = (input: string, spoken = false) => {
    const action = !atItem && agentCommand(input)
    if (action) {
      const result = runTool(action.name, action.args, { subjectId })
      if (spoken || getState().settings.voice) say(result, () => {}, () => {}, 'local')
    } else onAsk(atPrompt(atItem, input), spoken)
    setNote(''); setText(''); setAtItem(null)
  }
  return (
    <div className="subject-home" ref={home} data-docked={docked || undefined}>
      <div className="subject-brand" aria-hidden><AnimatedLogo size={22} play="still" /><span>alar</span></div>
      <button className="blob-btn" onClick={(e) => { openedFrom(e.currentTarget.querySelector('svg')); onCustomise() }} aria-label={`Customise ${blobName}`} title={`Customise ${blobName}`}>
        <LiquidBlob mood="idle" size={220} expressive lookAt={glance && !text && !dict.on ? { x: -.3, y: .95 } : undefined} longQuestion={text.length >= 72} />
      </button>
      <h1>What shall we study in {name}?</h1>
      <form className="composer" onSubmit={(e) => {
        e.preventDefault()
        if (dict.on) return dict.send((t) => submit(t, true))
        if (!text.trim() && !atItem) return
        const pitch = pitchCommand(text)
        if (pitch) { setNote(pitch); setText(''); return }
        submit(text)
      }}>
        <span className="focus-pick plus-pick">
          <button type="button" className={`board-voice ${dict.on ? 'dict-cancel' : picking ? 'on' : ''}`}
            onClick={dict.on ? dict.cancel : () => setPicking(!picking)} aria-expanded={dict.on ? undefined : picking}
            aria-label={dict.on ? 'Cancel' : 'More'} title={dict.on ? 'Cancel' : 'Focus mode and sound'}>
            <svg className={dict.on ? 'plus-x' : undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
          </button>
          {!dict.on && picking && (
            <span ref={plusMenu} className="plus-menu" role="menu">
              <small>Focus on a new board for</small>
              <FocusTimer onStart={m => { setPicking(false); onAsk(text.trim(), false, m) }} />
              <button type="button" role="menuitem" className="plus-toggle plus-learn" onClick={() => { setPicking(false); openLearnTab() }}>Learn<span>Levels and quizzes</span></button>
              <button type="button" role="menuitemcheckbox" aria-checked={voice} className="plus-toggle" onClick={toggleVoice}>Read answers aloud<span>{voice ? 'On' : 'Off'}</span></button>
            </span>
          )}
        </span>
        <span className="ask-seat" aria-hidden />
        <AtMenu text={text} onPick={(i) => { if (i.id === 'learn') { type(''); openLearnTab() } else { setAtItem(i); type(applyAt(text, '')) } }} />
        {atItem && <AtToken item={atItem} onRemove={() => setAtItem(null)} />}
        <AskInput subject={name} blob={blobName} suggest={!dict.on && !atItem} onGlance={setGlance} onValue={type}
          autoFocus value={text} onKeyDown={(e) => { if (e.key === 'Backspace' && !text && atItem) setAtItem(null) }} onBlur={() => { if (!text.trim()) setDocked(false) }}
          placeholder={dict.on ? '' : `Ask ${blobName} about ${name}`} aria-label={`Ask ${blobName}`} />
        {dict.on && <><Waveform levels={dict.levels} /><button type="button" className="board-voice dict-stop" onClick={dict.stop} aria-label="Pause listening" title="Pause: fix the words, then tap the mic to go on"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="2" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="2" fill="currentColor" /></svg></button></>}
        {canListen && !dict.on && (
          <button type="button" className="board-voice board-mic" onClick={() => { setMicError(''); dict.start(text) }} aria-label={`Talk to ${blobName}`} title={`Talk to ${blobName}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3" /></svg>
          </button>
        )}
        {dict.on ? <button type="button" className="round-send" onClick={() => dict.send((t) => submit(t, true))} aria-label="Send"><ArrowUp /></button>
          : text.trim() || atItem
          ? <button className="round-send" aria-label="Send"><ArrowUp /></button>
          : <button type="button" className="round-send voice-call" onClick={() => onAsk('', false, undefined, true)} aria-label={`Talk with ${blobName}`} title={`Talk with ${blobName}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" /></svg>
            </button>}
      </form>
      <div className="warn">{note && <b className="mic-error">{note} </b>}{micError && <b className="mic-error">{micError} </b>}{blobName} answers on a new board you can draw on.</div>
    </div>
  )
}
