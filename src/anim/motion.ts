import { useLayoutEffect, useRef, useState } from 'react'

const ease = 'cubic-bezier(.2,.8,.2,1)'
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function centre(rect: DOMRect) {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

export function offset(from: DOMRect, to: DOMRect, units = 1) {
  const a = centre(from), b = centre(to)
  return `translate(${(a.x - b.x) * units}px, ${(a.y - b.y) * units}px)`
}

export function play(el: Element, frames: Keyframe[], duration: number, delay = 0, fill: FillMode = 'backwards') {
  return el.animate(frames, { duration, delay, easing: ease, fill })
}

// Keep the real nav (including its scroll position) until the slide finishes.
export function useSidebar(open: boolean) {
  const ref = useRef<HTMLElement>(null)
  const [mounted, mount] = useState(open)
  if (open && !mounted) mount(true)
  if (!open && mounted && reduced()) mount(false)

  useLayoutEffect(() => {
    const nav = ref.current
    if (!nav || reduced()) return
    const hidden = { transform: 'translateX(calc(-100% - 12px))', opacity: 0 }
    const shown = { transform: 'none', opacity: 1 }
    const current = getComputedStyle(nav)
    const from = nav.getAnimations().length
      ? { transform: current.transform, opacity: current.opacity }
      : open ? hidden : shown
    nav.getAnimations().forEach(a => a.cancel())
    const motion = play(nav, [from, open ? shown : hidden], 320, 0, open ? 'none' : 'forwards')
    if (open) stagger(nav.querySelector('.sb-list')!.children, 72)
    else motion.onfinish = () => mount(false)
    return () => { motion.onfinish = null }
  }, [open])
  return { ref, mounted }
}

export function stagger(items: HTMLCollection, delay: number) {
  Array.from(items).forEach((item, i) => {
    play(item, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      220, delay + Math.min(i, 6) * 24)
  })
}
