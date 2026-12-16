import { smooth } from './Gooey'
import { mergeDuration, orbits, thoughtPoints } from './thought'

export type TipStyle = 'classic' | 'rings' | 'orbit' | 'sparks' | 'comet' | 'blackhole'
type Style = Exclude<TipStyle, 'classic'>
type Drop = { x: number; y: number; r: number }
const { cos, sin, PI } = Math
const accent = 'var(--accent, #1737E0)'

export function tipShapes(style: Style, compact: boolean) {
  return <>
    <g>{orbits.map((_, i) => {
      if (style === 'rings') return <circle key={i} r=".85" fill="none" stroke={accent} strokeWidth=".4" />
      if (style === 'sparks') return <path key={i} d="M0 -1.4 Q.14 -.14 1.2 0 Q.14 .14 0 1.4 Q-.14 .14 -1.2 0 Q-.14 -.14 0 -1.4Z" />
      return <circle key={i} r="1" />
    })}</g>
    {style === 'rings' && <path fill="none" stroke={accent} strokeWidth={compact ? 2.8 : 1.6} />}
    {style === 'orbit' && <ellipse rx="69" ry="45" fill="none" stroke={accent} strokeWidth={compact ? 3 : 1.5} />}
    {style === 'comet' && <path />}
    {style === 'blackhole' && <>
      <path />
      <g stroke={accent} strokeLinecap="round" strokeLinejoin="round">
        {/* The far side bends up over the disc, the near side crosses it. */}
        <path fill="none" strokeWidth="2.2" />
        <circle r="18" fill="black" strokeWidth="2" />
        <circle r="16.8" fill="none" stroke="white" strokeWidth=".9" />
        <path strokeWidth="1.2" />
      </g>
    </>}
  </>
}

// Sample the same orbit a little earlier to bend the tail through the turn.
function tail(head: Drop, middle: Drop, end: Drop) {
  const dx = head.x - middle.x, dy = head.y - middle.y
  const k = head.r * .86 / (Math.hypot(dx, dy) || 1)
  const x = -dy * k, y = dx * k
  return `M${head.x + x} ${head.y + y} Q${middle.x + x} ${middle.y + y} ${end.x} ${end.y}
    Q${middle.x - x} ${middle.y - y} ${head.x - x} ${head.y - y}Z`
}

const holeX = 76, holeY = -10

// One continuous stream. Peel off the body, cross the top on a tangent,
// then tighten and accelerate the spiral until the disc covers the drop.
function infall(u: number): Drop {
  if (u < .48) {
    const a = .48 + (1.5 * PI - .48) * u / .48
    const out = smooth(u / .09)
    return { x: (29 + 30 * out) * cos(a), y: (29 + 23 * out) * sin(a), r: out }
  }
  if (u < .62) return { x: holeX * (u - .48) / .14, y: -52, r: 1 }
  const v = Math.min(1, (u - .62) / .29)
  const a = 3.7 * v + 5.5 * v * v
  const d = 42 - 31 * v ** 1.4
  return { x: holeX + d * sin(a), y: holeY - d * cos(a), r: 1 - .75 * v * v }
}

function blackHole(trails: Element, points: Drop[], elapsed: number, back: number) {
  const hole = trails.nextElementSibling!
  const form = smooth((elapsed - .3) / .6)
  const eject = smooth(back / .14)
  const t = elapsed + back
  const tilt = -16 + 13 * sin(t * 1.5)
  const h = 5 + 2.7 * sin(t * 2.2)
  hole.setAttribute('transform', `translate(${holeX} ${holeY}) rotate(${tilt}) scale(${form * (1 - eject)})`)
  hole.firstElementChild!.setAttribute('d', `M-35 0 C-35 ${-h} -25 0 -19 -11
    A22 22 0 0 1 19 -11 C25 0 35 ${-h} 35 0`)
  hole.lastElementChild!.setAttribute('d', `M-35 0A35 ${h + 1.4} 0 0 0 35 0A35 ${h - 1.3} 0 0 1 -35 0`)

  // Keep the ejected drops full until they meet the regrowing arms.
  const released = back ? thoughtPoints(elapsed) : points
  let streaks = ''
  points.forEach((p, i) => {
    const u = (elapsed / 4.6 + [0, 1, 3, 2, 4, 5][i] / 6) % 1
    const flow = infall(u)
    if (u > .62 && u < .96 && form === 1 && !back) {
      const r = p.r * flow.r * .66 * smooth((u - .62) / .08)
      streaks += tail({ ...flow, r }, infall(u - .018), infall(u - .036))
    }
    // Gather each drop from its current position, even mid-spiral.
    const side = i % 2 ? -1 : 1
    const home = smooth((back - .03 * (i % 3)) / .37)
    const arc = sin(PI * home) * (44 + i * 2 - .5 * Math.abs(flow.y))
    const x = flow.x + (side * 36 - flow.x) * home
    const y = flow.y * (1 - home) + (flow.y > 0 ? arc : -arc)
    p.x += (x - p.x) * form
    p.y += (y - p.y) * form
    const r = released[i].r * (flow.r + (1 - flow.r) * eject) * (1 - smooth((back - .36) / .08))
    p.r += (r - p.r) * form
  })
  trails.setAttribute('d', streaks)
}

export function paintTips(group: SVGGElement, style: Style, elapsed: number, back: number) {
  const [drops, detail] = group.children
  const points = thoughtPoints(elapsed, back)
  const t = elapsed + back
  const spread = smooth(elapsed / .5) * (1 - smooth(back / mergeDuration))
  if (style === 'blackhole') blackHole(detail, points, elapsed, back)
  if (style === 'orbit') {
    const angle = .52 * sin(t * .93)
    detail.setAttribute('transform', `rotate(${angle * 180 / PI})`)
    detail.setAttribute('opacity', String(.35 * spread))
    points.forEach((p, i) => {
      const a = Math.atan2(p.y / orbits[i].ry, p.x / orbits[i].rx)
      const x = 69 * cos(a), y = 45 * sin(a)
      p.x += (x * cos(angle) - y * sin(angle) - p.x) * spread
      p.y += (y * cos(angle) + x * sin(angle) - p.y) * spread
      p.r *= 1 + .22 * sin(a) * spread
    })
  }
  if (style === 'comet') {
    const lag = .14 * spread
    const mid = thoughtPoints(elapsed - lag, back)
    const end = thoughtPoints(elapsed - 2 * lag, back)
    detail.setAttribute('d', points.map((p, i) => tail(p, mid[i], end[i])).join(''))
  }
  let links = ''
  points.forEach(({ x, y, r }, i) => {
    let turn = 0
    if (style === 'sparks') {
      const beat = t * 4.6 + i * 2.4
      turn = 18 * sin(beat / 2)
      r *= 1.04 + .26 * cos(beat)
    }
    if (style === 'rings') {
      // Stop at the rims so the holes stay transparent on any background.
      const next = points[(i + 1) % points.length]
      const dx = next.x - x, dy = next.y - y
      const d = Math.hypot(dx, dy)
      if (r > 1 && next.r > 1 && d > r + next.r) {
        links += `M${x + dx * r / d} ${y + dy * r / d}L${next.x - dx * next.r / d} ${next.y - dy * next.r / d}`
      }
    }
    drops.children[i].setAttribute('transform', `translate(${x} ${y}) rotate(${turn}) scale(${r})`)
  })
  if (style === 'rings') detail.setAttribute('d', links)
}
