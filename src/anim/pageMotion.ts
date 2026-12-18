import { flushSync } from 'react-dom'
import { centre } from './motion'
import { cue } from './onboardingSound'
import { move, still } from './startMotion'

export const spring = 'cubic-bezier(0.2, 1.15, 0.3, 1)'
const rise = [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]

// Scope the one-shot entrance to this mount, even when the editor is still
// loading. Reopening the same document later never passes through here.
export function openWrittenPage(id: string) {
  flushSync(() => window.dispatchEvent(new CustomEvent('alar:open', { detail: id })))
  if (still()) return
  const tab = document.querySelector(`.tab[data-board="${CSS.escape(id)}"]`)
  const page = tab?.closest('.ws-main')?.querySelector('.note-page:not([inert])')
  if (!page || !tab) return
  move(tab, [{ opacity: 0, transform: 'translateY(14px)' }, rise[1]], 340)
  const start = performance.now()
  let first: Element | null = null
  const ready = () => {
    const scroll = page.querySelector<HTMLElement>('.page-scroll')
    const line = scroll?.querySelector('.bn-editor .bn-block-content')
    if (!scroll || !line || line === first) return
    first = line
    // BlockNote can remount its node views during the initial React commit.
    // Watch through that first paint only, never through a student's edit.
    requestAnimationFrame(() => requestAnimationFrame(() => observer.disconnect()))
    revealBlocks(scroll, undefined, Math.max(0, 220 - (performance.now() - start)))
  }
  const observer = new MutationObserver(ready)
  observer.observe(page, { childList: true, subtree: true })
  ready()
}

// Animate the individual lines, never the editor or a parent containing
// nested lists. Hand the final layout back immediately on any edit.
export function revealBlocks(scroll: HTMLElement, ids?: Set<string>, delay = 0) {
  const blocks = Array.from(scroll.querySelectorAll<HTMLElement>('.bn-editor .bn-block-outer')).filter(el => {
    if (!ids) return true
    // BlockNote returns only the inserted roots, including for nested lists.
    for (let block: HTMLElement | null = el; block; block = block.parentElement?.closest('.bn-block-outer') ?? null) {
      if (block.dataset.id && ids.has(block.dataset.id)) return true
    }
    return false
  })
  const first = blocks[0]
  if (!first || scroll.querySelector('.bn-editor:focus-within, .bn-editor:active')) return
  let scrolling = false
  if (ids) {
    const box = scroll.getBoundingClientRect()
    const top = first.getBoundingClientRect().top - box.top
    const unit = scroll.offsetHeight / box.height
    if (top * unit > scroll.clientHeight - 180 || top < 0) {
      scroll.scrollBy({ top: top * unit - 30, behavior: still() ? 'instant' : 'smooth' })
      scrolling = true
      delay = 140
    }
  }
  if (still()) return
  const step = Math.min(135, 880 / Math.max(1, blocks.length - 1))
  const animations = blocks.map((el, i) => {
    const line = el.querySelector('.bn-block-content') ?? el
    const at = delay + step * i
    if (line.matches('[data-content-type="image"]')) {
      return move(line, [{ clipPath: 'inset(0 0 100% 0 round 14px)' }, { clipPath: 'inset(0 0 0% 0 round 14px)' }], 390, at)
    }
    return move(line, rise, 315, at, spring)
  })
  const events = new AbortController()
  const finish = () => {
    if (scrolling) scroll.scrollTo({ top: scroll.scrollTop, behavior: 'instant' })
    animations.forEach(a => a.cancel())
  }
  for (const type of ['pointerdown', 'focusin', 'keydown']) {
    scroll.addEventListener(type, finish, { signal: events.signal, capture: true })
  }
  void Promise.allSettled(animations.map(a => a.finished)).then(() => events.abort())
}

export function startChoices(row: HTMLDivElement | null) {
  if (!row || still()) return
  const moves = Array.from(row.children, (el, i) => move(el, rise, 280, i * 48, spring))
  return () => moves.forEach(a => a.cancel())
}

export function pickChoice(button: HTMLButtonElement) {
  cue('pick')
  if (still()) return
  const row = button.parentElement!
  const copy = row.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, { position: 'absolute', top: row.offsetTop + 'px', left: row.offsetLeft + 'px', width: row.offsetWidth + 'px', pointerEvents: 'none' })
  row.after(copy)
  Array.from(row.children).forEach((el, i) => {
    const picked = el === button
    if (picked) copy.children[i].classList.add('is-picked')
    const { opacity, transform } = getComputedStyle(el)
    const exit = move(copy.children[i], [
      { opacity, transform },
      ...(picked ? [{ transform: 'scale(.95)' }, { transform: 'scale(1.04)', opacity: 1 }] : []),
      { opacity: 0, transform: picked ? 'translateY(-6px)' : 'scale(.96)' },
    ], picked ? 265 : 125, 0, 'ease-in', 'forwards')
    if (picked) exit.onfinish = exit.oncancel = () => copy.remove()
  })
}

export function fileSelection(id: string, from: { x: number; y: number }, png: string | undefined, text: string) {
  if (still()) return
  // A first send creates the row. Wait for the store's React commit.
  requestAnimationFrame(() => {
    if (still()) return
    const row = document.querySelector(`.ws-side:not(.is-closed) .sb-row[data-source="${CSS.escape(id)}"]`)
    const visible = row && !row.closest('[inert]') && row.getBoundingClientRect().width
    const target = visible ? row : document.querySelector('.side-show-btn:not(.is-hidden), .ws-side:not(.is-closed) .side-hide-btn')
    if (!target) return
    const to = centre(target.getBoundingClientRect())
    const card = document.createElement('div')
    card.inert = true
    card.setAttribute('aria-hidden', 'true')
    card.className = 'page-flight'
    if (png) {
      const img = new Image()
      img.src = png
      card.append(img)
    } else card.textContent = text
    Object.assign(card.style, { left: from.x + 'px', top: from.y + 'px' })
    document.body.append(card)
    const arc = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16
      const x = (to.x - from.x) * t
      const y = (to.y - from.y) * t - Math.sin(Math.PI * t) * Math.min(108, from.y / 2)
      return { transform: `translate(${x}px,${y}px) rotate(${-6 * Math.sin(Math.PI * t)}deg) scale(${1 - .9 * t ** 2})`, opacity: Math.min(1, 8 * (1 - t)) }
    })
    const flight = move(card, [{ transform: 'scale(.55)', opacity: 0 }, ...arc], 660, 0, 'cubic-bezier(.36,.08,.24,1)', 'both')
    flight.oncancel = () => card.remove()
    flight.onfinish = () => {
      card.remove()
      if (!still() && target.isConnected && !target.matches(':active')) {
        move(target, [{ scale: '1' }, { scale: '1.045' }, { scale: '1' }], 285)
        cue('done')
      }
    }
  })
}
