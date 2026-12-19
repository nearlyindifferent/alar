import { useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { MotionPaused } from '../anim/Gooey'
import { move, still } from '../anim/startMotion'
import { useReducedMotion } from '../anim/useReducedMotion'
import './askControls.css'

const maths = ['What should we draw in maths?', 'Draw the graph of y = x squared', 'Make me a study plan for quadratics', 'Quiz me on fractions', 'Explain Pythagoras with a picture']
const topics: Record<string, string[]> = {
  mathematics: maths, maths, math: maths,
  biology: ['Draw a plant cell with labels', 'Make flashcards on the heart', 'Quiz me on DNA'],
  physics: ['Draw a circuit', 'Quiz me on forces'],
  chemistry: ['Draw a water molecule', 'Quiz me on acids'],
  english: ['Help me plan an essay', 'Quiz me on metaphors'],
  'computer science': ['Draw a flowchart', 'Quiz me on binary'],
  economics: ['Draw a demand curve', 'Explain inflation'],
  business: ['Explain profit', 'Quiz me on costs'],
  accounting: ['Explain cash flow', 'Quiz me on debits'],
  geography: ['Draw the water cycle', 'Quiz me on rivers'],
  history: ['Make a timeline', 'Quiz me on dates'],
  bengali: ['Help me translate', 'Quiz me on verbs'],
}

function ideas(subject: string, blob: string, board: boolean, short: boolean) {
  const name = subject.trim().toLowerCase()
  const prompts = Object.hasOwn(topics, name) ? topics[name] : [`Quiz me on ${subject}`, 'Draw a mind map']
  const compact = name === 'biology' ? ['Draw a plant cell', 'Quiz me on DNA', 'Draw the heart']
    : prompts === maths ? ['Draw y = x²', 'Quiz me on fractions', 'Explain Pythagoras']
    : prompts.filter(p => p.length <= 21)
  return [
    ...(board ? ['What shall we draw?'] : []),
    ...(short ? compact : prompts),
    short ? 'Tip: drop a PDF here' : 'Tip: drop a PDF anywhere to add it',
    short && blob.length > 8 ? 'Help me revise' : `${blob}, quiz me`,
    short ? 'Tip: type @ for tools' : 'Tip: type @ for Learn, quizzes and flashcards',
  ]
}

type Props = ComponentProps<'input'> & {
  subject: string; blob: string; board?: boolean; suggest: boolean
  value: string; onValue: (value: string) => void; onGlance?: (down: boolean) => void
}

export function AskInput({ subject, blob, board = false, suggest, value, onValue, onGlance, onKeyDown, ...input }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const wheel = useRef<HTMLSpanElement>(null)
  const [short, setShort] = useState(false)
  const [step, setStep] = useState(0)
  const paused = useContext(MotionPaused)
  const calm = useReducedMotion()
  const visible = suggest && !value
  const items = ideas(subject, blob, board, short)
  const current = items[step % items.length]
  // Tips and questions are only hints; Tab takes real asks only.
  const takeable = visible && !/^Tip:|\?$/.test(current)

  useLayoutEffect(() => {
    const el = field.current!
    const measure = () => setShort(el.clientWidth < 350)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || paused || calm) return
    const timer = window.setInterval(() => {
      if (!still() && wheel.current?.clientWidth) setStep(i => i + 1)
    }, 3500)
    return () => clearInterval(timer)
  }, [visible, paused, calm])

  useLayoutEffect(() => {
    const el = wheel.current
    if (!step || !el || still()) return
    const spring = 'cubic-bezier(0.2, 1.15, 0.3, 1)'
    const centre = { transform: 'none', opacity: 1 }
    const edge = (d: number) => ({ transform: `translate(4px, ${d * 25}px) rotate(${d * 3}deg)`, opacity: 0 })
    move(el.firstElementChild!, [centre, edge(-1)], 410, 0, spring)
    move(el.lastElementChild!, [edge(1), centre], 450, 45, spring)
    onGlance?.(true)
    const timer = window.setTimeout(() => onGlance?.(false), 680)
    return () => clearTimeout(timer)
  }, [step, onGlance])

  return (
    <span className="ask-field">
      <input {...input} ref={field} value={value} onChange={e => onValue(e.target.value)}
        aria-description={takeable ? `Tab to use: ${current}` : undefined}
        onKeyDown={e => {
          if (takeable && e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onValue(current)
          } else onKeyDown?.(e)
        }} />
      {visible && <span className="ask-wheel" ref={wheel} aria-hidden="true">
        {step > 0 && <span>{items[(step - 1) % items.length]}</span>}
        <span className="ask-now" onMouseDown={e => e.preventDefault()} onClick={() => {
          if (!takeable) return
          field.current?.focus({ preventScroll: true })
          onValue(current)
        }}><span>{current}</span>{takeable && <kbd className="ask-tab">Tab</kbd>}</span>
      </span>}
    </span>
  )
}
