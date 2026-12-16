import { flushSync } from 'react-dom'
import { centre, offset, play, reduced } from './motion'

function snapshot(element: HTMLElement) {
  const frame = element.cloneNode(true) as HTMLElement
  frame.inert = true
  frame.setAttribute('aria-hidden', 'true')
  frame.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
  return frame
}

function fadeOut(el: HTMLElement, direction: number) {
  return el.animate([
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: `translateY(${-14 * direction}px)` },
  ], { duration: 185, easing: 'ease-in', fill: 'forwards' })
}

// Change layout once and invert the measured displacement before the next paint.
// The outgoing copy has no focusable controls or running character.
export function changeScene(root: HTMLElement, change: () => void, direction = 1) {
  const calm = reduced()
  const old = root.querySelector<HTMLElement>('.onb-form')!
  const blob = root.querySelector<HTMLElement>('.onb-character')!
  const from = blob.getBoundingClientRect()
  const shared = ['.onb-go', '.bs-palette'].map(selector => ({
    selector, rect: old.querySelector(selector)?.getBoundingClientRect(),
  }))
  const box = old.getBoundingClientRect()
  const ghost = !calm && !old.inert ? snapshot(old) : null
  blob.getAnimations().forEach(a => a.cancel())
  flushSync(change)
  const form = root.querySelector<HTMLElement>('.onb-form')!
  const focus = form.querySelector<HTMLElement>('.onb-name, .onb-paste') ?? form.querySelector('h1')!
  focus.focus({ preventScroll: true })
  if (focus instanceof HTMLInputElement) focus.select()
  if (calm) {
    play(form, [{ opacity: 0 }, { opacity: 1 }], 135)
    return
  }
  if (ghost) {
    Object.assign(ghost.style, { position: 'fixed', top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px` })
    root.append(ghost)
    fadeOut(ghost, direction).onfinish = () => ghost.remove()
  }
  const to = blob.getBoundingClientRect()
  play(blob, [
    { transform: `${offset(from, to)} scale(${from.width / to.width})` },
    { transform: 'none' },
  ], 590)
  const moving = new Set<Element>()
  for (const { selector, rect } of shared) {
    const target = form.querySelector(selector)
    if (!rect || !target) continue
    if (ghost) ghost.querySelector<HTMLElement>(selector)!.style.visibility = 'hidden'
    const end = target.getBoundingClientRect()
    moving.add(target)
    play(target, [
      { transform: `${offset(rect, end)} scale(${rect.width / end.width})` },
      { transform: 'none' },
    ], 510)
  }
  Array.from(form.children).filter(el => !moving.has(el)).forEach((el, i) => {
    play(el, [{ opacity: 0, transform: `translateY(${18 * direction}px)` }, { opacity: 1, transform: 'none' }],
      395, (el.matches('.onb-subject-name') ? 255 : 150) + i * 37)
  })
}

// Home's mark has its own startup animation. Keep the finished artwork above
// it until it has opened, using the actual responsive targets for both flights.
export function handOver(root: HTMLElement, finish: () => void) {
  const layer = snapshot(root)
  layer.classList.add('onb-flight')
  document.body.append(layer)
  layer.scrollTop = root.scrollTop
  flushSync(finish)
  const home = document.querySelector<HTMLElement>('.home-shell')
  if (!home) { layer.remove(); return }
  if (reduced()) {
    layer.remove()
    play(home, [{ opacity: 0 }, { opacity: 1 }], 165)
    return
  }
  for (const el of layer.querySelectorAll<HTMLElement>('.onb-form, .onb-dots, .onb-sound')) fadeOut(el, 1)
  play(home, [{ opacity: 0 }, { opacity: 1 }], 470, 315)
  const fly = (source: string, target: string, factor: number, bow: number) => {
    const el = layer.querySelector<HTMLElement>(source)!
    const dest = home.querySelector<HTMLElement>(target)!
    const start = el.getBoundingClientRect(), end = dest.getBoundingClientRect()
    const a = centre(start), b = centre(end)
    const scale = factor * end.width / start.width
    const position = (u: number, lift: number) =>
      `translate(${(b.x - a.x) * u}px,${(b.y - a.y) * u + lift}px) scale(${1 + (scale - 1) * u})`
    el.animate([
      { transform: 'none' },
      { transform: position(.51, bow), offset: .5 },
      { transform: position(1, 0) },
    ], { duration: 825, easing: 'cubic-bezier(.45,0,.19,1)', fill: 'forwards' })
    play(dest, [{ opacity: 0 }, { opacity: 1 }], 125, 845)
    play(el, [{ opacity: 1 }, { opacity: 0 }], 125, 845, 'forwards')
  }
  // Compact Blob has a narrower viewBox (138 instead of 160).
  fly('.onb-character', '.corner-blob-figure svg', 160 / 138, -55)
  fly('.onb-brand svg', '.topbar-brand svg', 1, -6)
  fly('.onb-brand span', '.topbar-brand span', 1, -6)
  play(layer, [{ opacity: 1 }, { opacity: 0 }], 100, 900, 'forwards').onfinish = () => layer.remove()
}
