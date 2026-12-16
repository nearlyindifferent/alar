import { flushSync } from 'react-dom'
import { offset, panelDuration, play, reduced } from './motion'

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

