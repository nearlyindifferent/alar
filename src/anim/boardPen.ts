import { pencilHand, type PencilOrigin } from './boardPencil'

const ns = 'http://www.w3.org/2000/svg'
let serial = 0

// The typeface supplies the ink. Trace a narrow, slanted up/down stroke
// through it, so even half-written letters keep their original outlines.
function handwriting({ x, y, width, height }: DOMRect) {
  const step = Math.max(2, height * .14)
  let d = `M${x - step} ${y}`
  for (let i = 0; i * step < width + 3 * step; i++) {
    d += `L${x + i * step} ${i % 2 ? y : y + height}`
  }
  return { d, thickness: step * 2.4, weight: 42 + width }
}

// RoughJS alternates two passes over each edge. Join the edges of the
// first pass into a continuous guide, revealing both passes (or dots) together.
function outline(path: SVGPathElement) {
  const d = path.getAttribute('d') ?? ''
  const parts = d.split('M').slice(1)
  // Dotted outlines only have one pass, including all four corner arcs.
  const doubled = !path.hasAttribute('stroke-dasharray') && parts.length % 2 === 0
  const guide = parts.length ? 'M' + parts.filter((_, i) => !doubled || i % 2 === 0).join(' L') : d
  return { d: guide, thickness: 14, weight: 42 + Math.min(480, path.getTotalLength() * .24) }
}

function trace(el: SVGTextElement | SVGPathElement, matrix: DOMMatrix) {
  const box = el.getBBox()
  const text = el instanceof SVGTextElement
  const { d, thickness, weight } = text ? handwriting(box) : outline(el)
  const mask = document.createElementNS(ns, 'mask')
  mask.id = 'board-stroke-' + ++serial
  mask.setAttribute('maskUnits', 'userSpaceOnUse')
  const { x, y, width, height } = box
  for (const [name, value] of Object.entries({ x: x - 10, y: y - 10, width: width + 20, height: height + 20 })) {
    mask.setAttribute(name, String(value))
  }
  const stroke = document.createElementNS(ns, 'path')
  stroke.setAttribute('d', d)
  stroke.setAttribute('fill', 'none')
  stroke.setAttribute('stroke', 'white')
  stroke.setAttribute('stroke-width', String(thickness))
  stroke.setAttribute('stroke-linecap', 'round')
  stroke.setAttribute('stroke-linejoin', 'round')
  mask.append(stroke)
  const length = stroke.getTotalLength() + thickness
  stroke.setAttribute('stroke-dasharray', String(length))
  // Query a detached copy, never the live mask whose dash changes on every frame.
  const guide = stroke.cloneNode() as SVGPathElement
  const at = (p: number) => {
    const point = guide.getPointAtLength(p * length)
    if (text) {
      // Follow the zigzag's advance, without shaking the whole pencil up and
      // down the full height of every letter.
      point.x = Math.min(x + width, Math.max(x, point.x + thickness / 2))
      point.y = y + height * (.62 + .1 * Math.sin(p * Math.PI * 2 * Math.ceil(width / 54)))
    }
    return point.matrixTransform(matrix)
  }
  return { weight, at, draw(timing: KeyframeAnimationOptions) {
    el.before(mask)
    el.setAttribute('mask', `url(#${mask.id})`)
    return stroke.animate({ strokeDashoffset: [length, 0] }, timing)
  } }
}

function strokes(svg: SVGSVGElement) {
  // Resolve nested label and arrow transforms once, before installing masks.
  const inverse = svg.getScreenCTM()!.inverse()
  return Array.from(svg.querySelectorAll<SVGTextElement | SVGPathElement>('g text, g path'))
    .filter(el => !el.closest('defs, mask, clipPath') && (el instanceof SVGTextElement ? el.textContent?.trim() : el.getAttribute('d')))
    .map(el => {
      // Solid fills have no outline to follow. Lay them down just before the edge.
      if (el instanceof SVGPathElement && el.getAttribute('stroke') === 'none') {
        return { weight: 55, at: null, draw: (timing: KeyframeAnimationOptions) => el.animate({ opacity: [0, 1] }, timing) }
      }
      return trace(el, inverse.multiply(el.getScreenCTM()!))
    })
}


export function writeInk(svg: SVGSVGElement, origin: PencilOrigin) {
  const ink = strokes(svg)
  if (!ink.length) return
  const total = ink.reduce((sum, s) => sum + s.weight, 0)
  const pace = Math.min(2950, 830 + total * .56) / total
  const hand = ink.some(s => s.at) ? pencilHand(origin, total * pace) : undefined
  let delay = hand?.start ?? 0
  const animations = ink.map(({ weight, at, draw }) => {
    const span = weight * pace
    // Pay for the lift out of this stroke's budget. Every line still finishes
    // on its original beat, even on a long answer capped at 2950ms.
    const lift = at && hand ? hand.lift(at(0), span) : 0
    const timing = { delay: delay + lift, duration: span - lift, easing: 'cubic-bezier(.25,.16,.75,.87)', fill: 'backwards' as const }
    const animation = draw(timing)
    if (at) hand?.follow(at, animation, delay, lift)
    delay += span
    return animation
  })
  if (hand) animations.push(...hand.animations)
  return { animations, paint: hand?.paint, settle: hand?.settle }
}
