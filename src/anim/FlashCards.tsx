import { useState, type KeyboardEvent } from 'react'
import type { Card } from '../lib/blob'
import { StudyPanel, StudyResult, type PanelProps } from './StudyPanel'
import { cue } from './studySound'

type Props = PanelProps & Pick<Extract<Card, { kind: 'flashcards' }>, 'cards'>

export function FlashCards({ cards, ...panel }: Props) {
  const [stack, setStack] = useState(cards)
  const [back, setBack] = useState(false)
  const [turn, setTurn] = useState(0)
  const current = stack[0]
  const known = cards.length - stack.length

  function grade(again: boolean) {
    const rest = stack.slice(1)
    if (again) rest.push(current)
    cue(rest.length ? 'pick' : 'done')
    setStack(rest)
    setBack(false)
    setTurn(turn + 1)
  }

  function shortcut(e: KeyboardEvent) {
    // Keep native Space activation for Again, Got it and the close button.
    if (current && e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      setBack(!back)
    }
  }

  return (
    <StudyPanel {...panel} title="Flashcards" step={turn} shortcut={shortcut}
      count={`${known} of ${cards.length} known`} progress={known / cards.length}>
      {current ? (
        <div key={turn} className="study-deck">
          <div className="study-stack" data-layers={Math.min(stack.length, 3)}>
            <button className="study-flip" data-study-start aria-pressed={back} aria-keyshortcuts="Space" onClick={() => setBack(!back)}>
              <span className="study-face" aria-hidden={back}>
                <span>{current.front}</span>
              </span>
              <span className="study-face study-back" aria-hidden={!back}>
                <span>{current.back}</span>
              </span>
            </button>
          </div>
          <div className="study-actions">
            {back ? <>
              <button onClick={() => grade(true)}>Again</button>
              <button className="study-primary" onClick={() => grade(false)}>Got it</button>
            </> : <small className="study-hint">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 11V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M2 10c-3 5 9 7 18 4l-3-2m3 2-2 3" />
              </svg>
              Tap<span> or press Space</span> to flip
            </small>}
          </div>
        </div>
      ) : <StudyResult text="All done" onClose={panel.onClose} />}
    </StudyPanel>
  )
}
