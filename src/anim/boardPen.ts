
const ns = 'http://www.w3.org/2000/svg'
let serial = 0

// The typeface supplies the ink. Trace a narrow, slanted up/down stroke
// through it, so even half-written letters keep their original outlines.
function handwriting(line: SVGTextElement) {
  const { x, y, width, height } = line.getBBox()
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

function trace(el: SVGTextElement | SVGPathElement) {
  const { d, thickness, weight } = el instanceof SVGTextElement ? handwriting(el) : outline(el)
  const mask = document.createElementNS(ns, 'mask')
  mask.id = 'board-stroke-' + ++serial
  mask.setAttribute('maskUnits', 'userSpaceOnUse')
  const { x, y, width, height } = el.getBBox()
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
  el.before(mask)
  el.setAttribute('mask', `url(#${mask.id})`)
  const length = stroke.getTotalLength() + thickness
  stroke.setAttribute('stroke-dasharray', String(length))
  return { weight, draw: (timing: KeyframeAnimationOptions) =>
    stroke.animate({ strokeDashoffset: [length, 0] }, timing) }
}

function strokes(svg: SVGSVGElement) {
  return Array.from(svg.querySelectorAll<SVGTextElement | SVGPathElement>('g text, g path'))
    .filter(el => !el.closest('defs, mask, clipPath') && (el instanceof SVGTextElement ? el.textContent?.trim() : el.getAttribute('d')))
    .map(el => {
      // Solid fills have no outline to follow. Lay them down just before the edge.
      if (el instanceof SVGPathElement && el.getAttribute('stroke') === 'none') {
        return { weight: 55, draw: (timing: KeyframeAnimationOptions) => el.animate({ opacity: [0, 1] }, timing) }
      }
      return trace(el)
    })
}


export function writeInk(svg: SVGSVGElement) {
  const ink = strokes(svg)
  if (!ink.length) return { animations: [], stop: undefined }
  const total = ink.reduce((sum, s) => sum + s.weight, 0)
  const pace = Math.min(2950, 830 + total * .56) / total
  let delay = 0
  const times = ink.map(({ weight }) => {
    const duration = weight * pace
    const timing = { delay, duration }
    delay += duration
    return timing
  })
  const animations = ink.map((s, i) => s.draw({ ...times[i], easing: 'cubic-bezier(.25,.16,.75,.87)', fill: 'backwards' }))
  return { animations, stop: undefined as (() => void) | undefined }
}
