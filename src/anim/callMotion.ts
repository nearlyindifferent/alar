import { useLayoutEffect, useRef, type RefObject } from 'react'
import { centre } from './motion'
import { move, still } from './startMotion'

// The seat stays put for the board pen. Fly its live character, including its
// gaze and outfit, to the space reserved by the stage's full-size viewBox.
export function useCallMotion(home: RefObject<HTMLSpanElement | null>, calling: boolean, drawing: boolean, low = false) {
  const stage = useRef<HTMLDivElement>(null)
  const away = useRef(false)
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
      if (still()) return
      const frames = Array.from({ length: 17 }, (_, i) => pose(i / 16))
      const flight = move(el, frames, first ? 520 : 310, 0, 'cubic-bezier(.31,.08,.22,1)')
      flight.id = 'call-flight'
    }

    fly(true)
    if (!still() && !calling) {
      move(blob.nextElementSibling!, [{ opacity: 0 }, { opacity: 1 }], 185, 310)
    } else if (!still() && panel) {
      move(panel.lastElementChild!, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 310, 185)
    }
    if (!target || !panel) return
    // A different status (e.g. Mic off) also shifts the centred low seat.
    let seat = destination(target.getBoundingClientRect())
    const observer = new ResizeObserver(() => {
      const next = board.getBoundingClientRect()
      const point = destination(target.getBoundingClientRect())
      if (next.width !== base.width || next.height !== base.height ||
        Math.abs(point.x - seat.x) > .5 || Math.abs(point.y - seat.y) > .5) fly(false)
      seat = point
    })
    observer.observe(board)
    observer.observe(panel)
    if (bar) observer.observe(bar)
    return () => observer.disconnect()
  }, [calling, drawing, low, home])
  return stage
}
