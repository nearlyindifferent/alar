import { useState, type KeyboardEvent } from 'react'
import { ArrowRight, Check, Close } from '../components/icons'
import type { CardQuestion } from '../lib/blob'
import { StudyPanel, StudyResult, type PanelProps } from './StudyPanel'
import { cue } from './studySound'

const letters = 'ABCD'

function shuffle<T>(items: T[]) {
  const order = items.slice()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  // Even a one-question retry gets a different order for its answers.
  if (order.length > 1 && order.every((item, i) => item === items[i])) order.push(order.shift()!)
  return order
}

type Props = PanelProps & { questions: CardQuestion[]; onScore: (score: number, total: number) => void }

export function QuizCard({ questions, onScore, ...panel }: Props) {
  const [round, setRound] = useState(questions)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const current = round[index]
  const marked = picked !== null
  const total = round.length

  function answer(i: number) {
    if (!current || marked) return
    cue('pick')
    setPicked(i)
    if (i === current.answer) setScore(score + 1)
  }

  function next() {
    if (!marked) return
    if (index + 1 === total) {
      cue('done')
      onScore(score, total)
    }
    setIndex(index + 1)
    setPicked(null)
  }

  function retry() {
    setRound(shuffle(round).map(q => {
      const options = shuffle(q.options)
      return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
    }))
    setScore(0)
    setIndex(0)
  }

  function shortcut(e: KeyboardEvent) {
    if (!current) return
    const key = e.key.toUpperCase()
    const choice = Math.max(letters.indexOf(key), '1234'.indexOf(key))
    if (choice >= 0) {
      e.preventDefault()
      answer(choice)
    } else if (e.key === 'Enter' && marked && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      next()
    }
  }

  return (
    <StudyPanel {...panel} title="Quiz" step={index} shortcut={shortcut}
      count={current ? `${index + 1} of ${total}` : 'Complete'} progress={Math.min(index + 1, total) / total}>
      {current ? (
        <div key={index} className="study-question">
          <h2 tabIndex={-1} data-study-start>{current.q}</h2>
          <div className="study-choices">
            {current.options.map((option, i) => {
              const right = marked && i === current.answer
              const wrong = marked && picked === i && !right
              return (
                <button key={i} disabled={marked} onClick={() => answer(i)}
                  data-mark={right ? 'right' : wrong ? 'wrong' : undefined}
                  aria-keyshortcuts={`${letters[i]} ${i + 1}`}>
                  <b>{letters[i]}</b>
                  <span>{option}</span>
                  {right && <Check size={22} />}
                  {wrong && <Close size={22} />}
                </button>
              )
            })}
          </div>
          <div className="study-feedback">
            <div role="status">
              {marked ? <p><strong>{picked === current.answer ? 'Correct.' : `The answer is ${letters[current.answer]}.`}</strong> {current.why}</p>
                : <small className="study-hint">Press A–D or 1–4 to answer</small>}
            </div>
            {marked && <button className="study-primary" autoFocus onClick={next}>Next <ArrowRight size={18} /></button>}
          </div>
        </div>
      ) : <StudyResult text={`${score} out of ${total}`} retry={retry} onClose={panel.onClose} />}
    </StudyPanel>
  )
}

// From src/screens/Draw.tsx: wrote the floating quiz score on the board.
/*
  function recordScore(score: number, total: number) {
    const a = api.current
    if (!a || !study) return
    const { x, y, height } = study.intro
    const scene = a.getSceneElements()
    const line = lock(answerElements(`Quiz: ${score} out of ${total}`, undefined, x, y + height + 18))
    const dy = drop(line, scene, 18)
    const placed = dy ? line.map(e => newElementWith(e, { y: e.y + dy })) : line
    a.updateScene({ elements: [...scene, ...placed], captureUpdate: CaptureUpdateAction.IMMEDIATELY })
    motion.focus(a, placed)
    motion.think(a, x, placed[0].y)
    void motion.write(placed)
  }
*/
