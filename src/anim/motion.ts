import { useLayoutEffect, useRef, useState } from 'react'

const ease = 'cubic-bezier(.22,.6,.35,1)'
export const panelDuration = 540
export const reduced = () => 'calm' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches // the Reduce motion option in Profile counts too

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
export function useSidebar(open: boolean, subject: string) {
  const ref = useRef<HTMLElement>(null)
  const seen = useRef(new Set<string>())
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
    const motion = play(nav, [from, open ? shown : hidden], panelDuration, 0, open ? 'none' : 'forwards')
    if (!open) motion.onfinish = () => mount(false)
    return () => { motion.onfinish = null }
  }, [open])

  useLayoutEffect(() => {
    if (!open || !ref.current || reduced()) return
    const list = ref.current.querySelector('.sb-list')!
    const arrival = seen.current.has(subject) ? null : list.querySelector('[data-newest]')
    stagger(list.children, 160, arrival)
    if (arrival) seen.current.add(subject)
  }, [open, subject])
  return { ref, mounted }
}

export function stagger(items: HTMLCollection, delay: number, arrival: Element | null = null) {
  Array.from(items).forEach((item, i) => {
    const transform = item === arrival ? 'translateY(-16px) scale(.96)' : 'translateY(8px)'
    play(item, [{ opacity: 0, transform }, { opacity: 1, transform: 'none' }],
      item === arrival ? 480 : 360, delay + Math.min(i, 6) * 42)
  })
}
