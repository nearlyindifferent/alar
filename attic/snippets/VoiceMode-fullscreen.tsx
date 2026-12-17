import { useEffect, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { liveContext, startLive, type LiveEvent } from '../lib/live'
import { useAlar } from '../lib/store'

type Line = { who: 'you' | 'blob'; text: string }

/** Talking with Blob out loud, like a voice call. Short by default; the server decides how long. */
export function VoiceMode({ subjectId, onClose }: { subjectId?: string; onClose: () => void }) {
  const blobName = useAlar((s) => s.settings.blobName)
  const [state, setState] = useState<'connecting' | 'listening' | 'speaking' | 'ended'>('connecting')
  const [why, setWhy] = useState('')
  const [left, setLeft] = useState<number | null>(null)
  const [lines, setLines] = useState<Line[]>([])

  useEffect(() => {
    let stop: (() => void) | undefined
    const on = (e: LiveEvent) => {
      if (e.kind === 'state') { setState(e.state); if (e.reason === 'time') setWhy('Time is up for this conversation.') }
      else if (e.kind === 'time') setLeft(e.left)
      else {
        const who = e.kind
        setLines((ls) => (ls.length && ls[ls.length - 1].who === who ? [...ls.slice(0, -1), { who, text: ls[ls.length - 1].text + e.text }] : [...ls, { who, text: e.text.trimStart() }]).slice(-6))
      }
    }
    // Started a tick later so React's development double-run does not open two sessions.
    const t = setTimeout(() => { startLive(liveContext(subjectId), on).then((s) => { stop = s }).catch((err: Error) => { setWhy(err.message); setState('ended') }) }, 0)
    return () => { clearTimeout(t); stop?.() }
  }, [subjectId])

  const label = why || { connecting: `Calling ${blobName}...`, listening: 'Listening', speaking: `${blobName} is talking`, ended: 'Call ended' }[state]
  const mmss = left === null ? '' : `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')} left`
  return (
    <div className="voice-mode" role="dialog" aria-modal="true" aria-label={`Talking with ${blobName}`}>
      <div className="voice-blob"><LiquidBlob mood={state === 'speaking' ? 'talking' : state === 'listening' ? 'listening' : state === 'ended' ? 'idle' : 'thinking'} size={200} /></div>
      <p className="voice-state" aria-live="polite">{label}</p>
      <div className="voice-lines">
        {lines.map((l, i) => <p key={i} className={l.who}>{l.text}</p>)}
      </div>
      <div className="voice-foot">
        <span>{state !== 'ended' && mmss}</span>
        <button type="button" className={state === 'ended' ? '' : 'voice-end'} onClick={onClose}>{state === 'ended' ? 'Close' : 'End'}</button>
      </div>
    </div>
  )
}

/* CSS from index.css
.voice-mode { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 32px; background: var(--paper); }
.voice-state { margin: 0; font-size: 20px; font-weight: 500; letter-spacing: -0.02em; color: var(--ink); }
.voice-lines { width: min(560px, 100%); min-height: 120px; max-height: 32vh; overflow-y: auto; display: grid; gap: 8px; align-content: end; }
.voice-lines p { margin: 0; font-size: 16px; line-height: 1.5; }
.voice-lines .you { color: var(--ink-2); text-align: right; }
.voice-lines .blob { color: var(--ink); }
.voice-foot { display: flex; align-items: center; gap: 16px; color: var(--ink-2); font-size: 14px; font-variant-numeric: tabular-nums; }
.voice-foot button { padding: 10px 22px; border-radius: 999px; border: 1px solid rgb(0 0 0 / 0.14); background: #fff; color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
.voice-foot .voice-end { background: var(--ink); color: #fff; border-color: var(--ink); }
*/
