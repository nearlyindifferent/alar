import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { ReadingIllustration } from '../anim/illustrations'
import { ArrowRight, Check } from '../components/icons'
import { Rich } from '../components/Rich'
import { emphasiseKeywords, LEVEL_COUNT, startsHard, type JourneyLevel } from '../lib/journey'
import type { UnitStart } from '../lib/types'
import type { JourneyQuestion } from '../lib/journeyOrder'
import { say } from '../lib/voice'
import { move, still } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'

const SPRING = 'cubic-bezier(0.2, 1.15, 0.3, 1)' // the bubble spring the board and ask bar use

const familiarity = [
  ['new', 'Brand new to me'], ['some', "I've seen some of it"],
  ['well', 'I know it well'], ['teach', 'I could teach it'],
] as const
const purposes = [
  ['exam', 'An exam'], ['homework', 'Homework'],
  ['learning', 'Just learning it'], ['other', 'Something else'],
] as const

type IntroProps = {
  subject: string
  unit: string
  topics: string[]
  onClose: () => void
  onStart: (start: UnitStart) => void
}

export function GettingStarted({ subject, unit, topics, onClose, onStart }: IntroProps) {
  const [step, setStep] = useState(0)
  const [known, setKnown] = useState<number>()
  const [goal, setGoal] = useState<number>()
  const selected = step ? goal : known
  const choose = step ? setGoal : setKnown
  const options = step ? purposes : familiarity
  // Each question slides in from the side it comes from (forward from the right, Back from the left), its answers one by one
  const root = useRef<HTMLDivElement>(null)
  const way = useRef(1)
  useLayoutEffect(() => {
    const el = root.current
    if (!el || still()) return
    const first = !el.dataset.shown
    el.dataset.shown = '1'
    if (first) el.querySelectorAll(':scope > .lesson-overview > *').forEach((p, i) => move(p, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 460, i * 60, SPRING))
    el.querySelectorAll(':scope > .lesson-setup > :is(.note-sub, h2, .lesson-choice, small)').forEach((p, i) =>
      move(p, [{ opacity: 0, transform: `translateX(${36 * way.current}px)` }, { opacity: 1, transform: 'none' }], 440, (first ? 160 : 0) + i * 48, SPRING))
  }, [step])
  const pick = (i: number, button?: HTMLElement) => {
    cue('pick')
    choose(i)
    if (button && !still()) move(button, [{ transform: 'scale(0.96)' }, { transform: 'scale(1.025)' }, { transform: 'none' }], 340, 0, SPRING)
  }
  const goTo = (n: number) => { way.current = n > step ? 1 : -1; cue(n > step ? 'tap' : 'back'); setStep(n) }

  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable], [role="dialog"]')) return
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault()
        pick(Number(e.key) - 1, document.querySelectorAll<HTMLElement>('.lesson-choice')[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [choose])

  return (
    <div className="journey-intro" ref={root}>
      <button className="quiz-x" onClick={onClose}>Back to {subject}</button>
      <div className="lesson-overview">
        <LiquidBlob mood="happy" size={154} />
        <h1>Getting started</h1>
        <p>This unit covers <b>{unit}</b>.</p>
        <ul>{topics.map(title => <li key={title}>{title}</li>)}</ul>
      </div>
      <div className="lesson-setup" role="group" aria-labelledby="lesson-ask">
        <div className="note-sub">Question {step + 1} of 2</div>
        <h2 id="lesson-ask" aria-live="polite">{step ? "What's it for?" : 'How familiar are you with this?'}</h2>
        {options.map(([value, text], i) => (
          <button key={value} className="lesson-choice" aria-pressed={selected === i}
            aria-keyshortcuts={String(i + 1)} onClick={(e) => pick(i, e.currentTarget)}>
            <span>{i + 1}</span>{text}
            {selected === i && <Check size={19} />}
          </button>
        ))}
        <div className="lesson-tools">
          {step === 1 && <button className="lesson-action" onClick={() => goTo(0)}>Back</button>}
          <button className="lesson-primary" disabled={selected === undefined} onClick={() => {
            if (known === undefined) return
            if (!step) goTo(1)
            else if (goal !== undefined) { cue('done'); onStart({ familiarity: familiarity[known][0], purpose: purposes[goal][0] }) }
          }}>
            {step ? 'Start warm-up' : 'Next'} <ArrowRight />
          </button>
        </div>
        {step === 1 && known !== undefined && startsHard(familiarity[known][0]) &&
          <small>Hard questions first. You can change this on the path.</small>}
      </div>
    </div>
  )
}

