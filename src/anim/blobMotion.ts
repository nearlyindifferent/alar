import { useLayoutEffect, useRef, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { centre, offset } from './motion'
import { move, still } from './startMotion'

function travel(blob: Element, home: Element, returningFrom?: DOMRect) {
  const small = home.getBoundingClientRect()
  const large = blob.getBoundingClientRect()
  const at = (rect: DOMRect) => ({ transform: `${offset(rect, large)} scale(${rect.width / large.width})` })
  return move(blob, returningFrom ? [at(returningFrom), at(small)] : [at(small), at(large)], 600,
    0, 'cubic-bezier(.33,.05,.23,1)', returningFrom ? 'both' : 'backwards')
}

// The Blob that was tapped to open Customise (the start page one, or the one in a board's title strip).
let origin: Element | null = null
export const openedFrom = (el: Element | null) => { origin = el }
const homeBlob = () => (origin?.isConnected ? origin : null) ?? document.querySelector('.blob-btn svg')

export function useBlobMotion() {
  const ref = useRef<HTMLDivElement>(null)
  const finishWave = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const home = homeBlob()
    if (still() || !home) return () => finishWave.current?.()
    const blob = dialog.querySelector('.bs-hero svg')!
    const zoom = travel(blob, home)
    const controls = Array.from(dialog.querySelectorAll('.bs-opts > *, .bs-caption'), (el, i) =>
      move(el, [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 330, 135 + i * 40))
    return () => {
      zoom.cancel()
      controls.forEach(a => a.cancel())
      finishWave.current?.()
    }
  }, [])

  function dismiss(action: () => void) {
    const dialog = ref.current!
    const home = homeBlob()
    if (still() || !home) return action()
    const blob = dialog.querySelector('.bs-hero svg')!
    const current = blob.getBoundingClientRect()
    const scroll = dialog.scrollTop
    const opts = dialog.querySelector('.bs-opts')!
    const optsScroll = opts.scrollTop
    // Commit immediately. Only the outgoing visual remains above the home.
    flushSync(action)
    dialog.inert = true
    document.body.append(dialog)
    dialog.scrollTop = scroll
    opts.scrollTop = optsScroll
    dialog.classList.add('bs-leaving')
    move(opts, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(12px)', opacity: 0 }], 240, 0, 'ease-out', 'forwards')
    const zoom = travel(blob, home, current)
    move(home, [{ opacity: 0 }, { opacity: 1 }], 105, 495)
    move(blob, [{ opacity: 1 }, { opacity: 0 }], 105, 495, 'linear', 'forwards')
    zoom.onfinish = zoom.oncancel = () => dialog.remove()
  }

  function fillColour(event: MouseEvent<HTMLButtonElement>, update: () => void) {
    finishWave.current?.()
    if (still()) return update()
    const tile = event.currentTarget
    const dialog = ref.current!
    const rect = tile.getBoundingClientRect()
    const { x, y } = event.detail ? { x: event.clientX, y: event.clientY } : centre(rect)

    // Reuse the live SVG geometry in the new colour. Both halves of the
    // wave follow the same pose, even while Blob is looking at the pointer.
    const svg = dialog.querySelector<SVGSVGElement>('.bs-hero svg')!
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
    use.setAttribute('href', `#${svg.firstElementChild!.id}`)
    svg.append(use)
    dialog.style.setProperty('--prior', dialog.style.getPropertyValue('--accent'))
    dialog.classList.add('bs-wave')
    flushSync(update)

    const box = svg.getBoundingClientRect()
    // Start at the edge nearest the chosen swatch. Work in viewBox units
    // so the sweep takes the same time on a phone and a wide desktop.
    const angle = Math.atan2(y - centre(box).y, x - centre(box).x)
    const cx = 70 * Math.cos(angle), cy = 70 * Math.sin(angle)
    const wave = move(use, [0, 145].map(r => ({
      clipPath: `circle(${r}px at ${cx}px ${cy}px) view-box`,
    })), 560, 0, 'ease-in-out', 'forwards')
    finishWave.current = () => {
      wave.onfinish = null
      wave.cancel()
      use.remove()
      dialog.classList.remove('bs-wave')
      dialog.style.removeProperty('--prior')
      finishWave.current = undefined
    }
    wave.onfinish = finishWave.current
  }

  return { ref, dismiss, fillColour }
}
