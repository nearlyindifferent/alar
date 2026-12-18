import { flushSync } from 'react-dom'
import { offset } from './motion'
import { move, still } from './startMotion'
import { enterBoard } from './askMotion'

const glide = 'cubic-bezier(.36,.08,.24,1)'

// Wait for the lazy canvas, then use the editor's own Zoom to fit (Shift+1).
// Narrow displays can show the whole answer without rewrapping the saved text.
export function fitBoard(board: HTMLElement | null) {
  if (!board || board.clientWidth > 700) return
  let timer = 0
  function ready() {
    if (board?.querySelector('.draw.notes')) return
    const canvas = board?.querySelector('.excalidraw__canvas.static')
    if (!canvas) return
    observer.disconnect()
    // Let the editor commit its initial scrollToContent before changing the viewport.
    timer = window.setTimeout(() => {
      canvas.dispatchEvent(new KeyboardEvent('keydown', {
        key: '!', code: 'Digit1', shiftKey: true, bubbles: true, cancelable: true,
      }))
      canvas.removeAttribute('hidden')
    }, 180)
    canvas.setAttribute('hidden', '')
  }
  const observer = new MutationObserver(ready)
  observer.observe(board, { childList: true, subtree: true })
  ready()
  return () => { observer.disconnect(); clearTimeout(timer) }
}

// A short-lived visual copy can cross the drawer, canvas and clipping edges.
// Keep the live controls in their final layout and out of the copy's hit test.
function carry(el: Element, from: DOMRect, to: DOMRect, duration: number, back = false, arc = false) {
  const copy = el.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.removeAttribute('id')
  copy.querySelectorAll('[id]').forEach(part => part.removeAttribute('id'))
  Object.assign(copy.style, {
    position: 'fixed', zIndex: 9, pointerEvents: 'none', margin: 0, animation: 'none',
    left: from.left + 'px', top: from.top + 'px', width: from.width + 'px',
    height: from.height + 'px', transform: 'none', transformOrigin: 'center',
  })
  document.body.append(copy)
  const frames = [{ transform: 'none' }, { transform: `${offset(to, from)} scale(${to.width / from.width})` }]
  if (arc) {
    const x = to.x - from.x + (to.width - from.width) / 2
    const y = to.y - from.y + (to.height - from.height) / 2
    frames.splice(1, 0, ...[.2, .4, .6, .8].map(t => ({
      transform: `translate(${x * t ** 2}px,${y * (1 - (1 - t) ** 3)}px) scale(${1 + t * (to.width / from.width - 1)})`,
    })))
  }
  const flight = move(copy, back ? frames.reverse() : frames, duration, 0, glide)
  flight.onfinish = flight.oncancel = () => copy.remove()
  return flight
}

const rise = [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }]

export function changeSubject(card: HTMLElement | null, change: () => void, back = false) {
  if (still()) return change()
  const grid = document.querySelector<HTMLElement>('.home-shell')!
  const icon = card?.querySelector<HTMLElement>('.subject-icon')
  const origin = icon?.getBoundingClientRect()
  const corner = grid.querySelector('.corner-blob-figure svg')!
  const brand = grid.querySelector('.topbar-brand')!
  const duration = 620
  if (!back) flushSync(change)
  const ws = document.querySelector<HTMLElement>('.ws')!
  const hero = ws.querySelector('.subject-home .blob-btn svg')
  const wordmark = ws.querySelector('.subject-brand')
  const folder = ws.querySelector('.ws-side:not(.is-closed) .ws-subj svg')
  function across(a: Element, b: Element, from = a.getBoundingClientRect(), ratio = 1) {
    const to = b.getBoundingClientRect()
    if (!from.width || !to.width) return
    const dest = new DOMRect(to.x + to.width * (1 - ratio) / 2, to.y + to.height * (1 - ratio) / 2,
      to.width * ratio, to.height * ratio)
    carry(a, from, dest, duration, back, b === hero)
    for (const el of [a, b]) move(el, [{ opacity: 0 }, { opacity: 0 }], duration)
  }
  if (hero) across(corner, hero, undefined, 138 / 160)
  if (wordmark) across(brand, wordmark)
  if (icon && folder && origin) across(icon, folder, origin)
  grid.classList.add('crossing')
  grid.querySelectorAll('.home-stage, .topbar').forEach(el => {
    const away = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }]
    move(el, back ? away.reverse() : [...away, away[1]], back ? 370 : duration, back ? 190 : 0, glide)
  })
  const surface = [{ opacity: 0 }, { opacity: 1 }]
  if (back) ws.inert = true
  const expand = move(ws, back ? surface.reverse() : surface, duration, 0, glide, 'both')
  ws.querySelectorAll('.ws-side, .ws-scrim, .subject-home > :is(h1,form,.warn), .tabs, .note-board, .note, .side-show-btn:not(.is-hidden)').forEach(el => {
    move(el, back ? [...rise].reverse() : rise, 420, back ? 0 : 115, glide, back ? 'forwards' : 'backwards')
  })
  expand.onfinish = expand.oncancel = () => {
    expand.oncancel = null
    expand.cancel()
    grid.classList.remove('crossing')
    if (back) {
      flushSync(change)
      card?.focus({ preventScroll: true })
    }
  }
}

