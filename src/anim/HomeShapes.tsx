import { useLayoutEffect, useRef } from 'react'
import type { Subject } from '../lib/types'
import { accent } from '../lib/theme'
import { centre } from './motion'
import { shapeOf, SubjectShape } from '../components/SubjectShape'
import '../styles/homeShapes.css'

// Curated spots on the right of the page only (the left is for reading), never on the content. A spot that would touch
// anything is skipped, so a busy page simply shows fewer.
const desktop = [
  [.90, .21, 70, 6], [.71, .10, 50, -8], [.955, .45, 46, 0], [.86, .64, 76, -5],
  [.62, .89, 54, 8], [.79, .39, 40, 10], [.68, .62, 44, 0],
]
// Blob's friends: each subject's own shape (components/SubjectShape.tsx) in its colour. Like Blob, no shading: they feel
// 3D only because they move. Each has its own move (data-move, homeShapes.css): circling, a figure of eight, bobbing,
// swinging, hopping, drifting, squashing and stretching as it goes. They do not follow the pointer.
const FRIENDS = 8

function place(layer: HTMLElement) {
  const page = layer.parentElement!
  const shell = page.closest('.home-shell')!
  const bounds = layer.getBoundingClientRect()
  if (!bounds.width) return
  const unit = bounds.width / layer.offsetWidth
  const small = layer.offsetWidth <= 700
  const title = document.createRange()
  title.selectNodeContents(page.querySelector('h1')!)
  const avoid = [title.getBoundingClientRect()]
  const grid = page.querySelector('.subjects-grid')!.getBoundingClientRect()
  const last = (grid.bottom - bounds.y) / bounds.height
  const slots = small ? [
    [.84, (centre(avoid[0]).y - bounds.y) / bounds.height, 30, 8],
    [.63, last - 30 * unit / bounds.height, 30, 0],
    [.86, last - 63 * unit / bounds.height, 36, -8],
  ] : desktop
  for (const el of page.querySelectorAll('.jump-back, .subjects-grid > *, .widgets-bar, .widget-card, .widgets-none, .subject-tile[inert]')) {
    avoid.push(el.getBoundingClientRect())
  }
  // During a reflow the painted cards and their final slots can differ.
  if (page.dataset.shifting) avoid.push(grid)
  // Decorations scroll with the content. Reserve fixed controls at scrollTop
  // zero, including the whole area below Blob's hat, whichever side it is on.
  for (const el of shell.querySelectorAll('.corner-blob, .corner-blob-tip, .subject-undo')) {
    const r = el.getBoundingClientRect()
    avoid.push(new DOMRect(r.x, r.y - page.scrollTop * unit, r.width, bounds.height))
  }
  const placed: { x: number; y: number }[] = []
  for (const [i, dot] of Array.from(layer.children as HTMLCollectionOf<HTMLElement>).entries()) {
    dot.hidden = true
    if (!slots[i] || placed.length >= (small ? 3 : 6)) continue
    const [u, v, size, angle] = slots[i]
    const x = u * bounds.width, y = v * bounds.height
    // Include the diagonal of a rotated square, drift, lean and pointer depth.
    const pad = (size * .68 + (small ? 16 : 38)) * unit
    if (Math.min(x, y, bounds.width - x, bounds.height - y) < pad) continue
    if (avoid.some(r => bounds.x + x > r.left - pad && bounds.x + x < r.right + pad &&
      bounds.y + y > r.top - pad && bounds.y + y < r.bottom + pad)) continue
    if (placed.some(p => Math.hypot(p.x - x, p.y - y) < (small ? 74 : 170) * unit)) continue
    placed.push({ x, y })
    // Moves go by what is shown, so no two friends on screen move alike. Phones get the calm ones that stay put.
    dot.dataset.move = String(small ? [2, 3, 2][placed.length - 1] : placed.length - 1)
    Object.assign(dot.style, {
      left: x / unit - size / 2 + 'px', top: y / unit - size / 2 + 'px',
      width: size + 'px', height: size + 'px', rotate: angle + 'deg',
    })
    dot.hidden = false
  }
}

export function HomeShapes({ subjects }: { subjects: Subject[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const layer = ref.current!
    const page = layer.parentElement!
    const shell = page.closest('.home-shell')!
    const layout = () => place(layer)
    const resize = new ResizeObserver(layout)
    function watch() {
      resize.disconnect()
      resize.observe(layer)
      for (const el of shell.querySelectorAll('.corner-blob, .subject-undo, .subjects > :not(.home-shapes), .widget-card, .subjects-grid > *')) resize.observe(el)
      layout()
    }
    watch()
    const changes = new MutationObserver(watch)
    changes.observe(page, { childList: true, attributeFilter: ['data-shifting'] })
    changes.observe(page.parentElement!, { childList: true })
    changes.observe(page.querySelector('.subjects-grid')!, { childList: true })
    changes.observe(page.querySelector('.widgets')!, { childList: true, subtree: true })

    const pause = () => document.documentElement.style.setProperty('--shape-play', document.hidden ? 'paused' : 'running')
    pause()
    document.addEventListener('visibilitychange', pause)
    return () => {
      resize.disconnect()
      changes.disconnect()
      document.removeEventListener('visibilitychange', pause)
      document.documentElement.style.removeProperty('--shape-play')
    }
  }, [])

  return (
    <div className="home-shapes" ref={ref} aria-hidden>
      {subjects.length > 0 && Array.from({ length: FRIENDS }, (_, i) => {
        const sub = subjects[i % subjects.length]
        return (
          <span key={i} data-owner={sub.id} style={{ color: accent(sub.color), ['--i' as string]: i }}>
            <svg viewBox="0 0 60 60"><g className="friend-body"><SubjectShape shape={shapeOf(sub, subjects)} wobble /></g></svg>
          </span>
        )
      })}
    </div>
  )
}
