import { useLayoutEffect, useRef } from 'react'
import type { Subject } from '../lib/types'
import { accent } from '../lib/theme'
import { centre } from './motion'
import { still } from './startMotion'
import { shapeOf, SubjectShape } from '../components/SubjectShape'
import '../styles/homeShapes.css'

// Preferred centres, not guaranteed slots. Keep the rhythm when a row fills up
// by dropping the occupied spots instead of squeezing them into the next gap.
// Curated spots around the edge of the page (like a frame), not in the middle of the content. A spot that would touch
// anything is skipped, so a busy page simply shows fewer.
const desktop = [
  [.90, .21, 70, 6], [.71, .10, 50, -8], [.955, .45, 46, 0], [.86, .64, 76, -5],
  [.62, .89, 54, 8], [.42, .95, 62, 0], [.045, .72, 44, 0], [.79, .39, 40, 10],
]
// Blob's friends: each subject's own shape (components/SubjectShape.tsx) in its colour, floating. Like Blob, no shading:
// they feel 3D only because they move. The round ones wobble like liquid and every one squashes a little as it floats.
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
    [.84, (centre(avoid[0]).y - bounds.y) / bounds.height, 38, 8],
    [.63, last - 30 * unit / bounds.height, 30, 0],
    [.86, last - 63 * unit / bounds.height, 36, -8],
    [.23, .9, 32, 0],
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
    const pad = (size * .68 + (small ? 16 : 26)) * unit
    if (Math.min(x, y, bounds.width - x, bounds.height - y) < pad) continue
    if (avoid.some(r => bounds.x + x > r.left - pad && bounds.x + x < r.right + pad &&
      bounds.y + y > r.top - pad && bounds.y + y < r.bottom + pad)) continue
    if (placed.some(p => Math.hypot(p.x - x, p.y - y) < (small ? 74 : 170) * unit)) continue
    placed.push({ x, y })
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

    let hovered: HTMLElement | null = null
    function follow(e?: PointerEvent) {
      if (e?.pointerType === 'touch' || still()) return
      const card = e && e.target instanceof Element ? e.target.closest('.subject-tile')?.querySelector<HTMLElement>('[data-subject]:not([inert])') ?? null : null
      const target = card && card !== hovered && centre(card.getBoundingClientRect())
      for (const dot of layer.querySelectorAll<HTMLElement>('[data-owner]:not([hidden])')) {
        const depth = parseFloat(dot.style.width) / 18
        dot.style.translate = e ? `${(2 * e.clientX / innerWidth - 1) * depth}px ${(2 * e.clientY / innerHeight - 1) * depth}px` : 'none'
        // Each friend turns a little toward the pointer (or toward its own subject card when that is hovered).
        const me = centre(dot.getBoundingClientRect())
        const look = card && card.dataset.subject === dot.dataset.owner ? centre(card.getBoundingClientRect()) : e ? { x: e.clientX, y: e.clientY } : me
        const dx = look.x - me.x, dy = look.y - me.y, far = Math.max(1, Math.hypot(dx, dy))
        const reach = Math.min(1, far / 260)
        const gx = (dx / far) * reach, gy = (dy / far) * reach
        dot.style.setProperty('--gx', gx.toFixed(3))
        dot.style.setProperty('--gy', gy.toFixed(3))
        dot.style.setProperty('--turn', Math.abs(gx).toFixed(3))
        if (card === hovered) continue
        let lean = 'none'
        if (target && !dot.hidden && card.dataset.subject === dot.dataset.owner) {
          const from = centre(dot.getBoundingClientRect())
          const dx = target.x - from.x, dy = target.y - from.y
          const pull = 7 / Math.max(1, Math.hypot(dx, dy))
          lean = `translate(${dx * pull}px, ${dy * pull}px) rotate(${Math.sign(dx) * 6}deg)`
        }
        dot.style.transform = lean
      }
      hovered = card
    }
    const reset = () => follow()
    const pause = () => document.documentElement.style.setProperty('--shape-play', document.hidden ? 'paused' : 'running')
    pause()
    document.addEventListener('visibilitychange', pause)
    page.addEventListener('pointermove', follow)
    page.addEventListener('pointerover', follow)
    page.addEventListener('pointerleave', reset)
    return () => {
      resize.disconnect()
      changes.disconnect()
      document.removeEventListener('visibilitychange', pause)
      document.documentElement.style.removeProperty('--shape-play')
      page.removeEventListener('pointermove', follow)
      page.removeEventListener('pointerover', follow)
      page.removeEventListener('pointerleave', reset)
    }
  }, [])

  return (
    <div className="home-shapes" ref={ref} aria-hidden>
      {subjects.length > 0 && Array.from({ length: FRIENDS }, (_, i) => {
        const sub = subjects[i % subjects.length]
        return (
          <span key={i} data-owner={sub.id} style={{ color: accent(sub.color), animationDelay: 160 + i * 65 + 'ms' }}>
            <svg viewBox="0 0 60 60" style={{ animationDuration: 9 + i + 's', animationDelay: -i * 2.7 + 's' }}>
              <g className="friend-body" style={{ animationDuration: 6 + (i % 3) * 1.7 + 's', animationDelay: -i * 1.3 + 's' }}><SubjectShape shape={shapeOf(sub, subjects)} wobble /></g>
            </svg>
          </span>
        )
      })}
    </div>
  )
}
