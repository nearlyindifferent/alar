import { useLayoutEffect, useRef } from 'react'
import { move, still } from './startMotion'

// Leave the hit targets in place. Only the surface unfolds from the ask bar.
// A detached menu can finish closing without keeping any React handlers live.
const shut = { clipPath: 'inset(100% 0 0 0 round 18px)', opacity: 0 }
const shown = { clipPath: 'inset(0% 0 0 0 round 18px)', opacity: 1 }

export function useAskPopup<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null)
  const previous = useRef<{ el: T; parent: HTMLElement; height: number } | null>(null)
  useLayoutEffect(() => {
    const old = previous.current
    const el = ref.current
    if (old?.el === el) return
    if (el) {
      const parent = el.parentElement!
      previous.current = { el, parent, height: parseFloat(getComputedStyle(parent).height) }
      const resume = old?.el.isConnected ? getComputedStyle(old.el) : null
      const start = resume ? { clipPath: resume.clipPath, opacity: resume.opacity } : shut
      old?.el.remove()
      if (!still()) move(el, [start, shown], 270)
    } else if (old && !still() && old.parent.isConnected) {
      const { el, parent } = old
      el.inert = true
      el.setAttribute('aria-hidden', 'true')
      // Answering also removes the suggestion chips. Keep the outgoing
      // card anchored to its old edge instead of jumping down a row.
      const dy = parseFloat(getComputedStyle(parent).height) - old.height
      if (dy) el.style.transform = `translateY(${dy}px)`
      parent.append(el)
      const { clipPath, opacity } = getComputedStyle(el)
      const start = clipPath === 'none' ? shown : { clipPath, opacity }
      const close = move(el, [start, shut], 185, 0, 'ease-in', 'forwards')
      close.onfinish = close.oncancel = () => {
        el.remove()
        if (previous.current === old) previous.current = null
      }
    } else previous.current = null
  }, [open])
  return ref
}
