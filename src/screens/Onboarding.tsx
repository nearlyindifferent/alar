import { holdPosition } from '../anim/startMotion'
import { useCallback, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { FileGlyph } from '../anim/FileGlyph'
import { useFiling } from '../anim/Filing'
import { Birth, Masthead } from '../anim/FirstMinute'
import { changeScene, handOver } from '../anim/onboardingMotion'
import { cue } from '../anim/onboardingSound'
import { reduced } from '../anim/motion'
import { BlobOptions, BlobPalette, type Tab } from './BlobSettings'
import { DEFAULT_LOOK } from '../lib/blobLook'
import { getState, setState, uid, useAlar } from '../lib/store'
import { planBlobSessions } from '../lib/calendar'
import { emptyState, sampleState } from '../lib/sample'
import { readFile } from '../lib/readFile'
import { keepFile } from '../lib/files'
import { updateNote } from '../lib/subjects'
import { withSamples } from '../lib/sampleStudent'
import { accent } from '../lib/theme'
import { setSoundOn, soundOn } from '../lib/sound'
import type { Subject, ThemeName } from '../lib/types'
import '../styles/onboarding.css'

const SUBJECTS = sampleState(0).subjects
const steps = ['hello', 'you', 'subjects', 'exam', 'name', 'look', 'notes', 'ready'] as const
const COMMON_SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science', 'Economics', 'Business', 'Accounting', 'Geography', 'History', 'Bengali']
const SUBJECT_COLOURS: ThemeName[] = ['blue', 'violet', 'teal', 'green', 'orange', 'red', 'pink', 'brown', 'graphite']
const LEVELS = ['Grade 6 to 8', 'O Level / IGCSE', 'A Level'] as const
const EXAMS = [['week', 'This week'], ['fortnight', 'In 1 to 2 weeks'], ['month', 'This month'], ['unsure', 'Not sure yet']] as const
const EXAM_DAYS = { week: 5, fortnight: 12, month: 26 } as const
type Step = typeof steps[number] | 'paste'

function Arrow() {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12H20M13 5L20 12L13 19" /></svg>
}

function OutfitScroll({ direction }: { direction: -1 | 1 }) {
  return (
    <button type="button" className="onb-scroll" aria-label={direction === 1 ? 'More styles' : 'Previous styles'}
      onClick={event => {
        const row = event.currentTarget.parentElement!.querySelector('.bs-grid')!
        const end = row.scrollWidth - row.clientWidth
        // Wrap at either end. The native row still accepts touch, trackpad and Tab.
        const left = direction === 1 && row.scrollLeft >= end - 1 ? 0
          : direction === -1 && row.scrollLeft <= 1 ? end
          : row.scrollLeft + direction * row.clientWidth
        row.scrollTo({ left, behavior: reduced() ? 'instant' : 'smooth' })
        cue(direction === 1 ? 'tap' : 'back')
      }}>
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round"><path d={direction === 1 ? 'M6 3L11 8L6 13' : 'M10 3L5 8L10 13'} /></svg>
    </button>
  )
}

function SoundSwitch() {
  const [on, setOn] = useState(soundOn)
  return (
    <button type="button" className="onb-sound" aria-label="Sound" aria-pressed={on} title={on ? 'Mute' : 'Turn sound on'}
      onClick={() => { setSoundOn(!on); setOn(!on); if (!on) cue('pick') }}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9H7L12 5V19L7 15H3Z" />
        <path d={on ? 'M16 8.5Q19 12 16 15.5M19 5.5Q24.5 12 19 18.5' : 'M16 10L21 15M21 10L16 15'} />
      </svg>
    </button>
  )
}

export function Onboarding() {
  const root = useRef<HTMLDivElement>(null)
  const [opening, setOpening] = useState(() => !reduced())
  const [skipped, setSkipped] = useState(false)
  const arrive = useCallback((skipped: boolean) => {
    if (skipped) setSkipped(true)
    setOpening(false)
  }, [])
  const [step, setStep] = useState<Step>('hello')
  const current = steps.indexOf(step === 'paste' ? 'notes' : step)
  const settings = useAlar(s => s.settings)
  const [student, setStudent] = useState(settings.studentName === 'Sample Student' ? '' : settings.studentName)
  const [level, setLevel] = useState(settings.level ?? 'O Level / IGCSE')
  const [exam, setExam] = useState<NonNullable<typeof settings.nextExam>>(settings.nextExam ?? 'unsure')
  const [name, setName] = useState(settings.blobName)
  const [theme, setTheme] = useState(settings.theme)
  const [look, setLook] = useState(() => ({ ...DEFAULT_LOOK, ...settings.look }))
  const [tinted, setTinted] = useState(!!settings.look)
  const [tab, setTab] = useState<Tab>('eyes')
  const [busy, setBusy] = useState(false)
  const [filingNow, setFilingNow] = useState(false)
  const [error, setError] = useState(false)
  const [paste, setPaste] = useState('')
  const [picks, setPicks] = useState<string[]>([]) // the subjects they study, in the order they picked them
  const [extra, setExtra] = useState('') // a subject that is not in the list
  const blobName = name.trim() || 'Blob'
  const mineAll: Subject[] = (picks.length ? picks : ['My subject']).map((name, i) => ({ id: i === 0 ? 'first' : 'pick-' + i, name, color: SUBJECT_COLOURS[i % SUBJECT_COLOURS.length], mode: 'notes', chapters: [] }))
  const mine = mineAll[0]
  const togglePick = (name: string) => { cue('pick'); setPicks((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name])) }
  const addExtra = () => { const n = extra.trim().slice(0, 30); if (n && !picks.includes(n)) { cue('pick'); setPicks((p) => [...p, n]) } setExtra('') }
  const saved = { ...settings, blobName, theme, look, studentName: student.trim() || settings.studentName, level, nextExam: exam }
  const go = (next: Step, direction = 1) => {
    if (!root.current) return
    changeScene(root.current, () => {
      setStep(next)
      setFilingNow(false)
      setError(false)
    }, direction)
  }
  const filing = useFiling([...SUBJECTS, ...mineAll], () => go('ready'))
  const addFile = (f: Awaited<ReturnType<typeof readFile>>, file?: File) => {
    setFilingNow(true)
    const id = uid()
    setState(() => ({
      ...emptyState(Date.now()), settings: saved, subjects: mineAll,
      sources: [{ id, subjectId: mine.id, title: f.title, kind: f.kind, text: f.text, addedAt: Date.now() }],
    }))
    if (file) void keepFile(id, file).then(() => updateNote(id, { original: file.type || 'application/pdf' })).catch(() => {})
    filing.fileInto(mine.id)
  }
  // Use sample subjects: Mathematics, Physics, Chemistry and Biology with their ready PDF notes and a few weeks of
  // pretend study (tests, marks, study time, shaky ideas), so every widget and report has something to show.
  const useSamples = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (busy || filingNow) return
    cue('tap')
    filing.remember(event.currentTarget)
    setFilingNow(true)
    setState(() => withSamples(sampleState(Date.now()), saved, mineAll))
    filing.fileInto(['math', 'phy', 'chem', 'bio']) // the same filing animation as a dropped file, then on to the last page
  }
  const take = async (f?: File) => {
    if (!f || busy || filingNow) return
    cue('tap')
    filing.remember()
    setError(false)
    setBusy(true)
    try {
      const source = await readFile(f)
      if (root.current) addFile(source, f)
    } catch { setError(true) } finally { setBusy(false) }
  }
  const skip = () => {
    cue('tap')
    setState(() => ({ ...emptyState(Date.now()), settings: saved, subjects: mineAll }))
    go('ready')
  }
  const disabled = busy || filingNow || (step === 'subjects' && !picks.length) || (step === 'you' && !student.trim()) || (step === 'paste' && !paste.trim())
  function next() {
    if (disabled || opening || step === 'notes') return
    cue(step === 'ready' ? 'done' : 'tap')
    if (step === 'ready') {
      const s0 = getState()
      const first = s0.subjects[0]
      if (exam !== 'unsure' && first && !s0.tasks.some((t) => t.kind === 'exam' && !t.done)) {
        const due = new Date(); due.setDate(due.getDate() + EXAM_DAYS[exam]); due.setHours(9, 0, 0, 0)
        const t = { id: uid(), subjectId: first.id, title: first.name + ' exam', kind: 'exam' as const, due: due.getTime(), done: false, blob: true }
        setState((s) => ({ ...s, tasks: [...s.tasks, t, ...planBlobSessions(t)] }))
      }
      handOver(root.current!, () => setState(s => ({ ...s, settings: { ...s.settings, onboarded: true } })))
    } else if (step === 'paste') {
      filing.remember()
      addFile({ title: paste.trim().split('\n')[0].slice(0, 40), kind: 'text', text: paste })
    } else {
      if (step === 'look') {
        setTinted(true)
        setState(s => ({ ...s, settings: saved }))
      }
      go(steps[current + 1])
    }
  }

  return (
    <div ref={root} className={`onb${opening ? ' onb-opening' : skipped ? ' onb-skipped' : ''}${tinted ? ' onb-tinted' : ''}`}
      style={{ '--accent': accent(theme), '--blob-accent': accent(theme) } as React.CSSProperties}>
      <Masthead />
      <SoundSwitch />
      {opening && <p className="onb-skip" aria-hidden>Tap to skip</p>}
      {step !== 'hello' && step !== 'ready' &&
        <button type="button" className="onb-back" aria-label="Back" disabled={busy || filingNow}
          onClick={() => { cue('back'); go(step === 'paste' ? 'notes' : steps[current - 1], -1) }}><Arrow /></button>}
      <div className="onb-stage" data-step={step}>
        <div className="onb-character">
          {opening ? <Birth onEnd={arrive} /> :
            <LiquidBlob expressive look={look} mood={busy ? 'thinking' : step === 'name' && name.trim() ? 'happy' : 'idle'} size={320} />}
        </div>
        <form onPointerDownCapture={holdPosition} key={step} className={`onb-form onb-screen-${step}`} inert={opening}
          onSubmit={e => { e.preventDefault(); next() }}>
          {step === 'hello' && <>
            <h1 tabIndex={-1}>Hi. I help you study.</h1>
            <p className="onb-tag">Give me your notes. I turn them into lessons, quizzes and drawings.</p>
          </>}

          {step === 'you' && <>
            <h1 tabIndex={-1}>First, what is your name?</h1>
            <input className="onb-name" value={student} onChange={e => setStudent(e.target.value)}
              maxLength={30} autoComplete="given-name" placeholder="Your name" aria-label="Your name" />
            <p className="onb-ask">What are you studying for?</p>
            <div className="onb-levels" role="radiogroup" aria-label="Your level">
              {LEVELS.map(l => <button key={l} type="button" role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { cue('pick'); setLevel(l) }}>{l}</button>)}
            </div>
          </>}

          {step === 'exam' && <>
            <h1 tabIndex={-1}>When is your next exam?</h1>
            <p className="onb-ask">I will plan short study sessions before it.</p>
            <div className="onb-levels onb-exams" role="radiogroup" aria-label="Next exam">
              {EXAMS.map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={exam === id} className={exam === id ? 'on' : ''} onClick={() => { cue('pick'); setExam(id) }}>{label}</button>)}
            </div>
          </>}

          {step === 'name' && <>
            <h1 tabIndex={-1}>Now give me a name.</h1>
            <input className="onb-name" value={name} onChange={e => setName(e.target.value)}
              maxLength={20} autoComplete="off" placeholder="Blob" aria-label="Tutor name" />
          </>}

          {step === 'look' && <>
            <h1 tabIndex={-1}>Make me yours.</h1>
            <BlobPalette theme={theme} onPick={t => { cue('pick'); setTheme(t); setTinted(true) }} />
            <div className="onb-outfits">
              <BlobOptions tab={tab} setTab={t => { cue('tap'); setTab(t) }} look={look}
                onPick={value => {
                  if (tab !== 'about' && tab !== 'thinking') cue(value[tab] === DEFAULT_LOOK[tab] ? 'back' : 'pick')
                  setLook(value)
                }} />
              <OutfitScroll direction={-1} />
              <OutfitScroll direction={1} />
            </div>
          </>}

          {step === 'subjects' && <>
            <h1 tabIndex={-1}>Which subjects do you study?</h1>
            <p className="onb-ask">Pick as many as you like. Each one becomes a folder.</p>
            <div className="onb-levels onb-subjects" role="group" aria-label="Your subjects">
              {[...COMMON_SUBJECTS, ...picks.filter((p) => !COMMON_SUBJECTS.includes(p))].map((name) => (
                <button key={name} type="button" aria-pressed={picks.includes(name)} className={picks.includes(name) ? 'on' : ''} onClick={() => togglePick(name)}>{name}</button>
              ))}
            </div>
            <div className="onb-extra">
              <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExtra() } }}
                maxLength={30} placeholder="Another subject" aria-label="Another subject" />
              <button type="button" onClick={addExtra} disabled={!extra.trim()}>Add</button>
            </div>
          </>}

          {step === 'notes' && <>
            <h1 tabIndex={-1}>Now give me something to study in {mine.name}.</h1>
            <label className="onb-drop" onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); void take(e.dataTransfer.files[0]) }}>
              <input type="file" accept=".pdf,.txt,.md" disabled={disabled} aria-label="Choose notes file"
                onChange={e => { void take(e.target.files?.[0]); e.target.value = '' }} />
              <FileGlyph kind="file" height={38} />
              <b>{busy ? `${blobName} is reading...` : 'Drop a file here'}</b>
              <span>{error ? 'Couldn’t read that file. Try another.' : 'or click to choose'}</span>
            </label>
            <div className="onb-opts">
              <span><b>PDF</b>textbook, worksheet</span>
              <span><b>TXT / MD</b>typed notes</span>
              <button type="button" disabled={disabled} onClick={() => { cue('tap'); go('paste') }}><b>Paste</b>copy from anywhere</button>
            </div>
            <button type="button" disabled={disabled} className="onb-go onb-sample" onClick={useSamples}>Try with sample subjects<Arrow /></button>
            <p className="onb-fine">Adds Maths, Physics, Chemistry and Biology notes to try. Your own subjects stay.</p>
            <div className="onb-links">
              <button type="button" disabled={disabled} className="onb-link" onClick={skip}>Skip, I will add notes later</button>
            </div>
          </>}

          {step === 'paste' && <>
            <h1 tabIndex={-1}>Paste your notes.</h1>
            <textarea className="onb-paste" value={paste} onChange={e => setPaste(e.target.value)} rows={7} aria-label="Notes" />
          </>}

          {step === 'ready' && <>
            <h1 tabIndex={-1}>{blobName} is ready.</h1>
            <p className="onb-tag">Open a subject, then ask me anything or tap Learn.</p>
          </>}

          {step !== 'notes' && <button className="onb-go" disabled={disabled}>
            {step === 'hello' ? 'Begin' : step === 'ready' ? 'Start studying' : 'Next'}<Arrow />
          </button>}
          {step === 'ready' && <p className="onb-fine">AI can make mistakes. Check important answers.</p>}
          {step === 'hello' && <button type="button" className="onb-link" onClick={() => {
            cue('tap')
            location.hash = 'parent=enter'
          }}>I'm a parent</button>}
        </form>
        {(step === 'notes' || step === 'paste') && filing.animation}
      </div>
      <div className="onb-dots" role="img" aria-label={`Step ${current + 1} of ${steps.length}`}>
        {steps.map(id => <i key={id} />)}
        <b style={{ transform: `translateX(${current * 15}px)` }} />
      </div>
    </div>
  )
}
