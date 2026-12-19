import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { liveContext, startLive, type LiveCall, type LiveEvent } from '../lib/live'
import type { AgentContext } from '../lib/agent'
import { say } from '../lib/voice'
import { emotionFor, emotionHold } from '../anim/blobEmotion'
import type { Mood } from '../anim/LiquidBlob'
import { still } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'
import { fakeCall } from './fakeCall'

export const rehearsing = import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fakecall')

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
  const [mood, setMood] = useState<Mood>('thinking')
  const [wave, setWave] = useState<'hello' | 'goodbye'>()
  const wasOn = useRef(false)
  const hold = useRef(emotionHold())
  const latest = useRef({ boardText, draw, onEnd, agent })
  latest.current = { boardText, draw, onEnd, agent }

  useLayoutEffect(() => {
    if (!on && !wasOn.current) return
    wasOn.current = on
    hold.current = emotionHold()
    if (still()) { setWave(undefined); return }
    setWave(on ? 'hello' : 'goodbye')
    cue(on ? 'blob-born' : 'back')
    const timer = setTimeout(() => setWave(undefined), on ? 1200 : 930)
    return () => clearTimeout(timer)
  }, [on])

  const last = lines.at(-1)
  const next = emotionFor({ state, blobText: last?.who === 'blob' ? last.text : '', youText: last?.who === 'you' ? last.text : '' })
  useEffect(() => {
    if (!on) return
    let timer: number
    function update() {
      const result = hold.current(next, performance.now())
      setMood(result.mood)
      if (result.retry) timer = window.setTimeout(update, result.retry)
    }
    update()
    return () => clearTimeout(timer)
  }, [on, next])

  useEffect(() => {
    if (!on) return
    setState('connecting'); setLines([]); setLeft(null); setMuted(false)
    let stopped = false
    const ev = (e: LiveEvent) => {
      if (stopped) return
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
    if (import.meta.env.DEV && rehearsing) {
      const rehearsal = call.current = fakeCall(ev)
      return () => { stopped = true; rehearsal.stop(); call.current = null }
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
  const level = () => state === 'speaking' || state === 'listening' ? call.current?.level(state === 'listening') : undefined
  return { state, lines, left, muted, mute, send, end, mood, wave, level }
}
