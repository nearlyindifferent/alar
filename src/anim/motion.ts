
export const ease = 'cubic-bezier(.22,.6,.35,1)'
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

export function stagger(items: HTMLCollection, delay: number, arrival: Element | null = null) {
  Array.from(items).forEach((item, i) => {
    const transform = item === arrival ? 'translateY(-16px) scale(.96)' : 'translateY(8px)'
    play(item, [{ opacity: 0, transform }, { opacity: 1, transform: 'none' }],
      item === arrival ? 480 : 360, delay + Math.min(i, 6) * 42)
  })
}
