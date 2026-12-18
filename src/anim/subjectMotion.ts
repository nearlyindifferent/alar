import { flushSync } from 'react-dom'
import { move, still } from './startMotion'

// Commit once, then move the real controls from their last painted positions.
// Only the departing tile is a copy, and it can't receive clicks or focus.
export function shiftSubjects(page: HTMLElement, change: () => void) {
  if (still()) return flushSync(change)
  const items = () => Array.from(page.querySelectorAll<HTMLElement>('h1, .subjects-grid > *, .widgets'))
  const before = new Map(items().map(el => [el, el.getBoundingClientRect()]))
  page.getAnimations({ subtree: true }).filter(a => a.id === 'subject-shift').forEach(a => a.cancel())
  flushSync(change)
  const bounds = page.getBoundingClientRect()
  const unit = page.offsetWidth / bounds.width
  const animations: Animation[] = []
  let delay = 0
  for (const [el, rect] of before) {
    if (el.isConnected) continue
    const copy = el.cloneNode(true) as HTMLElement
    copy.inert = true
    copy.setAttribute('aria-hidden', 'true')
    copy.querySelector('[data-subject]')?.removeAttribute('data-subject')
    Object.assign(copy.style, {
      position: 'absolute', pointerEvents: 'none', left: (rect.x - bounds.x) * unit + 'px',
      top: (rect.y - bounds.y) * unit + page.scrollTop + 'px',
      width: rect.width * unit + 'px', height: rect.height * unit + 'px',
    })
    page.append(copy)
    const exit = move(copy, [{ scale: 1, opacity: 1 }, { scale: .78, opacity: 0 }], 185)
    exit.onfinish = exit.oncancel = () => copy.remove()
    animations.push(exit)
    delay = 120
  }
  for (const el of items()) {
    const old = before.get(el)
    const rect = el.getBoundingClientRect()
    const dx = old ? (old.x - rect.x) * unit : 0
    const dy = old ? (old.y - rect.y) * unit : 0
    if (!old) {
      animations.push(move(el, [{ opacity: 0, scale: .91 }, { opacity: 1, scale: 1 }], 240, delay + 95))
    } else if (dx && Math.abs(dy) > el.offsetHeight / 2) {
      // Change rows while invisible, even in a two-column grid where a
      // diagonal slide would cross both neighbours.
      const from = `${dx}px ${dy}px`
      animations.push(move(el, [
        { translate: from, opacity: 1 },
        { translate: from, opacity: 0, scale: .94, offset: .44 },
        { translate: 'none', opacity: 0, scale: .94, offset: .45 },
        { translate: 'none', opacity: 1, scale: 1 },
      ], 310, delay, 'linear'))
    } else if (dx || dy) {
      animations.push(move(el, [{ translate: `${dx}px ${dy}px` }, { translate: 'none' }], 310, delay))
    }
  }
  page.dataset.shifting = 'true'
  for (const a of animations) a.id = 'subject-shift'
  // An interrupted shift hands cleanup to the next one.
  void Promise.all(animations.map(a => a.finished)).then(() => { delete page.dataset.shifting }, () => {})
}
