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
