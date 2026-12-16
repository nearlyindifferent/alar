import { useEffect, useRef, useState } from 'react'
import { createLearnLinePicker, type LearnSituation } from '../lib/learnLines'
import { play, reduced } from './motion'

// The picker belongs to the journey so it remembers prompts across retries.
export function useLearnCompanion() {
  const button = useRef<HTMLButtonElement>(null)
  const [pickLine] = useState(createLearnLinePicker)
  const [speech, setSpeech] = useState<{ situation: LearnSituation; line: string }>({ situation: 'read', line: '' })
  const [tap, setTap] = useState('')
  const [gaze, setGaze] = useState<{ x: number; y: number }>()

  function react(situation: LearnSituation) {
    setSpeech({ situation, line: pickLine(situation) })
    setGaze(undefined)
    setTap('')
  }

  useEffect(() => {
    if (!tap) return
    const squish = !reduced() && button.current ? play(button.current, [
      { transform: 'none' },
      { transform: 'translateY(6%) scale(1.1,.78)', offset: .27 },
      { transform: 'translateY(-6%) scale(.93,1.08)', offset: .6 },
      { transform: 'none' },
    ], 410) : undefined
    const timeout = window.setTimeout(() => setTap(''), 2400)
    return () => {
      squish?.cancel()
      window.clearTimeout(timeout)
    }
  }, [tap])

  function watch(target: HTMLButtonElement, locking = false) {
    if (!button.current) return
    if (locking) setTap('')
    const a = button.current.getBoundingClientRect()
    const b = target.getBoundingClientRect()
    const x = b.left + b.width / 2 - a.left - a.width / 2
    const y = b.top + b.height / 2 - a.top - a.height / 2
    const distance = Math.max(1, Math.hypot(x, y))
    setGaze({ x: .86 * x / distance, y: y / distance })
  }

  return { react, watch, props: { ...speech, button, gaze, tap, onTap: () => setTap(pickLine('tap')) } }
}
