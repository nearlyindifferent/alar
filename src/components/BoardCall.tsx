import { useEffect, useRef, useState } from 'react'
import { liveContext, startLive, type LiveCall, type LiveEvent } from '../lib/live'
import type { AgentContext } from '../lib/agent'
import { say } from '../lib/voice'

export type CallState = 'connecting' | 'listening' | 'speaking' | 'ended'
export type CallLine = { who: 'you' | 'blob'; text: string }

/**
 * Talking with Blob on the board. While `on`, a live voice session runs; Blob can ask the board to draw (`draw`),
 * and typed text goes into the same conversation. `onEnd` gets a plain reason when the call stops by itself.
 */
export function useBoardCall(on: boolean, agent: AgentContext, boardText: () => string, draw: (request: string) => string, onEnd: (why: string) => void) {
  const { subjectId, boardId } = agent
  const [state, setState] = useState<CallState>('connecting')
  const [lines, setLines] = useState<CallLine[]>([])
  const [left, setLeft] = useState<number | null>(null)
  const [muted, setMuted] = useState(false)
  const call = useRef<LiveCall | null>(null)
  const latest = useRef({ boardText, draw, onEnd, agent })
  latest.current = { boardText, draw, onEnd, agent }

  useEffect(() => {
    if (!on) return
    setState('connecting'); setLines([]); setLeft(null); setMuted(false)
    let stopped = false
    const ev = (e: LiveEvent) => {
      if (e.kind === 'state') {
        setState(e.state)
        if (e.state === 'ended' && !stopped && e.reason === 'goodbye') {
          latest.current.onEnd('')
          say('See you soon!', () => {}, () => {}, 'local')
          return
        }
        if (e.state === 'ended' && !stopped) latest.current.onEnd(e.reason === 'time' ? 'Time is up for this conversation.' : e.reason === 'mic' ? 'The microphone stopped.' : 'The call ended.')
      } else if (e.kind === 'time') setLeft(e.left)
      else {
        const who = e.kind
        setLines((ls) => (ls.length && ls[ls.length - 1].who === who ? [...ls.slice(0, -1), { who, text: ls[ls.length - 1].text + e.text }] : [...ls, { who, text: e.text.trimStart() }]).slice(-4))
      }
    }
    const board = latest.current.boardText()
    const context = liveContext(subjectId) + (board ? `\nOn the board now:\n${board.slice(0, 1500)}` : '')
    // Started a tick later so React's development double-run does not open two sessions.
    const t = setTimeout(() => {
      const handler = Object.assign((r: string) => latest.current.draw(r), { agent: latest.current.agent })
      startLive(context, ev, handler)
        .then((c) => { if (stopped) c.stop(); else call.current = c })
        .catch((err: Error) => { if (!stopped) latest.current.onEnd(err.message) })
    }, 0)
    return () => { stopped = true; clearTimeout(t); call.current?.stop(); call.current = null }
  }, [on, subjectId, boardId])

  const mute = (off: boolean) => { setMuted(off); call.current?.mute(off) }
  const send = (text: string) => call.current?.send(text)
  const end = (after?: () => void) => {
    call.current?.stop()
    latest.current.onEnd('')
    after?.()
  }
  return { state, lines, left, muted, mute, send, end }
}
