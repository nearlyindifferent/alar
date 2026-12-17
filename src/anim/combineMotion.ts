import type { DragEvent } from 'react'
import { flushSync } from 'react-dom'
import { getState } from '../lib/store'
import type { Source } from '../lib/types'
import { centre } from './motion'
import { move, still } from './startMotion'
import './combine.css'

const glide = 'cubic-bezier(.32,.08,.22,1)'

function clearDrag({ currentTarget: row }: DragEvent) {
  row.querySelectorAll('.lifting, .receiving').forEach(tab => tab.classList.remove('lifting', 'receiving'))
}

// Capture on the row so the tab's existing drag payload and stopPropagation still work.
export const tabDrag = {
  onDragStart(e: DragEvent) {
    if (e.dataTransfer.types.includes('text/alar-tab')) (e.target as Element).closest('.tab')?.classList.add('lifting')
  },
  onDragOverCapture(e: DragEvent) {
    if (!e.dataTransfer.types.includes('text/alar-tab')) return
    const next = (e.target as Element).closest('.tab:not(.lifting)')
    const prev = e.currentTarget.querySelector('.receiving')
    if (prev !== next) {
      prev?.classList.remove('receiving')
      next?.classList.add('receiving')
    }
  },
  onDragLeave(e: DragEvent) {
    const prev = e.currentTarget.querySelector('.receiving')
    if (!(e.relatedTarget instanceof Node && prev?.contains(e.relatedTarget))) prev?.classList.remove('receiving')
  },
  onDropCapture: clearDrag,
  onDragEnd: clearDrag,
}

export function menuOrigin({ x, y }: { x: number; y: number }) {
  const left = Math.min(x, innerWidth - 240)
  return { left, top: y + 12, transformOrigin: `${x - left}px -12px` }
}

// Only the visual remains after React releases the controls. Never delay the action.
function depart(el: HTMLElement, parent: Element, frames: Keyframe[], duration: number) {
  el.inert = true
  el.setAttribute('aria-hidden', 'true')
  el.style.pointerEvents = 'none'
  parent.append(el)
  const exit = move(el, frames, duration, 0, glide, 'forwards')
  exit.onfinish = exit.oncancel = () => el.remove()
}

export function dismissMenu(close: () => void) {
  const menu = document.querySelector<HTMLElement>('.combine-menu:not([inert])')
  if (!menu || still()) return close()
  const parent = menu.parentElement!
  const { transform, opacity } = getComputedStyle(menu)
  flushSync(close)
  menu.style.animation = 'none'
  depart(menu, parent, [{ transform, opacity }, { transform: 'scale(.86)', opacity: 0 }], 135)
}

export function changeSplit(change: () => void) {
  const main = document.querySelector('.ws-main')
  if (!main || still()) return change()
  const old = main.querySelector<HTMLElement>(':scope > :is(.note-split, .note-board, .note):not([inert])')
  const rightHead = old?.querySelector('.note-split-pane:last-child :is(.note-head, .note)')
  const position = rightHead && getComputedStyle(rightHead).translate
  flushSync(change)
  const split = main.querySelector(':scope > .note-split:not([inert])')
  const single = main.querySelector(':scope > :is(.note-board, .note):not([inert])')
  single?.classList.add('combine-single')
  if (!old || old.isConnected) return

  // Carry the last painted frame across the remount. Don't reload embedded PDF viewers.
  old.querySelectorAll('iframe').forEach(frame => frame.remove())
  if (split) {
    old.classList.add('combine-retiring')
    old.querySelectorAll('.excalidraw__canvas.static, .board-ask, .note-p').forEach(el =>
      move(el, [{ translate: '0' }, { translate: '-25cqw 0' }], 280, 0, glide))
    depart(old, main, [
      { opacity: 1, clipPath: 'inset(0)' },
      { opacity: .9, clipPath: 'inset(0 40% 0 0)', offset: .7 },
      { opacity: 0, clipPath: 'inset(0 50% 0 0)' },
    ], 285)
  } else {
    const right = old.lastElementChild!
    const ink = old.querySelector('.note-split-pane:first-child .excalidraw__canvas.static')
    if (ink) move(ink, [{ opacity: 1 }, { opacity: 0 }], 110, 0, glide, 'forwards')
    move(right, [{ translate: position || 'none' }, { translate: '88% 0' }], 240, 0, glide)
    depart(old, main, [{ opacity: 1 }, { opacity: 0 }], 240)
  }
}

function tabFlight(tab: HTMLElement, from: DOMRect, to: DOMRect, side: number) {
  const copy = tab.cloneNode(true) as HTMLElement
  copy.removeAttribute('data-board')
  copy.className = 'tab on combine-flight'
  Object.assign(copy.style, {
    left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px',
  })
  const dx = centre(to).x - centre(from).x
  const dy = centre(to).y - centre(from).y
  depart(copy, document.body, [
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * .55}px, ${dy * .55 + side * 15}px) scale(.9)`, opacity: 1, offset: .55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.64)`, opacity: 0 },
  ], 240)
  move(tab, [{ opacity: .16 }, { opacity: 1 }], 190, 90)
}

