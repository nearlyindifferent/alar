import { liquidArm, smooth } from './Gooey'

// Neutral dimensions from the two brand drawings. The opening and the
// interactive components use the same curves, projection and arm lengths.
export const radius = 34.3
export const restReach = 52.4

// Distances are in tenths of a pixel in the original Procreate drawing.
// Below 44 the dot flows into the body. Above 54 the neck pinches to a
// thread before release. The free drop rounds out as it takes up the neck.
export function arm(reach: number) {
  if (reach <= radius) return ''
  if (reach >= 60) {
    const r = 8.6 + .65 * smooth((reach - 60) / 3)
    return `M${reach - r} 0a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`
  }
  const extension = Math.min(1, (reach - radius) / 18.1)
  const pinch = 1 - smooth((reach - 54) / 6)
  const r = 8.6 * extension * (1.85 - .85 * extension)
  return liquidArm(radius, reach, r, .36 * Math.sqrt(extension) * pinch,
    (.56 + .6 * (1 - extension)) * pinch, 5.6 * extension * pinch)
}

// Tip coordinates relative to the hub in logo-mark.png, clockwise from
// the large upper-left drop. The necks are intentionally different widths.
export const arms = [
  { x: -353, y: -216, r: 105, base: .64, tip: .83, handle: 60, delay: 0, depth: 1 },
  { x: 262, y: -224, r: 69, base: .59, tip: .76, handle: 53, delay: .17, depth: .45 },
  { x: 201, y: 155, r: 41, base: .45, tip: .7, handle: 33, delay: .39, depth: -.6 },
  { x: 8, y: 310, r: 75, base: .43, tip: .72, handle: 36, delay: .08, depth: .75 },
  { x: -240, y: 163, r: 45, base: .48, tip: .74, handle: 38, delay: .29, depth: -.4 },
]

function growthAt(time: number, delay: number) {
  const t = Math.max(0, time - delay)
  // Settle after a little overshoot, then draw the tips back in reverse order.
  const out = 1 - Math.exp(-6.5 * t) * (Math.cos(8 * t) + 6.5 / 8 * Math.sin(8 * t))
  return out * (1 - smooth((t - 3.6 + 2 * delay) / .86))
}

// Rodrigues rotation about an axis through the hub. Positive z faces the viewer.
function rotation(ax: number, ay: number, az: number, angle: number) {
  const length = Math.hypot(ax, ay, az) || 1
  const a = ax / length, b = ay / length, c = az / length
  const cos = Math.cos(angle), sin = Math.sin(angle)
  return ({ x, y, z }: { x: number; y: number; z: number }) => {
    const along = (a * x + b * y + c * z) * (1 - cos)
    return {
      x: x * cos + (b * z - c * y) * sin + a * along,
      y: y * cos + (c * x - a * z) * sin + b * along,
      z: z * cos + (a * y - b * x) * sin + c * along,
    }
  }
}

export function pose(time: number, full: boolean, angle = 0, dx = 0, dy = 0,
  release?: (index: number) => { pinch: number; length: number; bud: number } | undefined) {
  const pressure = full ? 0 : 1 - smooth(time / .57) + smooth((time - 3.65) / .94)
  const core = 88 + 24 * pressure
  const spin = rotation(-.45, .92, .44, angle)
  const tilt = rotation(-dy, dx, 0, Math.hypot(dx, dy))
  const focal = 1550
  const parts = arms.map((arm, index) => {
    // Unproject the artwork first so the neutral perspective matches it exactly.
    const depth = arm.depth * 145
    const plane = 1 - depth / focal
    const { x, y, z } = tilt(spin({ x: arm.x * plane, y: arm.y * plane, z: depth }))
    const perspective = 1 / (1 - z / focal)
    const scale = plane * perspective
    const split = release?.(index)
    const neck = split?.pinch ?? 1
    const growth = split?.bud ?? (full ? 1 : growthAt(time, arm.delay))
    const reach = Math.hypot(x, y) * perspective
    const distance = core + (reach - core) * growth * (split?.length ?? 1)
    const radius = arm.r * scale * growth * (1.6 - .6 * growth)
    // Widen the join and shorten its tangents as a projected tip meets the hub.
    const merge = smooth((88 + arm.r * scale + 85 - reach) / 120)
    const handle = arm.handle * scale * growth * (1 - .65 * merge)
    return {
      z, transform: `rotate(${Math.atan2(y, x) * 180 / Math.PI})`,
      d: growth <= 0 ? '' : liquidArm(core, distance, radius,
        (arm.base + .48 * merge) * Math.sqrt(growth) * neck, (arm.tip + .38 * merge) * neck, handle * neck),
    }
  })
  // Paint into fixed SVG slots, back to front, including the hub at z = 0.
  const arc = `A${core} ${core} 0 1 0`
  parts.push({ z: 0, transform: '', d: `M-${core} 0 ${arc} ${core} 0 ${arc} -${core} 0Z` })
  return parts.sort((a, b) => a.z - b.z)
}
