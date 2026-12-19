import { useEffect, useRef, useState } from 'react'
import { cue } from '../anim/onboardingSound'
import type { FocusRequest } from '../lib/agent'

const key = 'alar.focus.minutes'
// The picker is only mounted while the plus menu is open. Its host listens all the time.
export function useFocusCommands(boardId: string | undefined, active: boolean, start: (minutes: number) => void, stop?: () => void) {
  useEffect(() => {
    const receive = (event: Event) => {
      const req = (event as CustomEvent<FocusRequest>).detail
      if (!req || req.boardId !== boardId || req.result) return
      if (req.minutes !== undefined) {
        if (active) { req.result = 'Focus is already running.'; return }
        start(req.minutes)
        req.result = 'Started focus for ' + req.minutes + ' minutes.'
      } else if (active && stop) {
        stop()
        req.result = 'Stopped focus.'
      }
    }
    window.addEventListener('alar:focus', receive)
    return () => window.removeEventListener('alar:focus', receive)
  }, [boardId, active, start, stop])
}

const clamp = (m: number) => Math.max(5, Math.min(180, m))
function saved() {
  try {
    const m = Number(localStorage.getItem(key))
    if (Number.isInteger(m) && m >= 5 && m <= 180) return m
  } catch { /* Storage is optional. */ }
  return 25
}

export function FocusTimer({ onStart }: { onStart: (minutes: number) => void }) {
  const [value, setValue] = useState(() => String(saved()))
  const timer = useRef<number>(undefined)
  const held = useRef(false)
  const minutes = clamp(Number(value || saved()))
  function stop() { clearTimeout(timer.current) }
  useEffect(() => stop, [])

  function start() {
    try { localStorage.setItem(key, String(minutes)) } catch { /* Private browsing */ }
    cue('pick')
    onStart(minutes)
  }

  function step(by: number) {
    const change = () => setValue(v => String(clamp(Number(v || saved()) + by)))
    function repeat() {
      held.current = true
      change()
      timer.current = window.setTimeout(repeat, 120)
    }
    return (
      <button type="button" aria-label={by > 0 ? 'Add 5 minutes' : 'Subtract 5 minutes'}
        onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary) return
          e.currentTarget.setPointerCapture(e.pointerId)
          held.current = false
          timer.current = window.setTimeout(repeat, 400)
        }}
        onPointerUp={stop} onLostPointerCapture={stop} onPointerCancel={stop}
        onContextMenu={e => e.preventDefault()}
        onClick={e => { if (!held.current || !e.detail) change() }}>
        {by > 0 ? '+' : '−'}
      </button>
    )
  }

  return (
    <span className="focus-timer" role="group" aria-label="Focus timer">
      {step(-5)}
      <label>
        <input inputMode="numeric" aria-label="Focus minutes" value={value}
          onChange={e => { if (/^\d*$/.test(e.target.value)) setValue(e.target.value) }}
          onBlur={() => setValue(String(minutes))}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); start() }
          }} />
        min
      </label>
      {step(5)}
      <button type="button" className="timer-start" onClick={start}>Start</button>
    </span>
  )
}
