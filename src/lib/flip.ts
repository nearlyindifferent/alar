import { useLayoutEffect, useRef } from 'react'

/** Rows keep their identity and glide to their new rank (departures-board grammar). */
export function useFlip(keys: string[]) {
  const box = useRef<HTMLDivElement>(null)
  const last = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const next = new Map<string, number>()
    el.querySelectorAll<HTMLElement>('[data-flip]').forEach((n) => {
      const k = n.dataset.flip!
      const top = n.getBoundingClientRect().top
      next.set(k, top)
      const prev = last.current.get(k)
      if (prev !== undefined && prev !== top && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        n.animate([{ transform: `translateY(${prev - top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
      }
    })
    last.current = next
  }, [keys.join('|')])
  return box
}
