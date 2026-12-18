import { useLayoutEffect, useRef } from 'react'
import type { Subject } from '../lib/types'
import { accent } from '../lib/theme'
import { centre } from './motion'
import { still } from './startMotion'
import '../styles/homeShapes.css'

// Preferred centres, not guaranteed slots. Keep the rhythm when a row fills up
// by dropping the occupied spots instead of squeezing them into the next gap.
const desktop = [
  [.52, .13, 32, -16], [.93, .33, 22, 0], [.61, .67, 36, 18],
  [.043, .47, 16, 0], [.29, .90, 28, 22], [.76, .09, 21, -21],
  [.55, .88, 24, 0], [.91, .55, 24, -18],
]
const kinds = ['triangle', 'circle', 'square', 'circle', 'triangle', 'square', 'circle', 'triangle']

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
    [.82, (centre(avoid[0]).y - bounds.y) / bounds.height, 22, 16],
    [.63, last - 30 * unit / bounds.height, 15, 0],
    [.86, last - 63 * unit / bounds.height, 20, -18],
    [.23, .9, 16, 0],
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
        const depth = parseFloat(dot.style.width) / 10
        dot.style.translate = e ? `${(2 * e.clientX / innerWidth - 1) * depth}px ${(2 * e.clientY / innerHeight - 1) * depth}px` : 'none'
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
      {subjects.length > 0 && kinds.map((kind, i) => {
        const sub = subjects[i % subjects.length]
        return (
          <span key={i} data-owner={sub.id} style={{ color: accent(sub.color), animationDelay: 160 + i * 65 + 'ms' }}>
            <svg viewBox="0 0 40 40" style={{ animationDuration: 9 + i + 's', animationDelay: -i * 2.7 + 's' }}>
              {kind === 'triangle' ? <path d="M16 7 Q20 0 24 7 L37 30 Q40 36 33 36 H7 Q0 36 3 30 Z" />
                : kind === 'square' ? <rect x="3" y="3" width="34" height="34" rx="8" />
                : <circle cx="20" cy="20" r="17" />}
            </svg>
          </span>
        )
      })}
    </div>
  )
}
