import { liquidArm } from './Gooey'
import { play } from './motion'

export const margin = { x: -30, y: 12 }

const ns = 'http://www.w3.org/2000/svg'
const pull = 360, glide = 460, pop = 190, spell = 260, merge = 320
const reach = 78, angle = 42, size = .4
const arm = (x: number, r: number, pinch: number) =>
  liquidArm(34.3, x, r, .36 * pinch, .56 * pinch, 5.6 * pinch)
const rest = arm(52.4, 8.6, 1)
const path = (d: string) => `path("${d.replace(/\s+/g, ' ')}")`

function blobParts(blob: SVGSVGElement) {
  const body = blob.firstElementChild!
  const orbit = body.firstElementChild!
  const hands = body.querySelector(':scope > circle + g')!
  const scale = size * blob.viewBox.baseVal.width / blob.width.baseVal.value
  return { body, orbit, hands, transform: `scale(${scale})` }
}

// LiquidBlob transitions from thinking to idle only after write() resolves.
// Keep the two hands together while its orbit winds down and the arms regrow.
export function returnToIdle(blob: SVGSVGElement) {
  const { body, orbit, hands, transform } = blobParts(blob)
  play(body, [{ transform }, {}], 540)
  orbit.animate({ opacity: [0, 0] }, 640)
  for (const hand of hands.children) {
    const pose = { d: path(rest), transform: hand === hands.firstElementChild ? 'scale(-1, 1)' : 'none' }
    hand.animate([pose, pose], 640)
  }
}

// The export follows the camera, but Blob and the grip keep their screen size.
// At the snap the grip centre and the end of the liquid neck must coincide.
function flight(anchor: DOMPoint, target: DOMPoint, lift: number) {
  const radians = angle * Math.PI / 180
  const dx = margin.x + reach * size * Math.cos(radians) - 9
  const dy = margin.y + reach * size * Math.sin(radians) + 12
  return [0, .25, .5, .75, 1].map(t => {
    const x = anchor.x + (target.x - anchor.x) * t
    const y = anchor.y + (target.y - anchor.y) * t
    const px = dx * (1 - t) + lift * Math.sin(Math.PI * t)
    const py = dy * (1 - t) - 32 * Math.sin(Math.PI * t)
    return { transform: `translate(calc(${x}px + ${px}px * var(--pen-scale)), calc(${y}px + ${py}px * var(--pen-scale)))` }
  })
}

function animateArms(svg: SVGSVGElement, blob: SVGSVGElement, anchor: DOMPoint, delay: number, join: number) {
  // A long reply leaves LiquidBlob's real hands orbiting. Fold the orbit
  // into the body and grow two resting arms behind the live face and outfit.
  const { body, orbit, hands, transform } = blobParts(blob)
  const settle = delay - 460
  for (const group of [orbit, hands]) {
    play(group, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], 260, settle, 'forwards')
  }
  play(body, [{ transform }], 360, settle, 'forwards')

  const arms = document.createElementNS(ns, 'g')
  arms.classList.add('board-arms')
  arms.setAttribute('transform', `translate(${anchor.x} ${anchor.y})`)
  arms.innerHTML = `<g><g transform="translate(${margin.x} ${margin.y})">
    <g transform="scale(${size})">
      <path d="${rest}" transform="scale(-1 1)" />
      <path d="${rest}" />
    </g>
  </g></g>`
  svg.append(arms)
  const [left, right] = arms.querySelectorAll('path')
  play(left.parentElement!, [{ scale: '0' }, { scale: '1' }], 280, settle + 130)
  const stretch = [
    { d: rest, rotate: 0 },
    { d: arm(48, 9, 1), rotate: 5 },
    { d: arm(60, 10, .95), rotate: 24 },
    { d: arm(71, 11.5, .62), rotate: 38 },
    { d: arm(reach, 12, .025), rotate: angle },
  ].map(({ d, rotate }) => ({ d: path(d), transform: `rotate(${rotate}deg)` }))
  right.animate(stretch, { delay, duration: pull })
  right.animate({ opacity: [0, 0] }, { delay: delay + pull, duration: join - delay - pull })
  right.animate(stretch.reverse(), { delay: join, duration: merge })
  // Nudge inside the inverse zoom, so arms and body rise the same distance.
  for (const el of [blob, left.parentElement!.parentElement!]) {
    el.animate([
      { translate: '0 0', easing: 'ease-out' }, { translate: '3px -8px', easing: 'ease-in' },
      { translate: '0 1px', easing: 'ease-out' }, { translate: '0 0' },
    ], { duration: 360, delay: join + merge })
  }
}

