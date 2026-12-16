import { useRef, type ReactNode } from 'react'
import { itemFor, sides } from '../lib/blobLook'
import { smooth, spring } from './Gooey'
import { fade, move, useLearnWeather, type BodyTransform } from './learnWeather'

type Pose = BodyTransform & {
  left: number; leftY: number; right: number; rightY: number
  turnX: number; reading: number
}
export type LearnScene = ReturnType<typeof useLearnScene>

// All Learn art is sampled by LiquidBlob's visible-time frame, including
// interrupted transitions. Only the sky lives outside the moving body.
export function useLearnScene(raining: boolean, tap: string, locking: boolean, reaction: ReactNode) {
  const stage = useRef<SVGGElement>(null)
  const book = useRef<SVGGElement>(null)
  const leaf = useRef<SVGGElement>(null)
  const hands = useRef<SVGGElement>(null)
  const clock = useRef({ time: 0, wet: 0, reading: 0 })
  const weather = useLearnWeather()
  const gesture = useRef({ input: '', remaining: 0, squash: spring() })

  // Keep the recoil on the actor so a tap never squeezes the clouds.
  function press(dt: number, still: boolean) {
    const g = gesture.current
    const input = locking ? 'lock' : tap
    if (input && g.input !== input) g.remaining = locking ? .08 : .11
    g.input = input
    if (still) g.remaining = 0
    const amount = g.squash(Number(g.remaining > 0), dt, 16, 25, still)
    g.remaining = Math.max(0, g.remaining - dt)
    return amount
  }

  function paint(dt: number, still: boolean, p: Pose, arms: SVGGElement, restReach: number) {
    const c = clock.current
    const wasWet = c.wet
    c.time = still ? 0 : c.time + dt
    c.wet = still ? Number(raining) : Math.min(1, Math.max(0, c.wet + (raining ? dt : -dt)))
    c.reading = still || !p.reading ? 0 : c.reading + dt
    const { time, wet, reading } = c
    if (wet !== wasWet) {
      const frame = smooth(wet / .38)
      move(stage.current!, `translate(0 ${29 * frame}) scale(${1 - .4 * frame})`)
    }

    const hold = p.reading
    const turn = smooth(((reading % 7.2) - 6.54) / .65)
    const lift = Math.sin(Math.PI * turn)
    const x = 6 * p.turnX
    const y = 34 + 2.2 * Math.sin(2.65 * reading) - lift * 2 + (1 - hold) * 12
    const tilt = 10 * p.turnX + 2 * Math.sin(2.05 * reading) - lift * 3
    const angle = tilt * Math.PI / 180
    const scale = .68 + hold * .32
    fade(book.current!, smooth((hold - .25) / .6))
    if (hold) {
      move(book.current!, `translate(${x} ${y}) rotate(${tilt}) scale(${scale})`)
      fade(leaf.current!, smooth(lift * 6))
      move(leaf.current!, `translate(0 ${-lift * 3}) scale(${Math.cos(Math.PI * turn)} ${1 + .19 * lift})`)
    }

    // Both grips use the cover's transform. Pull the left hand free before
    // extending the shaft, then keep its origin at the centre of the palm.
    sides.forEach((side, i) => {
      const left = side < 0
      const reach = left ? p.left : p.right
      const lift = left ? p.leftY : p.rightY
      const direction = Math.atan2(lift, side * reach)
      const grip = side * 29 * scale
      const extend = left ? smooth(wet / .15) : 0
      const handX = (1 - hold) * reach * Math.cos(direction) + hold * (x + grip * Math.cos(angle))
      const handY = (1 - hold) * reach * Math.sin(direction) + hold * (y + grip * Math.sin(angle))
      const hx = handX + (-61 - handX) * extend
      const hy = handY + (6 + Math.sin(2.3 * time) - handY) * extend
      const distance = Math.hypot(hx, hy)
      const neck = 1 - smooth(extend)
      move(arms.children[i], `rotate(${Math.atan2(hy, hx) * 180 / Math.PI}) scale(${distance / restReach} ${neck})`)
      move(hands.current!.children[i], `translate(${hx} ${hy}) scale(${1 - .1 * hold})`)
      if (left && (wet || wasWet)) weather.paint(time, wet, still, p, hx, hy)
    })
  }

  return {
    stage, raining, paint, press, sky: weather.sky,
    foreground: (
      <>
        <g ref={book} className="learn-book" opacity="0" stroke="#10101b" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
          <g transform="scale(1.47 1.16) translate(-24 -32)">
            {itemFor('extra', 'book').art}
            <path stroke="#b48959" strokeWidth="1.25" fill="none" strokeLinecap="round"
              d="M11 24q5 0 9 2m-9 3q5 0 9 2m-9 3 5 .6M28 26q4-2 9-2m-9 7q4-2 9-2m-9 7 6-1.5" />
            <g transform="translate(24 24)">
              <g ref={leaf} opacity="0">
                <path fill="#fffdf2" strokeWidth="1.3" d="M0 0Q7-6 17-5V15Q8 14 0 20Z" />
              </g>
            </g>
          </g>
        </g>
        {weather.umbrella}
        <g ref={hands} aria-hidden><circle r="8.6" /><circle r="8.6" /></g>
        {reaction}
      </>
    ),
  }
}
