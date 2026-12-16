import { useRef } from 'react'
import { smooth } from './Gooey'

const { sin, cos, PI } = Math
const cloud = 'M-60 0a13 13 0 0 1 0-26q6-19 26-15a28 28 0 0 1 49-3q23-8 32 14a16 16 0 0 1 10 4 13 13 0 0 1 3 26Z'
const tipX = -7, tipY = -67
const radius = 66, height = 43
const ground = 42

// Interleave depths and landing sites so even a light shower spans the sky.
// A lane has one drop, followed by a short spray before its next pass.
const lanes = Array.from({ length: 40 }, (_, i) => {
  const far = i % 3 === 0
  const roof = !far && i % 3 === 1
  const index = Math.floor(i / 3)
  const x = roof ? ((index * 5) % 13 - 6) * 10
    : far ? (index * 71 % 193) - 101
    : index % 2 ? 66 + index * 2 : -82 - index * 2.3
  const y = roof ? height * (1 - Math.sqrt(1 - (x / radius) ** 2)) : ground
  const length = (far ? 4 : 7) + i * 17 % 5
  const speed = (far ? 110 : 218) + i * 31 % 87
  const travel = (roof ? 32 + y : 141) / speed
  return { far, roof, x, y, length, travel, seed: (i * .618) % 1 }
})

export type BodyTransform = { x: number; y: number; sx: number; sy: number; tilt: number }

export function move(node: Element, transform: string) {
  node.setAttribute('transform', transform)
}

export function fade(node: Element, opacity: number) {
  const value = String(opacity)
  if (node.getAttribute('opacity') !== value) node.setAttribute('opacity', value)
}

export function useLearnWeather() {
  const sky = useRef<SVGGElement>(null)
  const far = useRef<SVGGElement>(null)
  const near = useRef<SVGGElement>(null)
  const rain = useRef<SVGGElement>(null)
  const shaft = useRef<SVGGElement>(null)
  const canopy = useRef<SVGGElement>(null)

  function paint(t: number, wet: number, still: boolean, body: BodyTransform, handX: number, handY: number) {
    const extension = smooth((wet - .085) / .15)
    const spread = smooth((wet - .225) / .16)
    const pop = spread * (1 - smooth((wet - .385) / .095))
    const width = spread + .065 * pop
    const topX = handX + (tipX - handX) * extension
    const topY = handY + (tipY - handY) * extension
    const angle = Math.atan2(topX - handX, handY - topY) * 180 / PI
    const tilt = angle * (1 - spread) + (5 + 1.7 * sin(t * 2.3)) * spread - 4 * pop
    const length = Math.hypot(topX - handX, topY - handY)
    move(shaft.current!, `translate(${handX} ${handY}) rotate(${angle}) scale(1 ${length / 90})`)
    fade(shaft.current!, smooth(extension * 5))
    move(canopy.current!, `translate(${topX} ${topY}) rotate(${tilt}) scale(${width} ${1 - .07 * pop})`)
    fade(canopy.current!, smooth(spread * 5))

    // Wait until the sky fits below the caption on the way in and out.
    fade(sky.current!, smooth((wet - .35) / .23))
    if (wet <= .35) return
    const drift = 8 * sin(.92 * t) + body.x * .42
    move(far.current!, `translate(${3 * sin(.38 * t) + body.x * .14} ${body.y * .07})`)
    move(near.current!, `translate(${drift} ${body.y * .21})`)

    // Project points on the canopy ellipse through both rotations. Rain stays
    // in sky coordinates even as the umbrella rises with a celebratory hop.
    const a = tilt * PI / 180, b = body.tilt * PI / 180
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b)
    const drops = rain.current!.children
    lanes.forEach(({ far, roof, x, y, travel, seed }, i) => {
      const lane = drops[i]
      const density = still ? Number(i < 8) : smooth((wet - .25 - .52 * seed) / .22)
      if (!density) {
        fade(lane, 0)
        return
      }
      let endX = x, endY = y
      if (roof) {
        const dx = (topX + x * width * ca - y * sa) * body.sx
        const dy = (topY + x * width * sa + y * ca) * body.sy
        endX = body.x + dx * cb - dy * sb
        endY = body.y + dx * sb + dy * cb
      }
      const duration = travel + (far ? .06 : .13)
      const elapsed = still ? (.18 + seed * .62) * travel : (t + seed * duration) % duration
      const fall = Math.min(1, elapsed / travel)
      const splash = (elapsed - travel) / .13
      const remaining = (1 - fall) * (endY + 99)
      const wind = remaining * .17 + drift * (1 - fall) * .38
      const spray = splash > 0 && !far
      const size = spray ? .55 + 1.05 * smooth(splash) : 1
      fade(lane, density * (splash > 0 ? (far ? 0 : 1 - smooth(splash)) : smooth(fall * 6)))
      move(lane, `translate(${endX + wind} ${endY - remaining}) scale(${size})`)
      if (!far) {
        fade(lane.children[0], Number(!spray))
        fade(lane.children[1], Number(spray))
      }
    })
  }

  return {
    paint,
    sky: (
      <g ref={sky} opacity="0" aria-hidden>
        <g ref={far} fill="#cbd9ec">
          <path d={cloud} transform="translate(-53 -104) scale(.81 .55)" />
          <path d={cloud} transform="translate(53 -109) scale(.82 .55)" />
        </g>
        <path d="M-114 43h38m-28 5h17m142-5h48m-38 5h21" fill="none" stroke="#accff0" strokeWidth="2.2" strokeLinecap="round" />
        <g ref={rain} fill="none" strokeLinecap="round">
          {lanes.map(({ far, length }, i) => (
            <g key={i} stroke={far ? '#9dbfe8' : '#488ee1'} strokeWidth={far ? 1.6 : 2.5}>
              <path d={`M0 0l${length * .17} ${-length}`} />
              {!far && <path opacity="0" d="M-2-2l-2-2M2-2l2-3" strokeWidth="2" />}
            </g>
          ))}
        </g>
        <g ref={near} fill="#8396b6">
          <path d={cloud} transform="translate(-3 -97) scale(1.12 .83)" />
          <path d="M-74-97a10 10 0 1 1 5-19l9 19Zm135 0 2-20a11 11 0 1 1 8 20Z" />
        </g>
      </g>
    ),
    umbrella: (
      <g fill="none" stroke="#161729" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <g ref={shaft} className="learn-shaft" opacity="0">
          <path d="M0-90V11a6 6 0 0 0 12 0" />
          <path stroke="#ffb324" strokeWidth="4" d="M0 7v4a6 6 0 0 0 12 0" />
        </g>
        <g ref={canopy} className="learn-canopy" opacity="0">
          <path d="M0 2V-6" />
          <path fill="#ffbc26" d="M-66 43A66 43 0 0 1 66 43Q49 33 33 43Q16 33 0 43Q-16 33-33 43Q-49 33-66 43Z" />
          <path fill="#fff2c2" strokeWidth="2.3" d="M-33 43Q-26 4 0 0Q26 4 33 43Q16 33 0 43Q-16 33-33 43Z" />
          <path d="M0 1V42" strokeWidth="2" />
        </g>
      </g>
    ),
  }
}
