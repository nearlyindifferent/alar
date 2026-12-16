import { play } from './motion'

type Stroke = {
  from: DOMPoint
  to: DOMPoint
  motion: Keyframe[]
  time: number
  fill?: SVGPathElement | null
  draw: (timing: KeyframeAnimationOptions) => void
}

// RoughJS puts two passes of each segment in one path, alternating A B A B.
// Dashes restart at each M. Join consecutive edges of each pass so the pen
// rounds the corners in order, and reveal both passes on the same clock.
function passes(path: SVGPathElement) {
  const parts = path.getAttribute('d')!.split('M').slice(1)
  if (parts.length < 2 || parts.length % 2) return [path]
  const second = path.cloneNode(false) as SVGPathElement
  path.after(second)
  return [path, second].map((p, index) => {
    p.setAttribute('d', 'M' + parts.filter((_, i) => i % 2 === index).join(' L'))
    return p
  })
}

function outline(path: SVGPathElement, matrix: DOMMatrix, reverse: boolean): Stroke {
  const ink = passes(path).map(p => ({ p, length: p.getTotalLength() }))
  const { p, length } = ink[0]
  // Use the same native path for the nib and the dash. Only the endpoints
  // are needed in JS for the hops, even for a long, densely plotted graph.
  const at = (u: number) => p.getPointAtLength(length * u).matrixTransform(matrix)
  const from = reverse ? 1 : 0, to = 1 - from
  const offsetPath = `path("${p.getAttribute('d')}")`
  return {
    from: at(from), to: at(to), time: 56 + length * .76,
    motion: [from, to].map(u => ({
      offsetPath, offsetDistance: `${100 * u}%`, offsetRotate: '0deg',
      translate: `${matrix.e}px ${matrix.f}px`,
    })),
    draw(timing) {
      for (const { p, length } of ink) {
        // Leave a little air around the hidden dash for the round caps.
        const dash = length + 2
        p.animate({
          strokeDasharray: [`${dash} ${dash + 4}`, `${dash} ${dash + 4}`],
          strokeDashoffset: [reverse ? -dash - 2 : dash + 2, 0],
        }, timing)
      }
    },
  }
}

function label(line: SVGTextElement, matrix: DOMMatrix): Stroke {
  const { x, width } = line.getBBox()
  const y = line.y.baseVal[0].value
  const from = new DOMPoint(x, y).matrixTransform(matrix)
  const to = new DOMPoint(x + width, y).matrixTransform(matrix)
  return {
    from, to, motion: [pose(from), pose(to)], time: 70 + width * 1.25,
    draw: timing => line.animate([
      { clipPath: 'inset(-30% 100% -30% -5%) fill-box' },
      { clipPath: 'inset(-30% 0% -30% -5%) fill-box' },
    ], timing),
  }
}

function strokesOf(svg: SVGSVGElement, groups: SVGGElement[]) {
  const strokes: Stroke[] = []
  // The export already orders each label after its shape. Work in the
  // export's coordinates, including Excalidraw's nested arrow transforms.
  const inverse = svg.getScreenCTM()!.inverse()
  const local = (el: SVGGraphicsElement) => inverse.multiply(el.getScreenCTM()!)
  for (const group of groups) {
    const fill = group.querySelector<SVGPathElement>('path[stroke="none"]')
    const paths = group.querySelectorAll<SVGPathElement>('path:not([stroke="none"])')
    paths.forEach((path, i) => {
      // Arrow wings both end at the tip. Trace the second one outwards.
      strokes.push({ ...outline(path, local(path), i === 2), fill })
    })
    group.querySelectorAll('text').forEach(line => strokes.push(label(line, local(line))))
  }
  return strokes
}

const pose = ({ x, y }: DOMPoint, lift = 0) => ({
  transform: `translate(${x}px, ${y - lift}px) rotate(${lift * .65}deg)`,
})

// All motion lives on the temporary export, so A9 can finish or cancel
// the whole sequence together, including a hop already in flight.
export function drawWithPen(svg: SVGSVGElement, groups: SVGGElement[], delay: number) {
  if (!groups.length) return
  const strokes = strokesOf(svg, groups)
  if (!strokes.length) return
  const pen = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  pen.classList.add('board-pen')
  pen.innerHTML = `<g>
    <path d="M0 0L2 -9L16 -23A5 5 0 0 1 23 -16L9 -2Z" fill="currentColor" stroke="white" stroke-width="2" stroke-linejoin="round"/>
    <path d="M3 -9L9 -3M14 -20L20 -14" fill="none" stroke="white" stroke-width="2"/>
    <path d="M0 0L1 -5L5 -1Z" fill="black"/>
  </g>`
  svg.append(pen)

  const first = strokes[0].from, last = strokes.at(-1)!.to
  const moves = strokes.map((stroke, i) => {
    const from = strokes[i - 1]?.to ?? first, to = stroke.from
    const distance = Math.hypot(to.x - from.x, to.y - from.y)
    const hop = distance < 3 ? 0 : Math.min(140, 36 + .32 * distance)
    return { stroke, from, to, hop }
  })
  const total = moves.reduce((ms, m) => ms + m.hop + m.stroke.time, 0)
  const pace = Math.min(1, 3700 / total)
  play(pen, [{ ...pose(first, 8), opacity: 0 }, { ...pose(first), opacity: 1 }], 120, delay)
  delay += 120
  for (const { stroke, from, to, hop } of moves) {
    if (hop) {
      const mid = new DOMPoint((from.x + to.x) / 2, (from.y + to.y) / 2)
      pen.animate([pose(from), pose(mid, Math.min(15, hop / 6)), pose(to)],
        { delay, duration: hop * pace, easing: 'ease-in-out' })
      delay += hop * pace
    }
    const timing = { delay, duration: stroke.time * pace, easing: 'cubic-bezier(.32,.12,.68,.88)' }
    stroke.draw({ ...timing, fill: 'backwards' })
    pen.animate(stroke.motion, timing)
    delay += timing.duration
    if (stroke.fill) play(stroke.fill, [{ opacity: 0 }, { opacity: 1 }], 140, delay)
  }
  play(pen, [{ ...pose(last), opacity: 1 }, { ...pose(last, 10), opacity: 0 }], 180, delay, 'forwards')
  return delay
}
