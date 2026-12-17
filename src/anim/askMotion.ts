import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { centre, offset } from './motion'
import { move, still } from './startMotion'

const glide = 'cubic-bezier(.31,.08,.22,1)'

// One live, clickable Blob. Both seats stay in layout, even while he flies.
// Offsets are local so opening the rail or zooming the UI doesn't skew the arc.
export function useDock(docked: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const previous = useRef(false)
  useLayoutEffect(() => {
    const home = ref.current!
    const blob = home.querySelector<HTMLElement>('.blob-btn')!
    const bar = home.querySelector<HTMLElement>('.composer')!
    const seat = bar.querySelector<HTMLElement>('.ask-seat')!
    const input = bar.querySelector('input')!
    function place(animate: boolean) {
      const dx = bar.offsetLeft + bar.clientLeft + seat.offsetLeft + seat.offsetWidth / 2 - blob.offsetLeft - blob.offsetWidth / 2
      const dy = bar.offsetTop + bar.clientTop + seat.offsetTop + seat.offsetHeight / 2 - blob.offsetTop - blob.offsetHeight / 2
      const at = (t: number) => {
        const x = dx * (1 - (1 - t) ** 3) - (bar.offsetWidth < 440 ? 23 : 0) * Math.sin(Math.PI * t)
        const y = dy * t ** 2 - 14 * Math.sin(Math.PI * t)
        const scale = 1 - t * (1 - (44 / 138) / (blob.offsetWidth / 160)) // ends the same size whatever size Blob starts at
        return { transform: `translate(${x}px,${y}px) scale(${scale})` }
      }
      const running = blob.getAnimations().find(a => a.id === 'dock')
      const start = running && getComputedStyle(blob).transform
      running?.cancel()
      blob.style.transform = docked ? at(1).transform : ''
      if (!animate || still()) return
      const arc = Array.from({ length: 17 }, (_, i) => at(docked ? i / 16 : 1 - i / 16))
      const frames = start ? [{ transform: start }, arc[16]] : arc
      move(blob, frames, start ? 300 : 620, 0, glide).id = 'dock'
      const shift = seat.offsetWidth + parseFloat(getComputedStyle(bar).columnGap) - 16
      move(input, [{ transform: `translateX(${docked ? -shift : shift}px)` }, { transform: 'none' }], 340)
    }
    place(previous.current !== docked)
    previous.current = docked
    if (!docked) return
    // Ignore ResizeObserver's initial report.
    let size = [bar.offsetWidth, home.offsetHeight, bar.offsetTop].join()
    const observer = new ResizeObserver(() => {
      const next = [bar.offsetWidth, home.offsetHeight, bar.offsetTop].join()
      if (size !== next) place(false)
      size = next
    })
    observer.observe(home)
    observer.observe(bar)
    observer.observe(home.querySelector('h1')!)
    return () => observer.disconnect()
  }, [docked])
  return ref
}

export function enterBoard(change: () => void, focus: boolean, fromNote?: (main: Element) => void) {
  const home = document.querySelector<HTMLElement>('.ws-main > .subject-home:not([inert])')
  if (!home || still()) return change()
  const from = home.getBoundingClientRect()
  const bar = home.querySelector<HTMLElement>('.composer')!
  const source = bar.getBoundingClientRect()
  const blob = home.querySelector<HTMLElement>('.blob-btn')!
  const origin = blob.getBoundingClientRect()
  const scale = from.width / home.offsetWidth
  const side = focus ? document.querySelector<HTMLElement>('.ws-side:not(.is-closed)') : null
  const rail = side?.cloneNode(true) as HTMLElement | undefined
  const scroll = side?.scrollTop ?? 0

  flushSync(change)
  const board = document.querySelector<HTMLElement>('.ws-main > .note-board:not([inert])')
  if (!board) return
  const main = board.parentElement!
  // Suspense can take longer than the entire glide on a cold load. Keep the
  // outgoing surface in the new board's lifetime until we can measure Draw.
  home.inert = true
  Object.assign(home.style, {
    position: 'fixed', inset: 'auto', left: from.x / scale + 'px', top: from.y / scale + 'px',
    width: from.width / scale + 'px', height: from.height / scale + 'px', zIndex: 8,
  })
  home.querySelector('.focus-menu')?.remove()
  board.append(home)
  board.dataset.waiting = ''
  const observer = new MutationObserver(ready)
  observer.observe(board, { childList: true })
  ready()

  function ready() {
    const form = board?.querySelector<HTMLElement>('.board-ask .composer')
    if (!board || !home || !board.isConnected) return observer.disconnect()
    if (!form) return
    observer.disconnect()
    delete board.dataset.waiting
    if (still()) return home.remove()
    const to = form.getBoundingClientRect()
    const seat = form.querySelector('.board-blob')!
    const target = centre(seat.getBoundingClientRect())
    const ratio = source.width / to.width
    const start = centre(source), end = centre(to)
    const dx = (centre(origin).x - start.x) / ratio - (target.x - end.x)
    const dy = centre(origin).y - start.y - (target.y - end.y)
    const units = form.offsetWidth / to.width
    const zoom = origin.width / 160 / (44 / 138) * units
    // Keep the board pen free to move its own SVG when the answer starts.
    const arc = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      const x = dx * units * (1 - t) ** 3
      const y = dy * units * (1 - t * t)
      const size = zoom + (1 - zoom) * t
      return { transform: `translate(${x}px,${y}px) scale(${size / (ratio + (1 - ratio) * t)},${size})` }
    })
    move(seat, arc, 430, 0, glide)
    move(form, [
      { transform: `${offset(source, to, units)} scaleX(${ratio})` },
      { transform: 'none' },
    ], 570, 0, glide).id = 'ask-glide'
    move(form.querySelector('input')!, [{ opacity: 0 }, { opacity: 1 }], 240, 110)
    bar.style.visibility = 'hidden'
    blob.style.visibility = 'hidden'
    move(home.querySelector('.subject-brand')!, [{ opacity: 1 }, { opacity: 0 }], 125, 0, glide, 'forwards')
    const leave = move(home, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], 320, 0, glide, 'forwards')
    leave.onfinish = leave.oncancel = () => home.remove()
    if (rail) {
      rail.inert = true
      rail.classList.add('departing-rail')
      board.append(rail)
      rail.scrollTop = scroll
      const hide = move(rail, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(-24px)' }], 350)
      hide.onfinish = hide.oncancel = () => rail.remove()
    }
    fromNote?.(main)
    main.querySelectorAll('.tab.on, .note-head, .toolbox, .board-ask .warn, .focus-line, .board-chips').forEach(el => {
      if (fromNote && el.classList.contains('tab')) return
      move(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 360, el.classList.contains('toolbox') ? 360 : 130)
    })
  }
}
