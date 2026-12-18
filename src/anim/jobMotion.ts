import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { jobButtons } from '../lib/boardJob'
import type { JobPose } from './blobGestures'
import { centre } from './motion'
import { move, still } from './startMotion'
import { calendar } from './jobCalendar'
import { cue as sound } from './onboardingSound'
import { snapshot } from './jobSidebar'

type Card = ReturnType<typeof jobButtons>[number]
type Action = 'approve' | 'decline' | 'undo'
type Cue = { id: string; act: Action; sidebar: ReturnType<typeof snapshot> }

export const jobScale = 1.55
export function jobMargin(edge: number) {
  return edge < 62 ? { x: 42, y: -58 } : { x: Math.max(36 - edge, -44), y: 13 }
}

// Keep using the composer's live SVG. Its own idle, gaze, outfit and blink
// continue while we position it in the margin of the latest waiting plan.
export function useJobMotion(home: RefObject<HTMLSpanElement | null>, layer: RefObject<HTMLDivElement | null>, jobs: Card[], busy: boolean) {
  const pending = useRef<Cue | null>(null)
  const running = useRef<Animation[]>([])
  function stop() {
    running.current.forEach(a => a.cancel())
    running.current = []
  }

  useLayoutEffect(() => {
    const seat = home.current
    // Blob is portalled into the note header (or still flying in from the start page). Only the ink layer stays on the board.
    const board = layer.current?.parentElement
    if (!seat || !board) return
    const blob = seat.querySelector('svg')!
    const waiting = jobs.findLast(j => j.data.status === 'waiting')
    const cue = pending.current
    const card = cue && jobs.find(j => j.id === cue.id)
    const place = (j: Card) => {
      const frame = board.getBoundingClientRect()
      const from = centre(seat.getBoundingClientRect())
      const margin = jobMargin(j.edge)
      const x = Math.max(38, j.edge + margin.x), y = Math.max(30, j.top + margin.y)
      return { x, y, dx: frame.left + x - from.x, dy: frame.top + y - from.y }
    }
    const pose = (x: number, y: number, turn = 0, squash = 1) =>
      `translate(${x}px,${y}px) rotate(${turn}deg) scale(${jobScale / squash},${jobScale * squash})`
    function position() {
      if (busy) return
      const p = waiting && place(waiting)
      blob.style.transform = p && !still() ? pose(p.dx, p.dy) : ''
    }
    position()
    if (cue && card && card.data.status === ({ approve: 'done', decline: 'declined', undo: 'undone' } as const)[cue.act]) {
      pending.current = null
      if (!still()) {
        const { proposal } = card.data
        const undo = cue.act === 'undo'
        const dates = proposal.what === 'calendar'
        if (dates) sound(undo ? 'back' : cue.act === 'approve' ? 'pick' : 'tap')
        const count = dates ? proposal.events.length : proposal.what === 'plan' ? proposal.study.steps.length : proposal.plan.chapters.length
        const step = Math.min(330, 1160 / Math.max(1, count))
        const p = place(card)
        const frame = board.getBoundingClientRect()
        const origin = { x: frame.left + p.x - 24, y: frame.top + p.y }
        const actions = board.querySelector<HTMLElement>(`[data-job="${CSS.escape(card.id)}"]`)
        const duration = undo ? 1080 : cue.act === 'decline' ? 890 :
          dates ? 1470 + step * count : 1660 + step * (count - 1)
        const frames: Keyframe[] = []
        const at = (ms: number, x = 0, y = 0, tilt = 0, squash = 1) =>
          frames.push({ offset: ms / duration, transform: pose(p.dx + x, p.dy + y, tilt, squash), easing: 'ease-in-out' })
        if (undo) {
          frames.push({ offset: 0, transform: 'none', easing: 'ease-in-out' })
          at(300)
          at(430, 0, 3, 0, .91)
          at(550, 0, -9, -12, 1.06)
          at(680, 0, -6, 8)
          at(770)
        } else if (cue.act === 'decline') {
          at(0)
          at(100, 0, -3)
          at(260, 0, 6, 8, .82)
          at(445)
        } else if (dates) {
          // Prefer the margin, then the space above the question. Keep the
          // page clear of the composer even when the student has panned.
          const above = card.edge < 180 && card.top >= 215
          const left = Math.max(8, Math.min(board.clientWidth - 162, above ? board.clientWidth / 2 - 77 : card.edge - 174))
          const bottom = board.querySelector('.board-ask')?.getBoundingClientRect().top ?? frame.bottom
          const top = Math.max(48, Math.min(bottom - frame.top - 160, above ? card.top - 185 : p.y + 32))
          const dx = left + 77 - p.x, dy = top - 25 - p.y
          const { book, tuck } = calendar(board, proposal.events, left, top, step, dx, dy)
          running.current.push(...book.getAnimations({ subtree: true }))
          at(0)
          at(180, dx * .55, above ? dy * .65 : dy - 10, -9)
          at(365, dx, dy, 4)
          for (let i = 0; i < count; i++) {
            at(410 + step * (i + .3), dx, dy + 6, i % 2 ? -7 : 7, .9)
            at(410 + step * (i + .95), dx, dy)
          }
          at(tuck, dx, dy)
          at(tuck + 260, dx, dy + 4, 0, .92)
        } else {
          at(0)
          for (let i = 0; i < count; i++) {
            at(105 + i * step, 5, 3, 6, .88)
            at(105 + (i + .49) * step, -8, -5, -9, 1.06)
            at(105 + (i + .96) * step)
          }
          at(duration - 395)
        }
        frames.push({ offset: 1, transform: blob.style.transform || 'none' })
        if (!busy) {
          if (cue.act !== 'decline') blob.dispatchEvent(new CustomEvent<JobPose>('alar:job', {
            detail: { name: undo ? 'shrug' : proposal.what === 'plan' ? 'chapters' : proposal.what, duration },
          }))
          running.current.push(move(blob, frames, duration, 0, 'linear'))
        }
        if (cue.act !== 'decline') running.current.push(...cue.sidebar(proposal, undo, origin, step, duration))
        const label = actions?.querySelector('span')
        if (label) running.current.push(move(label, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 180, duration - 45))
        const group = running.current
        void Promise.allSettled(group.map(a => a.finished)).then(() => {
          if (running.current === group) running.current = []
        })
      }
    }
    if (!waiting || busy) return
    const resize = new ResizeObserver(position)
    resize.observe(board)
    resize.observe(seat)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', position)
    const calm = new MutationObserver(position)
    calm.observe(document.documentElement, { attributeFilter: ['data-calm'] })
    return () => {
      resize.disconnect()
      calm.disconnect()
      media.removeEventListener('change', position)
      blob.style.transform = ''
    }
  }, [home, layer, jobs, busy])

  useLayoutEffect(() => stop, [])
  return (id: string, act: Action) => {
    stop()
    const board = layer.current?.parentElement
    if (board && !still()) pending.current = { id, act, sidebar: snapshot(board) }
  }
}