export function openMerged(a: Source, b: Source, id: string, open: (id: string) => void) {
  if (still()) return open(id)
  const tab = (key: string) => document.querySelector<HTMLElement>(`.tabs [data-board="${CSS.escape(key)}"]`)
  // Opening the result can scroll the row. Measure both starts first.
  const starts = [tab(a.id), tab(b.id)].map(el => el && { el, rect: el.getBoundingClientRect() })
  flushSync(() => open(id))
  const result = tab(id)
  if (!result) return
  const to = result.getBoundingClientRect()
  starts.forEach((start, i) => {
    if (start) tabFlight(start.el, start.rect, to, i ? 1 : -1)
  })
  move(result, [
    { opacity: 0, transform: 'scale(.8)' },
    { opacity: 1, transform: 'scale(1.025)', offset: .72 },
    { opacity: 1, transform: 'none' },
  ], 185, 125)
  const board = document.querySelector<HTMLElement>('.ws-main > .note-board:not([inert])')
  const scene = getState().sources.find(n => n.id === id)?.scene
  if (board && scene) stackSheets(board, a, scene)
}

type Box = { x: number; y: number; width: number; height: number; isDeleted?: boolean }

// The editor paints both sheets into one canvas. Cut in the gap above the
// inserted heading, using the width fit and top inset of Draw's initial view.
function sheetCut(canvas: HTMLCanvasElement, boxes: Box[], heading: Box, narrow: boolean) {
  const width = Math.max(...boxes.map(e => e.x + e.width)) - Math.min(...boxes.map(e => e.x))
  const y = Math.min(...boxes.map(e => e.y))
  const height = Math.max(...boxes.map(e => e.y + e.height)) - y
  // fitBoard centres the entire drawing on narrow screens.
  const zoom = narrow ? Math.min(1, canvas.clientWidth / width, canvas.clientHeight / height)
    : Math.max(.3, Math.min(1, (canvas.clientWidth - 80) / Math.max(1, width)))
  const inset = narrow ? (canvas.clientHeight - height * zoom) / 2 : 24
  return Math.max(0, inset + (heading.y - y - 60) * zoom)
}

function stackSheets(board: HTMLElement, first: Source, scene: string) {
  board.classList.add('combine-stack')
  const boxes: Box[] = JSON.parse(scene)
  const count = first.scene ? (JSON.parse(first.scene) as Box[]).filter(e => !e.isDeleted).length : 1
  const heading = boxes[count]
  if (!heading) return

  // A pointer or wheel gesture during either the mount or the landing ends the effect.
  const events = new AbortController()
  const reveal = () => {
    delete board.dataset.stacking
    events.abort()
  }
  for (const type of ['pointerdown', 'wheel', 'keydown']) {
    board.addEventListener(type, reveal, { capture: true, signal: events.signal })
  }
  board.dataset.stacking = ''
  const start = performance.now()
  let painted = false
  function ready() {
    if (events.signal.aborted || !board.isConnected || board.inert || still() || performance.now() - start > 600) return reveal()
    const canvas = board.querySelector<HTMLCanvasElement>('.excalidraw__canvas.static')
    // Allow one paint after the editor fits and unhides its canvas.
    if (!canvas?.clientWidth || canvas.hidden || !painted || performance.now() - start < 80) {
      painted = !!canvas?.clientWidth && !canvas.hidden
      requestAnimationFrame(ready)
      return
    }
    delete board.dataset.stacking
    const cut = sheetCut(canvas, boxes, heading, board.clientWidth <= 700)
    move(canvas, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0' }], 150)
    if (cut >= canvas.clientHeight) return reveal()

    const sheet = document.createElement('canvas')
    sheet.width = canvas.width
    sheet.height = canvas.height
    const ctx = sheet.getContext('2d')
    if (!ctx) return reveal()
    ctx.drawImage(canvas, 0, 0)
    sheet.className = 'combine-sheet'
    sheet.style.clipPath = `inset(${cut}px 0 0)`
    const crop = `inset(0 0 calc(100% - ${cut}px) 0)`
    const top = move(canvas, [{ clipPath: crop }, { clipPath: crop }], 230)
    depart(sheet, canvas.parentElement!, [
      { opacity: 0, transform: 'translateY(-32px)' },
      { opacity: 0, transform: 'translateY(-32px)', offset: .35 },
      { opacity: 1, transform: 'translateY(2px)', offset: .8 },
      { opacity: 1, transform: 'none' },
    ], 230)
    events.signal.onabort = () => { top.cancel(); sheet.remove() }
    top.onfinish = top.oncancel = reveal
  }
  requestAnimationFrame(ready)
}