function ask(q: string) {
  window.dispatchEvent(new CustomEvent('alar:ask', { detail: { q } }))
}

export function ReadingCard({ level, subjectId, onPlay }: {
  level: JourneyLevel; subjectId: string; onPlay: () => void
}) {
  const text = level.reading.join(' ')
  const [speaking, setSpeaking] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  function silence() {
    stop.current?.()
    stop.current = null
    setSpeaking(false)
  }
  function listen() {
    if (speaking) return silence()
    setSpeaking(true)
    stop.current = say(text, () => {}, () => {
      stop.current = null
      setSpeaking(false)
    }) // Blob's own voice, like on the board; the browser's voice if that is off
  }
  return (
    <div className="journey-card journey-reading">
      <div className="note-sub">Level {level.number} of {LEVEL_COUNT} · {level.title}</div>
      <h1>Quick read</h1>
      <div className="lesson-tools">
        <button className="lesson-action" onClick={listen}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden>
            <path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12" />
          </svg>
          {speaking ? 'Stop' : 'Listen'}
        </button>
        <button className="lesson-action" onClick={() => { silence(); ask('Explain this simply: ' + text) }}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" aria-hidden>
            <path d="M21 11a9 8 0 0 1-12 7.6L4 21l1-5A9 8 0 1 1 21 11Z" />
          </svg>
          Ask Blob
        </button>
      </div>
      <ReadingIllustration text={text} />
      <div className="journey-reading-body">
        {level.reading.map((line, i) => (
          <Rich key={i} text={emphasiseKeywords(line, level.questions)} subjectId={subjectId} />
        ))}
      </div>
      <button className="lesson-primary" onClick={onPlay}>Start questions <ArrowRight /></button>
    </div>
  )
}

export function BlankSentence({ parts, word, correct, subjectId }: {
  parts: string[]; word?: string; correct: boolean; subjectId: string
}) {
  return (
    <h2 className="lesson-sentence">
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span className={`lesson-slot${correct ? ' filled' : ''}`}>
              {word ? <span key={word}><Rich inline text={word} subjectId={subjectId} /></span>
                : <span role="img" aria-label="Blank" />}
            </span>
          )}
          <Rich inline text={part} subjectId={subjectId} />
        </Fragment>
      ))}
    </h2>
  )
}

export function AnswerFeedback({ question, correct, expired, status, advance }: {
  question: JourneyQuestion; correct: boolean; expired: boolean; status: string; advance: () => void
}) {
  const right = 'steps' in question ? question.why : question.options[question.answer]
  const bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    bar.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <div className={`journey-feedback ${correct ? 'is-right' : 'is-wrong'}`} ref={bar} role="status">
      <div className="journey-feedback-head">
        <b>{correct ? 'Nicely done!' : 'Not this one'}</b>
        <span>{expired && "Time's up · "}{status}</span>
      </div>
      {!correct && !('steps' in question) && <>
        <div>The answer: <b><Rich inline text={right} subjectId={question.subjectId} /></b></div>
        <div className="quiz-why"><Rich text={question.why.replace(/\s*\n\s*/g, ' ')} subjectId={question.subjectId} /></div>
      </>}
      <div className="lesson-tools">
        {!correct && (
          <button className="lesson-explain" onClick={() => ask(`Explain why the answer to "${question.q}" is "${right}"`)}>
            Explain on a board
          </button>
        )}
        <button className="lesson-primary" onClick={advance}>Continue <ArrowRight /></button>
      </div>
    </div>
  )
}
