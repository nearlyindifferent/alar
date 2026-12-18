import { flushSync } from 'react-dom'
import { reduced } from './motion'
import { nod } from './blobGestures'

export const still = () => document.hidden || reduced() || !Element.prototype.animate
export const ease = 'cubic-bezier(.22,.68,.28,1)'
const active = new Set<Animation>()
let unwatch: () => void

function watchMotion() {
  const finish = () => {
    if (still()) for (const a of active) if (a.playState !== 'idle') a.finish()
  }
  document.addEventListener('visibilitychange', finish)
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', finish)
  const observer = new MutationObserver(finish)
  observer.observe(document.documentElement, { attributeFilter: ['data-calm'] })
  return () => {
    document.removeEventListener('visibilitychange', finish)
    media.removeEventListener('change', finish)
    observer.disconnect()
  }
}

export function move(el: Element, frames: Keyframe[], duration = 270, delay = 0, easing = ease, fill: FillMode = 'backwards') {
  const a = el.animate(frames, { duration, easing, delay, fill })
  if (!active.size) unwatch = watchMotion()
  active.add(a)
  const remove = () => {
    if (active.delete(a) && !active.size) unwatch()
  }
  a.addEventListener('finish', remove)
  a.addEventListener('cancel', remove)
  return a
}

// Keep a moving target under a held pointer. Don't capture it or defer the
// action. A drag or a second fold may cancel these animations before release.
export function holdPosition({ currentTarget, pointerId }: React.PointerEvent<HTMLElement>) {
  if (still()) return
  const running = currentTarget.getAnimations({ subtree: true }).filter(a =>
    a.playState === 'running' && (!(a instanceof CSSTransition) || /^(grid-template-rows|margin|width|padding|visibility|opacity)/.test(a.transitionProperty)))
  if (!running.length) return
  running.forEach(a => a.pause())
  const events = new AbortController()
  const resume = (e: Event) => {
    if (e instanceof PointerEvent && e.pointerId !== pointerId) return
    events.abort()
    for (const a of running) if (a.playState === 'paused') a.play()
  }
  window.addEventListener('pointerup', resume, { signal: events.signal, capture: true })
  window.addEventListener('pointercancel', resume, { signal: events.signal, capture: true })
  window.addEventListener('blur', resume, { signal: events.signal })
}

export function slidePage(shell: HTMLElement, direction: number, change: () => void) {
  const indicator = shell.querySelector('.on .tab-fill')
  if (!indicator || still()) return change()
  const from = indicator.getBoundingClientRect()
  flushSync(change)
  const fill = shell.querySelector<HTMLElement>('.on .tab-fill')!
  const to = fill.getBoundingClientRect()
  const dx = (from.left - to.left) * fill.offsetWidth / to.width
  move(fill, [{ transform: `translateX(${dx}px) scaleX(${from.width / to.width})` }, { transform: 'none' }], 310)
  move(shell.querySelector('.home-stage-base')!, [
    { transform: `translateX(${direction * 26}px)`, opacity: 0 },
    { transform: 'none', opacity: 1 },
  ], 260)
}

// Commit the board's new dimensions once. Animate from its old screen bounds
// so the editor never has to resize its canvas at every step of the slide.
export function slidePanel(change: () => void) {
  const main = document.querySelector<HTMLElement>('.ws-main')
  if (!main || still()) return change()
  const before = main.getBoundingClientRect()
  main.getAnimations().filter(a => a.id === 'board-size').forEach(a => a.cancel())
  flushSync(change)
  const after = main.getBoundingClientRect()
  if (before.width !== after.width) {
    const dx = (before.left - after.left) * main.offsetWidth / after.width
    const dy = (before.top - after.top) * main.offsetHeight / after.height
    const transform = `translate(${dx}px,${dy}px) scale(${before.width / after.width},${before.height / after.height})`
    move(main, [{ transform }, { transform: 'none' }], 310).id = 'board-size'
  }
}

// The planner can replace the completed task immediately, even for deadlines
// on a future day. Only the departing image of the row survives the update.
export function completeRow(button: HTMLButtonElement, change: () => void) {
  const row = button.closest<HTMLElement>('.work-plan-row')
  const today = row?.closest<HTMLElement>('.work-today')
  if (!row || !today || button.ariaPressed === 'true' || still()) return change()
  nod()
  const selector = '.work-plan-list > li, .work-more-btn, .work-done-tray, .work-today-empty'
  const before = new Map(Array.from(today.querySelectorAll<HTMLElement>(selector), el => [el, el.offsetTop]))
  const copy = row.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.classList.add('checking', 'is-done')
  copy.querySelector('.done-ring')!.classList.add('on')
  Object.assign(copy.style, { top: row.offsetTop + 'px', left: row.offsetLeft + 'px', width: row.offsetWidth + 'px' })
  flushSync(change)
  const after = Array.from(today.querySelectorAll<HTMLElement>(selector), el => ({ el, top: el.offsetTop }))
  today.append(copy)
  const exit = move(copy, [
    { opacity: 1, clipPath: 'inset(0 0 0 0 round 16px)' },
    { opacity: 0, clipPath: 'inset(0 0 100% 0 round 16px)' },
  ], 280, 300)
  exit.onfinish = exit.oncancel = () => copy.remove()
  for (const { el, top } of after) {
    if (el === row) {
      move(el, [{ opacity: 0 }, { opacity: .54 }], 200, 370)
      continue
    }
    const prev = before.get(el)
    if (prev === top) continue
    const from = prev === undefined ? { opacity: 0, transform: 'translateY(12px)' } : { transform: `translateY(${prev - top}px)` }
    move(el, [from, { transform: 'none', opacity: 1 }], 280, prev === undefined ? 400 : 300)
  }
}

// Keep the full contents in flow while clipping the bottom edge. The items
// below travel the same distance as the clip, then return to normal flow.
const folds = new WeakMap<HTMLElement, Animation[]>()
export function fold(box: HTMLElement, open: boolean, change: () => void, onFolded?: () => void) {
  const previous = folds.get(box)
  const progress = previous?.[0].effect?.getComputedTiming().progress
  previous?.forEach(a => a.cancel())
  delete box.dataset.folding
  folds.delete(box)
  if (still()) {
    change()
    if (!open) onFolded?.()
    return
  }
  if (!open) box.dataset.folding = ''
  flushSync(change)
  const body = box.lastElementChild as HTMLElement
  const distance = body.offsetHeight + parseFloat(getComputedStyle(body).marginTop)
  const following: Element[] = []
  for (let el = box.nextElementSibling; el; el = el.nextElementSibling) following.push(el)
  const radius = 20
  const duration = 350
  const start = distance * (open ? progress ?? 1 : 1 - (progress ?? 1))
  const end = open ? 0 : distance
  const clip = (v: number) => ({ clipPath: `inset(0 0 ${v}px round ${radius}px)` })
  const shift = (v: number) => ({ transform: `translateY(${-v}px)` })
  const animations = [
    move(box, [clip(start), clip(end)], duration),
    move(body, [{ opacity: distance > 0 ? 1 - start / distance : open ? 0 : 1 } /* an empty chapter has 0 height */, { opacity: open ? 1 : 0 }], duration),
    ...following.map(el => move(el, [shift(start), shift(end)], duration)),
  ]
  folds.set(box, animations)
  animations[0].onfinish = animations[0].oncancel = () => {
    if (folds.get(box) !== animations) return
    delete box.dataset.folding
    folds.delete(box)
    if (!open && onFolded && box.isConnected) flushSync(onFolded)
  }
}
