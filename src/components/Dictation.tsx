import { useEffect, useRef, useState } from 'react'
import { dictate, type Dictation } from '../lib/voice'

const BARS = 40

/**
 * The mic in an ask bar. Words appear in the box as you talk and nothing is sent on a pause: the student
 * stops (keeps the words to edit), sends, or cancels (puts back what was typed before).
 */
export function useDictation(setText: (t: string) => void, onError: (message: string) => void) {
  const [on, setOn] = useState(false)
  const [levels, setLevels] = useState<number[]>([])
  const d = useRef<Dictation | null>(null)
  const before = useRef('')
  const text = useRef('')
  const then = useRef<((t: string) => void) | null>(null)

  const start = (current: string) => {
    if (d.current) return
    before.current = current
    text.current = current
    setLevels([])
    setOn(true)
    let last = 0
    d.current = dictate(
      (t) => { text.current = [current, t].filter(Boolean).join(' '); setText(text.current) },
      (v) => { const now = performance.now(); if (now - last > 60) { last = now; setLevels((ls) => [...ls.slice(1 - BARS), v]) } },
      (err) => {
        d.current = null
        setOn(false)
        const next = then.current
        then.current = null
        if (err === 'not-allowed' || err === 'service-not-allowed') onError('Allow the microphone to talk.')
        else if (err === 'audio-capture') onError('No microphone found.')
        else if (err === 'not-supported') onError('This browser cannot listen. Try Chrome or Edge, or type.')
        else if (next && text.current.trim()) next(text.current.trim())
      },
    )
  }
  const stop = () => d.current?.finish()
  const send = (fn: (t: string) => void) => { then.current = fn; d.current?.finish() }
  const cancel = () => { then.current = null; d.current?.cancel(); setText(before.current) }
  useEffect(() => () => d.current?.cancel(), [])
  return { on, levels, start, stop, send, cancel }
}

/** A running line of the mic's loudness: dots when quiet, bars when talking. */
export function Waveform({ levels }: { levels: number[] }) {
  const bars = [...Array<number>(Math.max(0, BARS - levels.length)).fill(0), ...levels.slice(-BARS)]
  return (
    <span className="waveform" aria-hidden>
      {bars.map((v, i) => <i key={i} style={{ height: `${Math.max(3, Math.round(Math.min(1, v * 1.6) * 22))}px` }} />)}
    </span>
  )
}