function pencilArt() {
  // Origin is the graphite point. The pencil's local x axis follows (3,-4),
  // putting the centre of the grip exactly 15px up the barrel.
  const pen = document.createElementNS(ns, 'g')
  pen.classList.add('board-pen')
  pen.innerHTML = `<g><g transform="translate(9 -12)">
    <g transform="rotate(-53.130102)">
      <g class="board-pencil">
        <path d="M-15 0L-6 -4.5H23Q26 -4.5 26 -1.5V1.5Q26 4.5 23 4.5H-6Z" fill="#ffd052" stroke="#202137" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M-14 0L-6 -3.8V3.8Z" fill="#ffe3b6"/>
        <path d="M-15 0L-11 -2V2Z" fill="#202137"/>
        <path d="M18 -3.85H23Q25.35 -3.85 25.35 -1.5V1.5Q25.35 3.85 23 3.85H18Z" fill="#ff8580"/>
        <path d="M14 -4V4M18 -4V4" stroke="#202137" stroke-width="1.4"/>
        <path d="M15 -3.85H17V3.85H15Z" fill="white"/>
      </g>
    </g>
    <circle r="7.5" />
    <g class="board-sparks"></g>
  </g></g>`
  return pen
}

export function boardHand(svg: SVGSVGElement, blob: SVGSVGElement, anchor: DOMPoint,
  first: DOMPoint, last: DOMPoint, delay: number, writing: number) {
  const release = delay + pull
  const arrival = release + glide
  const start = arrival + pop
  const end = start + writing
  const back = end + spell
  const join = back + glide
  animateArms(svg, blob, anchor, delay, join)
  const pen = pencilArt()
  svg.append(pen)
  pen.animate({ opacity: [1, 1] }, { delay: release, duration: join - release })
  const pencil = pen.querySelector('.board-pencil')!
  const drop = pen.querySelector('circle')!
  const sparks = pen.querySelector('.board-sparks')!
  const travel = { duration: glide, easing: 'cubic-bezier(.32,.08,.32,1)' }
  pen.animate(flight(anchor, first, 28), { ...travel, delay: release })
  pen.animate(flight(anchor, last, -24).reverse(), { ...travel, delay: back })
  const hold = ({ x, y }: DOMPoint, delay: number, duration: number) => {
    const pose = { transform: `translate(${x}px, ${y}px)` }
    pen.animate([pose, pose], { delay, duration })
  }
  hold(first, arrival, pop)
  hold(last, end, spell)
  const round = { transform: 'scale(1)' }
  const free = { transform: 'scale(.64)' }
  const flying = [free, { transform: 'rotate(48deg) scale(1.25,.72)' }, round]
  drop.animate(flying, { delay: release, ...travel })
  drop.animate(flying.reverse(), { delay: back, ...travel })
  play(pencil, [{ transform: 'scale(0)' }, { transform: 'scale(1.19,.72)' },
    { transform: 'scale(.93,1.12)' }, round], pop, arrival)
  play(pencil, [round, { transform: 'scale(1.1,.86)' }, { transform: 'scale(0)' }], 110, end, 'forwards')
  play(drop, [round, { transform: 'scale(1.34)' }, { transform: 'scale(.88)' }, round], spell, end)
  for (const [turn, distance] of [[-56, 30], [16, 23], [78, 28], [161, 24], [228, 27]]) {
    const spark = document.createElementNS(ns, 'path')
    spark.setAttribute('d', 'M-5 0Q3 -5 3 0Q3 5 -5 0')
    sparks.append(spark)
    const ray = (x: number, s: number) => ({ transform: `rotate(${turn}deg) translateX(${x}px) scale(${s})` })
    spark.animate([ray(6, 0), ray(distance * .68, 1.2), ray(distance, 0)],
      { duration: spell - 40, delay: end + 40, fill: 'both', easing: 'ease-out' })
  }
  return { pen, start }
}
