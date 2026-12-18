import { flushSync } from 'react-dom'
import { ease, move, still } from '../anim/startMotion'

const cards = (row: HTMLElement) => Array.from(row.querySelectorAll<HTMLElement>('.widgets-grid > .widget-card'))

// Leave the final text in layout and in the accessibility tree throughout.
export function arrive(row: HTMLElement) {
  if (still()) return
  const counts: { el: HTMLElement; value: number; delay: number }[] = []
  const entrances = cards(row).map((card, i) => {
    const delay = i * 48
    card.querySelectorAll<HTMLElement>('[data-count]').forEach(el => {
      const value = Number(el.textContent)
      if (value > 1) {
        counts.push({ el, value, delay })
        el.dataset.count = '0'
      }
    })
    return move(card, [
      { transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 },
    ], 310, delay)
  })
  const start = performance.now()
  let frame = 0
  function count(now: number) {
    const stop = still()
    let running = false
    for (const { el, value, delay } of counts) {
      const t = Math.max(0, (now - start - delay) / 410)
      if (stop || t >= 1 || Number(el.textContent) !== value) el.dataset.count = ''
      else {
        el.dataset.count = String(Math.round(value * (1 - (1 - t) ** 3)))
        running = true
      }
    }
    if (running) frame = requestAnimationFrame(count)
  }
  if (counts.length) frame = requestAnimationFrame(count)
  return () => {
    cancelAnimationFrame(frame)
    counts.forEach(({ el }) => { el.dataset.count = '' })
    entrances.forEach(a => a.cancel())
  }
}

// Snapshot the painted positions, including unfinished moves. Measure again
// after Grid has picked its new column widths and row heights.
export function rearrange(row: HTMLElement, change: () => void, picker?: HTMLElement) {
  if (still()) return flushSync(change)
  const source = picker?.getBoundingClientRect()
  const before = new Map(cards(row).map(el => [el, el.getBoundingClientRect()]))
  const wide = new Set(row.querySelectorAll('.widget-card.is-wide'))
  const held = row.querySelector('.is-dragging')
  row.querySelector('.widgets-grid')?.getAnimations().forEach(a => a.cancel())
  for (const el of before.keys()) {
    for (const a of el.getAnimations()) {
      if (!(a instanceof CSSTransition)) a.cancel()
    }
  }
  flushSync(change)
  const bounds = row.getBoundingClientRect()
  const unit = row.offsetWidth / bounds.width
  const after = new Map(cards(row).map(el => [el, el.getBoundingClientRect()]))
  const delay = before.size > after.size ? 100 : 0
  const grid = row.querySelector('.widgets-grid')
  const resized = Array.from(after.keys()).find(el => before.has(el) && wide.has(el) !== el.classList.contains('is-wide'))
  // A wrapping card crosses the width of the row. Clear that row before
  // sliding across, and follow the same route backwards when shrinking.
  const wraps = resized && Array.from(after).some(([el, rect]) => {
    const old = before.get(el)
    return old && Math.abs(old.top - rect.top) > rect.height / 2
  })
  const duration = wraps ? 395 : resized ? 300 : 245
  if (grid && (resized || Array.from(after).some(([el, rect]) => before.has(el) && before.get(el)!.height !== rect.height))) {
    // A tall card moving between rows must not push the next row twice:
    // the translations below already account for the change in row height.
    const tracks = { gridTemplateRows: getComputedStyle(grid).gridTemplateRows }
    move(grid, [tracks, tracks], duration, delay)
  }
  const empty = row.querySelector('.widgets-none')
  if (empty) move(empty, [{ opacity: 0 }, { opacity: 1 }], 150, delay)
  for (const [el, rect] of before) {
    if (after.has(el)) continue
    // React has already removed the card. Only its inert image folds away.
    const copy = el.cloneNode(true) as HTMLElement
    copy.inert = true
    copy.removeAttribute('data-widget-id')
    copy.setAttribute('aria-hidden', 'true')
    Object.assign(copy.style, {
      position: 'absolute', pointerEvents: 'none', minHeight: '0', overflow: 'hidden',
      left: (rect.left - bounds.left) * unit + 'px', top: (rect.top - bounds.top) * unit + 'px',
      width: rect.width * unit + 'px', height: rect.height * unit + 'px', transformOrigin: 'top center',
    })
    row.append(copy)
    const exit = move(copy, [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'perspective(600px) rotateX(-72deg) scale(.94,.32)' },
    ], 175, 0, 'ease-in')
    exit.onfinish = exit.oncancel = () => copy.remove()
  }
  for (const [el, rect] of after) {
    if (el.classList.contains('is-dragging')) continue
    const old = before.get(el)
    if (el === resized) {
      // Even in a single-column layout the arrows should acknowledge the tap.
      const arrows = el.querySelector('.widget-size svg')
      if (arrows) move(arrows, [{ transform: 'scale(.55)' }, { transform: 'none' }], 245)
    }
    const from = old ?? source
    if (!from || !rect.width || !rect.height) continue
    const dx = (from.left - rect.left) * unit
    const dy = (from.top - rect.top) * unit
    const translate = `translate(${dx}px,${dy}px)`
    if (!old) {
      const x = dx + (from.width - rect.width * .55) * unit / 2
      const y = dy + (from.height - rect.height * .55) * unit / 2
      move(el, [
        { transform: `translate(${x}px,${y}px) scale(.55)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ], 320)
    } else if (el === held) {
      const transform = `${translate} scale(${from.width / rect.width},${from.height / rect.height})`
      move(el, [{ transform, zIndex: 10 }, { transform: 'none', zIndex: 10 }], 300, 0, 'cubic-bezier(.2,.78,.3,1.14)')
    } else if (dx || dy || from.width !== rect.width || from.height !== rect.height) {
      // Match the drop glide for a resize. Clip reflowing contents to the
      // moving frame while Grid already holds the final row measurements.
      const frame = resized ? { overflow: 'clip' } : {}
      const start = { ...frame, transform: translate, width: from.width * unit + 'px', height: from.height * unit + 'px' }
      const end = { ...frame, transform: 'none', width: rect.width * unit + 'px', height: rect.height * unit + 'px' }
      if (wraps && resized) {
        const growing = !wide.has(resized)
        const turn = growing
          ? { ...start, transform: `translateX(${dx}px)`, height: end.height }
          : { ...end, transform: `translateY(${dy}px)`, height: start.height }
        move(el, [{ ...start, easing: ease }, { ...turn, easing: ease, offset: growing ? .38 : .62 }, end], duration, 0, 'linear')
      } else move(el, [start, end], duration, delay)
    }
  }
}