// React has already released this subtree. Keep its last painted pose briefly
// underneath the incoming content, without mounting a second editor or Blob.
function swap(change: () => void) {
  const main = document.querySelector<HTMLElement>('.ws-main')!
  const old = main.querySelector<HTMLElement>(':scope > :is(.subject-home, .learn, .note, .note-board):not([inert])')
  const top = old?.scrollTop
  flushSync(change)
  if (old && !old.isConnected) {
    old.inert = true
    main.prepend(old)
    old.scrollTop = top ?? 0
    const fade = move(old, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], 290, 0, glide, 'forwards')
    fade.onfinish = fade.oncancel = () => old.remove()
  }
  return main
}

export function openSource(row: HTMLElement, open: () => void, text: boolean) {
  if (still() || row.classList.contains('on')) return open()
  const from = (row.querySelector('.file-glyph') ?? row).getBoundingClientRect()
  if (text && document.querySelector('.ws-main > .subject-home:not([inert])')) {
    return enterBoard(open, false, main => carryFile(main, from))
  }
  const main = swap(open)
  const board = main.querySelector(':scope > :is(.note-board, .note):not([inert])')
  carryFile(main, from)
  if (board) move(board, rise, 430, 85)
}

function carryFile(main: Element, from: DOMRect) {
  const tab = main.querySelector('.tab.on')
  const file = tab?.querySelector('.file-glyph')
  if (file && from.width) {
    const to = file.getBoundingClientRect()
    const start = from.width > 32 ? new DOMRect(from.x + 10, from.y + 8, to.width, to.height) : from
    carry(file, start, to, 490)
    move(file, [{ opacity: 0 }, { opacity: 0 }], 490)
  }
  if (tab) move(tab, rise, 340, 150)
}

// Learn occupies the first slot. Slide existing tabs from their painted
// positions and use the same entrance as a newly opened source.
export function openLearn(change: () => void, closing = false) {
  const tabs = document.querySelector<HTMLElement>('.ws-main > .tabs')
  if (!tabs || still()) return change()
  tabs.querySelector('.tab-learn[inert]')?.remove()
  const old = tabs.querySelector<HTMLElement>('.tab-learn')
  const from = new Map(Array.from(tabs.querySelectorAll<HTMLElement>('[data-board]'), el => [el, el.getBoundingClientRect().left]))
  const main = swap(change)
  const unit = tabs.offsetWidth / (tabs.getBoundingClientRect().width || 1)
  for (const [el, left] of from) {
    el.getAnimations().filter(a => a.id === 'learn-shift').forEach(a => a.cancel())
    const dx = (left - el.getBoundingClientRect().left) * unit
    if (dx) move(el, [{ translate: dx + 'px' }, { translate: 'none' }], 310, closing ? 100 : 0).id = 'learn-shift'
  }
  const tab = tabs.querySelector('.tab-learn')
  if (tab && !old) move(tab, rise, 340, 150)
  const intro = main.querySelector('.learn-start:not([inert])')
  if (intro) move(intro, rise, 430, 85)
  if (closing && old) {
    old.inert = true
    if (from.size) old.style.position = 'absolute'
    tabs.prepend(old)
    const exit = move(old, [{}, rise[0]], 185, 0, 'ease-in', 'forwards')
    exit.oncancel = exit.onfinish = () => old.remove()
    const home = main.querySelector('.subject-home:not([inert])')
    if (home) move(home, rise, 430, 85)
  }
}
