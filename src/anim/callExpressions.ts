// One drawing per lens, in the same coordinates as the classic white arcs.
// The right lens mirrors the left unless it has its own drawing.
type Eye = { path: string; right?: string; solid?: boolean }
const eyes = {
  excited: { path: 'M0 -9 Q1 -2 7 0 Q1 2 0 9 Q-1 2 -7 0 Q-1 -2 0 -9Z', solid: true },
  proud: { path: 'M-5 -1 Q-1 5 5 -2 M-5 -7 L1 -6' },
  curious: { path: 'M-4 1 a4 5 0 1 0 8 0 a4 5 0 1 0 -8 0 M-4 -7 Q0 -10 4 -7', right: 'M-3 1 Q0 -2 4 0' },
  surprised: { path: 'M-4.6 0 a4.6 7 0 1 0 9.2 0 a4.6 7 0 1 0 -9.2 0' },
  laughing: { path: 'M-4 -5 L4 0 -4 5' },
  empathetic: { path: 'M-5 3 Q0 -1 4 2 M-5 -4 Q0 -4 4 -8' },
  confused: { path: 'M-4 -7 L4 -4 M0 1 V5', right: 'M-5 4 L4 0 M-3 -5 L3 -7' },
  dizzy: { path: 'M-5 6 C-11 -6 2 -12 5 -4 C10 5 -3 10 -3 1 Q-3 -4 1 -2 Q3 -1 1 1' },
} satisfies Record<string, Eye>

export type Expression = keyof typeof eyes
export function expressionFor(mood: string): Eye | undefined {
  return eyes[mood as Expression]
}

export function paintEyes(lens: Element, eye: Eye | undefined, side: number, time: number) {
  const original = lens.children[1].children[0]
  const drawing = lens.children[1].children[1]
  if (!drawing) return // An opaque visor has no visible eyes.
  if (!eye) {
    if (original.hasAttribute('display')) {
      original.removeAttribute('display')
      drawing.setAttribute('display', 'none')
    }
    return
  }
  const dizzy = eye === eyes.dizzy
  const path = side === 1 && eye.right ? eye.right : eye.path
  if (drawing.hasAttribute('display') || drawing.getAttribute('d') !== path) {
    original.setAttribute('display', 'none')
    drawing.removeAttribute('display')
    drawing.setAttribute('d', path)
    drawing.setAttribute('fill', eye.solid ? 'white' : 'none')
    drawing.setAttribute('stroke-width', eye.solid ? '0' : dizzy ? '2.35' : '3.1')
  } else if (!dizzy) return
  drawing.setAttribute('transform', `scale(${-side} 1) rotate(${dizzy ? time * 270 : 0})`)
}
