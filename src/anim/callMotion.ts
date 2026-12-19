import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { centre } from './motion'
import { move, still } from './startMotion'
import { bounce, callPlay, type PlayMood } from './callPlay'
import { cue } from './onboardingSound'

// The seat stays put for the board pen. Fly its live character, including its
// gaze and outfit, to the space reserved by the stage's full-size viewBox.
export function useCallMotion(home: RefObject<HTMLSpanElement | null>, calling: boolean, drawing: boolean, low = false) {
  const stage = useRef<HTMLDivElement>(null)
  const away = useRef(false)
  const drop = useRef<{ x: number; y: number } | null>(null)
  const [reaction, setReaction] = useState<PlayMood>()
  useLayoutEffect(() => {
    const blob = home.current
    if (!blob || (!calling && !away.current)) return
    // The seat sits in the title strip, outside the board itself, so find the board through the note.
    const found = blob.closest<HTMLElement>('.draw') ?? blob.closest('.note-board')?.querySelector<HTMLElement>('.draw')
    if (!found) return
    const board: HTMLElement = found
    const panel = stage.current
    const target = panel?.firstElementChild
    const bar = low ? panel?.closest('.board-ask') : null
    const start = calling && !away.current
    away.current = calling
    if (!calling) drop.current = null
    let timeout: number
    setReaction(undefined)
    const play = panel && callPlay(panel, blob, board, drop, mood => {
      clearTimeout(timeout)
      setReaction(mood)
      if (!mood) return
      if (!still()) cue(mood === 'happy' ? 'pick' : mood === 'dizzy' ? 'back' : 'drop-1')
      timeout = window.setTimeout(() => setReaction(undefined), mood === 'dizzy' ? 2100 : 1350)
    })
    const hero = start && board.closest('.note-board')?.querySelector('.subject-home[inert] .blob-btn svg')
    let base = board.getBoundingClientRect()
    // The first stroke starts a transform transition on the ask bar. Its
    // resting transform is horizontal only. Aim at the final seat, not the
    // bar's current position halfway down the board.
    function destination(rect: DOMRect) {
      const point = centre(rect)
      if (bar) point.y -= new DOMMatrixReadOnly(getComputedStyle(bar).transform).m42
      return point
    }

    function fly(first: boolean) {
      const el = blob!
      play?.layout()
      const frame = board.getBoundingClientRect()
      const origin = first && hero ? hero : el
      const from = origin.getBoundingClientRect()
      const a = centre(from)
      // When the rail closes, the seat itself changes screen position.
      a.x += base.x + base.width / 2 - frame.x - frame.width / 2
      a.y += base.y - frame.y
      base = frame
      el.getAnimations().forEach(anim => anim.cancel())
      el.style.transform = ''
      const seat = el.getBoundingClientRect()
      if (!seat.width) return
      const units = el.offsetWidth / seat.width
      const b = centre(seat)
      // enterBoard slides the title down by 10px during its fade. The
      // character's landing point must be relative to the settled title.
      const title = el.closest('.note-head')
      if (title && target) b.y -= new DOMMatrixReadOnly(getComputedStyle(title).transform).m42
      const dest = target?.getBoundingClientRect() ?? seat
      const c = destination(dest)
      const initial = from.width / seat.width * (origin === el ? 1 : 138 / 160)
      const scale = dest.width / seat.width * (target ? 138 / 160 : 1)
      const pose = (t: number) => {
        const arc = Math.sin(Math.PI * t)
        const dx = (a.x - b.x + (c.x - a.x) * t) * units
        const dy = (a.y - b.y + (c.y - a.y) * t) * units
        const lift = Math.min(32, Math.abs(c.y - a.y) * units / 4)
        return { transform: `translate(${dx - lift * arc}px,${dy - lift * arc}px) scale(${initial + (scale - initial) * t})` }
      }
      if (target) el.style.transform = pose(1).transform
      play?.placed(el.style.transform, units)
      if (still()) return
      const frames = Array.from({ length: 17 }, (_, i) => pose(i / 16))
      const flight = move(el, frames, first ? 620 : 310, calling ? 0 : 240, bounce)
      flight.id = 'call-flight'
    }

    fly(true)
    if (!still() && !calling) {
      move(blob.nextElementSibling!, [{ opacity: 0 }, { opacity: 1 }], 185, 610)
    } else if (!still() && panel) {
      move(panel.lastElementChild!, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 310, 185)
    }
    if (!target || !panel) return
    // A different status (e.g. Mic off) also shifts the centred low seat.
    let width = panel.offsetWidth, height = panel.offsetHeight
    const ask = board.querySelector<HTMLElement>('.board-ask')!
    let askHeight = ask.offsetHeight
    const observer = new ResizeObserver(() => {
      const next = board.getBoundingClientRect()
      if (next.width !== base.width || next.height !== base.height ||
        width !== panel.offsetWidth || height !== panel.offsetHeight || askHeight !== ask.offsetHeight) fly(false)
      width = panel.offsetWidth
      height = panel.offsetHeight
      askHeight = ask.offsetHeight
    })
    observer.observe(board)
    observer.observe(panel)
    observer.observe(ask)
    return () => { observer.disconnect(); play?.dispose(); clearTimeout(timeout) }
  }, [calling, drawing, low, home])
  return { stage, reaction }
}
