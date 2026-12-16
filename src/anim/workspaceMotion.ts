import { flushSync } from 'react-dom'
import { centre, offset, panelDuration, play, reduced } from './motion'

const still = () => reduced() || !Element.prototype.animate
const fade = [{ opacity: 0 }, { opacity: 1 }]
const glide = 'cubic-bezier(.36,.08,.24,1)'
const bounds = (r: DOMRect) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })

// Wait for the lazy canvas, then use the editor's own Zoom to fit (Shift+1).
// Narrow displays can show the whole answer without rewrapping the saved text.
export function fitBoard(board: HTMLElement | null) {
  if (!board || board.clientWidth > 700) return
  let timer = 0
  function ready() {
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

// Clip the real workspace, keeping type and the drawing canvas at their native size.
export function changeSubject(card: HTMLElement | null, change: () => void, back = false) {
  if (!card || still()) return change()
  const box = card.getBoundingClientRect()
  const icon = card.querySelector<HTMLElement>('.subject-icon')!
  const origin = icon.getBoundingClientRect()
  if (!back) flushSync(change)
  const ws = document.querySelector<HTMLElement>('.ws')!
  const small = {
    clipPath: `inset(${box.top}px ${innerWidth - box.right}px ${innerHeight - box.bottom}px ${box.left}px round 26px)`,
    backgroundColor: '#f4f4f2',
  }
  const full = { clipPath: 'inset(0px 0px 0px 0px round 0px)', backgroundColor: getComputedStyle(ws).backgroundColor }
  const direction = back ? 'reverse' : 'normal'
  const expand = ws.animate([{ ...small, opacity: 0 }, { opacity: 1, offset: .23 }, full], {
    duration: 900, easing: glide, direction, fill: back ? 'forwards' : 'none',
  })
  ws.querySelectorAll(':scope > *').forEach(el => {
    el.animate(fade, { duration: 560, easing: glide, direction, delay: back ? 100 : 240, fill: back ? 'forwards' : 'backwards' })
  })
  // Carry the folder across the expanding surface. On phones the rail starts closed.
  const folder = icon.cloneNode(true) as HTMLElement
  Object.assign(folder.style, bounds(origin), { position: 'fixed', animation: 'none', pointerEvents: 'none' })
  ws.append(folder)
  const rail = ws.querySelector<HTMLElement>('.ws-side')
  const destination = rail?.querySelector('.ws-subj svg')?.getBoundingClientRect()
  if (destination && rail) destination.x += rail.offsetLeft - rail.getBoundingClientRect().left
  const travel = destination ? `${offset(destination, origin)} scale(${destination.width / origin.width})` : 'translateY(-26px) scale(.8)'
  const move = folder.animate([
    { transform: 'none', opacity: 1 }, { opacity: 1, offset: .32 }, { transform: travel, opacity: 0 },
  ], { duration: 680, easing: glide, direction, delay: back ? 220 : 0, fill: 'backwards' })
  move.onfinish = move.oncancel = () => folder.remove()
  if (back) {
    ws.inert = true
    expand.onfinish = expand.oncancel = () => {
      flushSync(change)
      card.focus({ preventScroll: true })
    }
  }
}

// As in blobMotion.dismiss, commit first and keep only the outgoing glass for the trip back.
export function toggleBlob(change: () => void, closing = false) {
  if (still()) return change()
  const ws = document.querySelector<HTMLElement>('.ws')!
  const old = ws.querySelector<HTMLElement>('.blob-panel')
  const orb = ws.querySelector('.blob-orb svg')?.getBoundingClientRect()
  const scroll = old?.querySelector('.bp-chat')?.scrollTop ?? 0
  flushSync(change)
  const panel = old ?? ws.querySelector<HTMLElement>('.blob-panel')!
  if (closing) {
    panel.inert = true
    ws.append(panel)
    panel.querySelector('.bp-chat')!.scrollTop = scroll
  }
  const home = ws.querySelector<HTMLElement>('.blob-orb')
  const small = orb ?? home!.querySelector('svg')!.getBoundingClientRect()
  const blob = panel.querySelector('.blob-btn svg')!
  const large = blob.getBoundingClientRect()
  const box = panel.getBoundingClientRect()
  const trip = (target: Element, frames: Keyframe[]) =>
    target.animate(closing ? frames.reverse() : frames, { duration: 860, easing: glide })
  // Both SVGs have different viewBoxes. Match the body, not the outer SVG width.
  trip(blob, [{ transform: `${offset(small, large)} scale(${small.width * 160 / (large.width * 138)})` }, { transform: 'none' }])
  panel.querySelectorAll('.bp-head > :not(.blob-btn), .bp-chat, .composer, .warn').forEach(el =>
    play(el, closing ? [...fade].reverse() : fade, 430, closing ? 0 : 230, closing ? 'forwards' : 'backwards'))
  const glass = trip(panel, [
    { width: '60px', height: '60px', borderRadius: '30px' },
    { width: `${box.width}px`, height: `${box.height}px`, borderRadius: '28px' },
  ])
  if (home) {
    home.hidden = true
    glass.onfinish = glass.oncancel = () => { panel.remove(); home.hidden = false }
  }
}

// A travelling surface can cross the sidebar and the board's overflow boundaries.
function unfold(sheet: HTMLElement, from: DOMRect, chat: boolean) {
  const board = document.querySelector<HTMLElement>('.ws-main > :is(.note-board, .note)')!
  const tab = document.querySelector<HTMLElement>('.ws-main .tab.on')!
  sheet.inert = true
  sheet.className = 'note-flight'
  board.closest('.ws')!.append(sheet)
  const duration = chat ? 980 : 820
  const flight = sheet.animate([
    { ...bounds(from), borderRadius: chat ? '28px' : '14px', backgroundColor: chat ? 'var(--accent)' : '#f4f4f2' },
    { ...bounds(board.getBoundingClientRect()), borderRadius: '0px', backgroundColor: '#fff' },
  ], { duration, easing: glide })
  play(sheet, [...fade].reverse(), duration * .45, duration * .55, 'forwards')
  play(board, fade, 550, duration * .52)
  play(tab, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], panelDuration, 270)
  flight.onfinish = flight.oncancel = () => sheet.remove()
}

export function openSource(row: HTMLElement, open: () => void) {
  if (still()) return open()
  const from = row.getBoundingClientRect()
  const sheet = document.createElement('div')
  const label = row.cloneNode(true) as HTMLElement
  label.style.width = `${from.width}px`
  sheet.append(label)
  flushSync(open)
  unfold(sheet, from, false)
  play(label, [...fade].reverse(), 400, 140, 'forwards')
}

export function convertChat(open: () => void) {
  if (still()) return open()
  const panel = document.querySelector<HTMLElement>('.blob-panel')!
  const ws = panel.closest<HTMLElement>('.ws')!
  const box = panel.getBoundingClientRect()
  const chat = panel.querySelector('.bp-chat')!.getBoundingClientRect()
  const plus = centre(panel.querySelector('.bp-plus')!.getBoundingClientRect())
  const hub = centre(chat)
  const drop = document.createElement('div')
  drop.className = 'chat-fill'
  panel.append(drop)
  ws.inert = true

  // Fold only visible messages into the same small disc, even in a scrolled conversation.
  panel.querySelectorAll('.msg-ai, .msg-user').forEach(message => {
    const rect = message.getBoundingClientRect()
    if (rect.bottom < chat.top || rect.top > chat.bottom) return
    const scale = 52 / Math.max(rect.width, rect.height)
    message.animate([
      { transform: 'none', opacity: 1, clipPath: 'circle(75%)' },
      { transform: `${offset(chat, rect)} scale(${scale})`, opacity: 0, clipPath: 'circle(28%)' },
    ], { duration: 780, easing: glide, fill: 'forwards' })
  })
  const circle = (radius: number, point: typeof hub) => ({
    clipPath: `circle(${radius}px at ${point.x - box.left}px ${point.y - box.top}px)`,
  })
  const radius = Math.hypot(Math.max(plus.x - box.left, box.right - plus.x), Math.max(plus.y - box.top, box.bottom - plus.y))
  const wave = drop.animate([
    { ...circle(0, hub), easing: 'ease-out' },
    { ...circle(29, hub), offset: .22, easing: 'ease-in-out' },
    { ...circle(19, plus), offset: .56, easing: 'cubic-bezier(.25,.45,.45,1)' },
    circle(radius, plus),
  ], { duration: 1600, delay: 320, fill: 'both' })
  wave.onfinish = wave.oncancel = () => {
    wave.onfinish = wave.oncancel = null
    ws.inert = false
    flushSync(open)
    if (wave.playState === 'idle' || still()) return
    wave.cancel()
    unfold(drop, box, true)
    play(ws.querySelector('.blob-orb')!, fade, panelDuration, 460)
  }
}
