import { smooth } from './Gooey'

export const pinchAt = 2.5
export const releaseAt = pinchAt + .32
export const mergeDuration = .44
// The first two points (0 and 3) take over from the arm tips at release.
export const orbits = [
  { rx: 65, ry: 50, radius: 8.6, delay: 0 },
  { rx: 58, ry: 54, radius: 6.5, delay: .12 },
  { rx: 68, ry: 48, radius: 7, delay: .54 },
  { rx: 65, ry: 50, radius: 8.6, delay: 0 },
  { rx: 60, ry: 54, radius: 6.5, delay: .31 },
  { rx: 67, ry: 49, radius: 6, delay: .76 },
]

export function thoughtPoints(elapsed: number, returnTime = 0) {
  // Carry the angular momentum into the return, even if interrupted mid-burst.
  const t = elapsed + returnTime * (1 - returnTime / (2 * mergeDuration))
  const phase = 2.15 * t + 2.25 * (1 - Math.exp(-2.4 * t))
  const launch = smooth(elapsed / .35)
  return orbits.map(({ rx, ry, radius, delay }, i) => {
    const born = delay ? smooth((elapsed - delay) / .28) : 1
    const back = smooth((returnTime - delay * .1) / .36)
    const angle = phase + i * Math.PI / 3 + .17 * launch * Math.sin(t * 2 + i * 2)
    const reach = born * (1 - back)
    return {
      x: Math.cos(angle) * (30 + (30 + (rx - 60) * launch) * reach),
      y: Math.sin(angle) * (30 + (ry - 30) * reach),
      r: radius * born * (1 - smooth((back - .65) / .35)),
    }
  })
}

// Lines sit behind the body. Connect adjacent visible points in angular order.
export function paintThought(group: SVGGElement, elapsed: number, returnTime: number) {
  const points = thoughtPoints(elapsed, returnTime)
  const [links, balls] = group.children
  let d = ''
  points.forEach(({ x, y, r }, i) => {
    balls.children[i].setAttribute('transform', `translate(${x} ${y}) scale(${r})`)
    const next = points[(i + 1) % points.length]
    if (r > 1 && next.r > 1) d += `M${x} ${y}L${next.x} ${next.y}`
  })
  links.setAttribute('d', d)
}
