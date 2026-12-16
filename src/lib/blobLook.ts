import { createElement as svg, type ReactNode } from 'react'

export interface BlobLook {
  eyes: string
  glasses: string
  hair: string
  hat: string
  extra: string
}

export const DEFAULT_LOOK: BlobLook = { eyes: 'default', glasses: 'default', hair: 'none', hat: 'none', extra: 'none' }
export const halfBridge = 3.6
export const halfLens = 9.75
export const sides = [-1, 1]

const ink = '#10101b', gold = '#ffcc37', coral = '#ff524a', mint = '#45ddba'
const purple = '#8854ef', cream = '#fff6dd', hair = '#44283a'
const path = (d: string, fill = 'none', stroke?: string, strokeWidth?: number) =>
  svg('path', { d, fill, stroke, strokeWidth })
const dot = (cx: number, cy: number, r: number, fill: string, stroke?: string) =>
  svg('circle', { cx, cy, r, fill, stroke })
const group = (...layers: ReactNode[]) => svg('g', null, ...layers)

export type Cosmetic = {
  id: string
  label: string
  art: ReactNode
  // Glasses can have different lenses and a separate bridge.
  right?: ReactNode
  bridge?: ReactNode
}
const none = { id: 'none', label: 'None', art: null }
const bridge = path(`M${-halfBridge} 0H${halfBridge}`)
const cinema = (colour: string) => group(
  svg('rect', { x: -10, y: -10, width: 20, height: 20, rx: 3, fill: colour }),
  path('M-9 -7V-9H9V-7', 'none', cream, 2),
)

