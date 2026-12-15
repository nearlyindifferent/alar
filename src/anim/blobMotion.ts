import { useId, useLayoutEffect, useRef, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { centre, offset, play, reduced, stagger } from './motion'

const spread = { duration: 780, easing: 'cubic-bezier(.25,.45,.45,1)' }

function travel(blob: Element, home: Element, returningFrom?: DOMRect) {
  const small = home.getBoundingClientRect()
  const large = blob.getBoundingClientRect()
  const at = (rect: DOMRect) => ({ transform: `${offset(rect, large)} scale(${rect.width / large.width})` })
  return play(blob, returningFrom ? [at(returningFrom), at(small)] : [at(small), at(large)], 600)
}

// Express one screen-space circle in each target's coordinate system.
function circleFrames({ x, y }: { x: number; y: number }, box: DOMRect, units = 1) {
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  return [0, radius].map(r => ({
    clipPath: `circle(${r * units}px at ${(x - box.x) * units}px ${(y - box.y) * units}px)`,
  }))
}

export function useBlobMotion() {
  const ref = useRef<HTMLDivElement>(null)
  const shapeId = useId()
  const finishWave = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const home = document.querySelector('.blob-btn svg')
    if (reduced() || !home) return
    const blob = dialog.querySelector('.bs-hero svg')!
    const zoom = travel(blob, home)
    stagger(dialog.querySelector('.bs-opts')!.children, 150)
    return () => {
      zoom.cancel()
      finishWave.current?.()
    }
  }, [])

  function dismiss(action: () => void, saveColour = false) {
    const dialog = ref.current!
    const home = document.querySelector('.blob-btn svg')
    if (reduced() || !home) return action()
    const blob = dialog.querySelector('.bs-hero svg')!
    const current = blob.getBoundingClientRect()
    const scroll = dialog.scrollTop
    const opts = dialog.querySelector('.bs-opts')!
    const optsScroll = opts.scrollTop
    const tick = centre(dialog.querySelector('.bs-ok')!.getBoundingClientRect())
    // Commit immediately. Only the outgoing visual remains above the home.
    flushSync(action)
    dialog.inert = true
    document.body.append(dialog)
    dialog.scrollTop = scroll
    opts.scrollTop = optsScroll
    dialog.classList.add('bs-leaving')
    if (saveColour) {
      const shell = home.closest('.home')!
      shell.animate(circleFrames(tick, shell.getBoundingClientRect()), spread)
    }
    const zoom = travel(blob, home, current)
    play(home, [{ opacity: 0 }, { opacity: 1 }], 260, 340)
    play(blob, [{ opacity: 1 }, { opacity: 0 }], 260, 340)
    zoom.onfinish = zoom.oncancel = () => dialog.remove()
  }

  function fillColour(event: MouseEvent<HTMLButtonElement>, update: () => void) {
    finishWave.current?.()
    if (reduced()) return update()
    const tile = event.currentTarget
    const dialog = ref.current!
    const rect = tile.getBoundingClientRect()
    const { x, y } = event.detail ? { x: event.clientX, y: event.clientY } : centre(rect)
    tile.style.setProperty('--tap-x', `${x - rect.x}px`)
    tile.style.setProperty('--tap-y', `${y - rect.y}px`)
    const radius = Math.hypot(Math.max(x - rect.left, rect.right - x), Math.max(y - rect.top, rect.bottom - y))
    tile.style.setProperty('--fill-radius', `${radius}px`)

    // Reuse the live SVG geometry in the new colour. Both halves of the
    // wave follow the same pose, even while Blob is looking at the pointer.
    const svg = dialog.querySelector<SVGSVGElement>('.bs-hero svg')!
    svg.firstElementChild!.id = shapeId
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
    use.setAttribute('href', `#${shapeId}`)
    svg.append(use)
    dialog.style.setProperty('--prior', dialog.style.getPropertyValue('--accent'))
    dialog.classList.add('bs-wave')
    flushSync(update)
    tile.classList.add('filling')

    const box = svg.getBoundingClientRect()
    const wave = use.animate(circleFrames({ x, y }, box, svg.viewBox.baseVal.width / box.width), spread)
    const accents = Array.from(dialog.querySelectorAll('.bs-ok, .bs-row.on'), el =>
      el.animate(circleFrames({ x, y }, el.getBoundingClientRect()), { ...spread, pseudoElement: '::after' }))
    finishWave.current = () => {
      wave.onfinish = null
      wave.cancel()
      accents.forEach(a => a.cancel())
      use.remove()
      dialog.classList.remove('bs-wave')
      dialog.style.removeProperty('--prior')
      tile.classList.remove('filling')
      finishWave.current = undefined
    }
    wave.onfinish = finishWave.current
  }

  return { ref, dismiss, fillColour }
}
