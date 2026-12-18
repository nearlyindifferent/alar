import { move, still } from './startMotion'
import { flushSync } from 'react-dom'
import { centre, ease, offset, reduced } from './motion'

export function sceneMove(el: Element, frames: Keyframe[], duration: number, delay = 0, fill: FillMode = 'backwards') {
  return move(el, frames, duration, delay, ease, fill)
}

function snapshot(element: HTMLElement) {
  const frame = element.cloneNode(true) as HTMLElement
  frame.inert = true
  frame.setAttribute('aria-hidden', 'true')
  frame.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
  return frame
}

function fadeOut(el: HTMLElement, direction: number) {
  return move(el, [
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: `translateY(${-14 * direction}px)` },
  ], 185, 0, 'ease-in', 'forwards')
}

// Change layout once and invert the measured displacement before the next paint.
// The outgoing copy has no focusable controls or running character.
export function changeScene(root: HTMLElement, change: () => void, direction = 1) {
  const calm = still()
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
  if (calm) return
  if (ghost) {
    Object.assign(ghost.style, { position: 'fixed', top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px` })
    root.append(ghost)
    fadeOut(ghost, direction).onfinish = () => ghost.remove()
  }
  const to = blob.getBoundingClientRect()
  sceneMove(blob, [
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
    sceneMove(target, [
      { transform: `${offset(rect, end)} scale(${rect.width / end.width})` },
      { transform: 'none' },
    ], 510)
  }
  Array.from(form.children).filter(el => !moving.has(el)).forEach((el, i) => {
    const delay = (el.matches('.onb-subject-name') ? 255 : 150) + i * 37
    const parts = el.matches('.onb-levels, .onb-links') ? Array.from(el.children) : [el]
    parts.forEach((part, j) => {
      sceneMove(part, [{ opacity: 0, transform: `translateY(${18 * direction}px)` }, { opacity: 1, transform: 'none' }],
        395, delay + j * 37)
    })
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
    return
  }
  for (const el of layer.querySelectorAll<HTMLElement>('.onb-form, .onb-dots, .onb-sound')) fadeOut(el, 1)
  sceneMove(home, [{ opacity: 0 }, { opacity: 1 }], 470, 315)
  const fly = (source: string, target: string, factor: number, bow: number) => {
    const el = layer.querySelector<HTMLElement>(source)!
    const dest = home.querySelector<HTMLElement>(target)!
    const start = el.getBoundingClientRect(), end = dest.getBoundingClientRect()
    const a = centre(start), b = centre(end)
    const scale = factor * end.width / start.width
    const position = (u: number, lift: number) =>
      `translate(${(b.x - a.x) * u}px,${(b.y - a.y) * u + lift}px) scale(${1 + (scale - 1) * u})`
    move(el, [
      { transform: 'none' },
      { transform: position(.51, bow), offset: .5 },
      { transform: position(1, 0) },
    ], 825, 0, 'cubic-bezier(.45,0,.19,1)', 'forwards')
    sceneMove(dest, [{ opacity: 0 }, { opacity: 1 }], 125, 845)
    sceneMove(el, [{ opacity: 1 }, { opacity: 0 }], 125, 845, 'forwards')
  }
  // Compact Blob has a narrower viewBox (138 instead of 160).
  fly('.onb-character', '.corner-blob-figure svg', 160 / 138, -55)
  fly('.onb-brand svg', '.topbar-brand svg', 1, -6)
  fly('.onb-brand span', '.topbar-brand span', 1, -6)
  sceneMove(layer, [{ opacity: 1 }, { opacity: 0 }], 100, 900, 'forwards').onfinish = () => layer.remove()
}