// Eye and frame art is centred on one lens. The right side is mirrored by
// default. All other pieces share the original body coordinates (radius 34.3).
export const COSMETICS: Record<keyof BlobLook, Cosmetic[]> = {
  eyes: [
    { id: 'default', label: 'Classic', art: path('M-4.85 1.1C-2.65 -1.65 -1.65 -3.25 0 -3.25S2.65 -1.65 4.85 1.1') },
    { id: 'sparkle', label: 'Sparkle', art: group(
      path('M0 -9Q1 -2 7 0Q1 2 0 9Q-1 2 -7 0Q-1 -2 0 -9', 'white', 'none'),
      dot(-4.6, -5.5, 1.65, 'white', 'none'),
    ) },
    { id: 'sleepy', label: 'Sleepy', art: group(
      path('M-5 -1Q0 4 5 -1'), path('M-5 -6H0', 'none', 'white', 2),
    ) },
    { id: 'determined', label: 'Determined', art: group(
      path('M-5 -5L5 -1'), dot(.6, 3, 2.7, 'white', 'none'),
    ) },
    { id: 'star', label: 'Star', art: path('M0 -7.7L2.1 -2.6 7.1 -2 3.4 1.7 4.5 7 0 4.3 -4.5 7 -3.4 1.7 -7.1 -2 -2.1 -2.6Z', 'white', 'none') },
    { id: 'happy', label: 'Happy arcs', art: path('M-5 3C-5 -6.5 5 -6.5 5 3') },
  ],
  glasses: [
    { id: 'default', label: 'Round', art: svg('rect', { x: -halfLens, y: -13.8, width: 2 * halfLens, height: 27.6, rx: 6.5 }), bridge },
    none,
    { id: 'square', label: 'Square', art: svg('rect', { x: -10.5, y: -10.5, width: 21, height: 21, rx: 2 }), bridge },
    { id: 'aviator', label: 'Aviator', art: path('M-11 -6Q-11 -11 -4 -11H6Q12 -11 10 -3C8 12 -11 19 -11 4Z'),
      bridge: path('M-5 -5Q0 -8 5 -5M-8 -11H8') },
    { id: 'star', label: 'Star', art: path('M0 -15L5 -7 14 -5 8 2 9 13 0 8 -9 13 -8 2 -14 -5 -5 -7Z', 'none', gold),
      bridge: path('M-5 1H5', 'none', gold) },
    { id: 'heart', label: 'Heart', art: path('M0 13C-3 10 -14 2 -12 -6Q-9 -16 0 -9Q9 -16 12 -6C14 2 3 10 0 13Z', 'none', '#ff81ae'),
      bridge: path('M-3 -1H3', 'none', '#ff81ae') },
    { id: 'visor', label: 'Visor', art: null, bridge: group(
      path('M-20 -10H20Q27 -10 26 -3L25 4Q24 10 18 10H-18Q-24 10 -25 4L-26 -3Q-27 -10 -20 -10Z', ink),
      path('M-19 0H19', 'none', mint, 4),
    ) },
    { id: 'monocle', label: 'Monocle', art: null, right: group(
      dot(0, 0, 11, 'none', gold), path('M9 7Q17 22 0 25', 'none', gold, 2),
    ) },
    { id: 'cinema', label: '3D cinema', art: cinema('#ec3146'), right: cinema('#009ddb'),
      bridge: path('M-4 0H4', 'none', cream, 5) },
  ],
  hair: [
    none,
    { id: 'tuft', label: 'Tuft', art: path('M-14 -29Q-14 -38 -22 -43Q-8 -45 -4 -37Q-3 -47 10 -50Q5 -43 6 -38Q14 -43 20 -39L12 -29Q0 -25 -14 -29Z', hair) },
    { id: 'curly', label: 'Curly top', art: group(
      path('M-26 -18C-37 -19 -36 -34 -26 -34Q-25 -45 -14 -42C-9 -53 6 -51 9 -43Q21 -48 25 -36C39 -34 34 -17 25 -19Q17 -17 14 -25Q5 -19 0 -26Q-9 -19 -15 -26Q-19 -18 -26 -18Z', hair),
      path('M-27 -33Q-17 -35 -19 -29M-6 -40Q2 -44 4 -36M15 -31Q15 -38 22 -36'),
    ) },
    { id: 'spiky', label: 'Spiky', art: path('M-28 -18L-32 -38 -20 -33 -20 -47 -9 -38 0 -53 6 -39 21 -48 19 -34 32 -38 27 -18 17 -27 7 -22 1 -29 -12 -23 -16 -28Z', hair) },
    { id: 'swoosh', label: 'Swoosh', art: group(
      path('M-30 -15Q-32 -40 -9 -40C5 -41 19 -34 29 -48Q34 -28 13 -25Q3 -23 -6 -29Q-21 -21 -30 -15Z', hair),
      path('M-9 -34Q11 -28 21 -36'),
    ) },
    { id: 'bun', label: 'Bun', art: group(
      dot(7, -46, 12, hair), path('M-6 -35Q3 -41 17 -35L15 -30H-6Z', coral),
      path('M-24 -24Q-7 -45 24 -24Q14 -22 6 -28Q-5 -21 -24 -24Z', hair),
    ) },
  ],
  hat: [
    none,
    { id: 'beanie', label: 'Beanie', art: group(
      dot(0, -53, 7, gold), path('M-27 -28C-23 -59 22 -59 27 -28Z', coral),
      path('M-28 -20Q-34 -21 -29 -31Q0 -39 29 -31Q34 -21 28 -20Q0 -28 -28 -20Z', coral),
      path('M-16 -28L-17 -23M-7 -29V-25M2 -30V-25'), path('M11 -33L20 -32 19 -24 10 -25Z', cream),
    ) },
    { id: 'cap', label: 'Cap', art: group(
      path('M-29 -22C-29 -56 21 -58 26 -28L17 -23Q-6 -30 -29 -22Z', mint),
      path('M-4 -26Q35 -33 40 -21Q42 -16 27 -18L9 -22Z', gold),
      path('M-10 -46Q-18 -40 -17 -26'), dot(-7, -47, 3, mint), dot(4, -36, 4, cream),
    ) },
    { id: 'graduation', label: 'Graduation cap', art: group(
      path('M-23 -41V-22Q0 -30 23 -22V-41Z', '#313055'),
      path('M-38 -41L0 -55 38 -41 0 -28Z', ink),
      path('M0 -42L32 -37V-19', 'none', gold, 3), path('M32 -23L28 -12H36Z', gold, 'none'),
    ) },
    { id: 'crown', label: 'Crown', art: group(
      path('M-22 -23L-29 -49 -12 -37 0 -55 12 -37 29 -49 22 -23Q0 -28 -22 -23Z', gold),
      path('M0 -43L5 -36 0 -30 -5 -36Z', coral), dot(-16, -31, 2.6, ink), dot(16, -31, 2.6, ink),
    ) },
    { id: 'wizard', label: 'Wizard hat', art: group(
      path('M-23 -29Q-15 -64 10 -63L29 -54 12 -51 23 -28Z', purple),
      path('M-21 -37L19 -39 22 -30 -24 -28Z', gold),
      path('M-35 -24C-36 -36 36 -36 35 -24Q35 -19 25 -21Q0 -26 -25 -21Q-35 -19 -35 -24Z', purple),
      path('M0 -56L2 -51 7 -49 2 -47 0 -42 -2 -47 -7 -49 -2 -51Z', cream, 'none'),
    ) },
    { id: 'beret', label: 'Beret', art: group(
      path('M-6 -42L-10 -50', 'none', ink, 5), path('M-25 -30L-24 -23 26 -26 24 -37Z', ink),
      path('M-24 -27C-49 -28 -32 -48 -7 -46Q22 -46 29 -32Q10 -34 -24 -27Z', coral),
    ) },
    { id: 'party', label: 'Party hat', art: group(
      path('M-16 -29L-7 -61 16 -31Q0 -26 -16 -29Z', '#ff80b2'),
      path('M-10 -47L-1 -50 -4 -54 -9 -52ZM-14 -34L8 -41 5 -45 -12 -40Z', gold, 'none'),
      dot(-7, -60, 6, mint),
    ) },
  ],
  extra: [
    none,
    { id: 'headphones', label: 'Headphones', art: group(
      path('M-36 0C-37 -53 37 -53 36 0', 'none', ink, 5),
      ...[-1, 1].map(side => svg('g', { transform: `scale(${side} 1)` },
        path('M31 -10Q43 -13 43 1T31 13Z', purple),
        svg('rect', { x: 28, y: -12, width: 9, height: 27, rx: 4, fill: gold }))),
    ) },
    { id: 'bow', label: 'Bow tie', art: group(
      path('M0 29C-21 16 -20 19 -20 31S-19 44 0 33C19 44 20 43 20 31S21 16 0 29Z', coral), dot(0, 31, 5, gold),
    ) },
    { id: 'scarf', label: 'Scarf', art: group(
      path('M10 31L16 49 31 44 22 28Z', coral), path('M15 43L27 39', 'none', gold, 4),
      path('M-25 19Q0 27 25 19Q34 23 26 32Q0 40 -26 32Q-34 22 -25 19Z', coral),
      path('M-15 23L-17 33M-6 25L-7 34', 'none', gold, 4),
    ) },
    { id: 'pencil', label: 'Pencil', art: group(
      path('M27 10L27 -2 40 -32 49 -28 36 2Z', gold),
      path('M27 10V-2L36 2Z', cream), path('M37 -25L40 -32 49 -28 46 -21Z', coral),
    ) },
    { id: 'book', label: 'Tiny book', art: group(
      path('M4 23Q15 20 24 27Q34 20 44 23V45Q33 43 24 48Q15 43 4 45Z', mint),
      path('M7 19Q17 18 24 24Q31 18 41 19V39Q32 38 24 44Q16 38 7 39Z', cream), path('M24 25V43'),
    ) },
  ],
}

export function itemFor(slot: keyof BlobLook, id: string) {
  return COSMETICS[slot].find(item => item.id === id) ?? COSMETICS[slot][0]
}
