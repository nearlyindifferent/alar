import { useLayoutEffect, useRef } from 'react'
import type { Subject } from '../lib/types'
import { accent } from '../lib/theme'
import { centre } from './motion'
import { still } from './startMotion'
import '../styles/homeShapes.css'

// Preferred centres, not guaranteed slots. Keep the rhythm when a row fills up
// by dropping the occupied spots instead of squeezing them into the next gap.
const desktop = [
  [.52, .13, 54, -6], [.93, .33, 44, 0], [.61, .67, 62, 6],
  [.05, .47, 40, 0], [.29, .90, 52, 8], [.76, .09, 44, -8],
  [.55, .88, 46, 0], [.91, .55, 50, -6],
]
// Blob's friends: flat shapes in the subjects' colours with eyes that follow you. Like Blob, they look 3D only by moving.
type Kind = 'circle' | 'squircle' | 'triangle' | 'hexagon' | 'egg' | 'cloud'
const kinds: Kind[] = ['squircle', 'circle', 'triangle', 'egg', 'hexagon', 'cloud', 'circle', 'squircle']
const bodies: Record<Kind, React.ReactNode> = {
  circle: <circle cx="30" cy="30" r="26" />,
  squircle: <rect x="5" y="5" width="50" height="50" rx="16" />,
  triangle: <path d="M30 5 Q34 5 36.6 9.6 L55 43 Q58.6 51 50 51 H10 Q1.4 51 5 43 L23.4 9.6 Q26 5 30 5 Z" />,
  hexagon: <polygon points="30,7 50,18.5 50,41.5 30,53 10,41.5 10,18.5" strokeWidth="9" strokeLinejoin="round" stroke="currentColor" />,
  egg: <path d="M30 4 C43 4 51 21 51 35 C51 48 42 56 30 56 C18 56 9 48 9 35 C9 21 17 4 30 4 Z" />,
  cloud: <path d="M17 48 C8 48 4 42 4 36 C4 29 9 25 15 25 C15 16 21 10 29 10 C36 10 41 14 43 20 C51 20 56 26 56 34 C56 42 50 48 43 48 Z" />,
}
const eyeY: Record<Kind, number> = { circle: 25, squircle: 25, triangle: 32, hexagon: 25, egg: 29, cloud: 27 }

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
    [.82, (centre(avoid[0]).y - bounds.y) / bounds.height, 40, 8],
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
        // The eyes look at the pointer (or at their own subject's card), and the body turns a little toward it.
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
      {subjects.length > 0 && kinds.map((kind, i) => {
        const sub = subjects[i % subjects.length]
        return (
          <span key={i} data-owner={sub.id} style={{ color: accent(sub.color), animationDelay: 160 + i * 65 + 'ms' }}>
            <svg viewBox="0 0 60 60" style={{ animationDuration: 9 + i + 's', animationDelay: -i * 2.7 + 's' }}>
              <g className="friend-body">{bodies[kind]}</g>
              <g className="friend-eyes" style={{ animationDuration: 4.2 + (i % 4) * 1.3 + 's', animationDelay: -i * 1.7 + 's' }}>
                <rect x="20.6" y={eyeY[kind] - 1} width="6.6" height="13.5" rx="3.3" />
                <rect x="32.8" y={eyeY[kind] - 1} width="6.6" height="13.5" rx="3.3" />
              </g>
            </svg>
          </span>
        )
      })}
    </div>
  )
}
