import { useLayoutEffect, useRef } from 'react'
import { arm, arms, pose, radius, restReach } from './liquidGeometry'
import { BlobOutfit } from './BlobOutfit'
import { DEFAULT_LOOK } from '../lib/blobLook'
import { liquidArm, smooth, useMotionFrame } from './Gooey'
import { centre } from './motion'
import { cue } from './onboardingSound'

const rest = pose(0, true)
export function Masthead() {
  return (
    <div className="onb-brand">
      <svg viewBox="-506 -410 890 890" fill="currentColor" overflow="visible" aria-hidden>
        {rest.map(({ d, transform }, i) => <path key={i} d={d} transform={transform} />)}
      </svg>
      <span>alar</span>
    </div>
  )
}

const ramp = (t: number, at: number, length: number) => smooth((t - at) / length)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const landings = [
  { index: 0, side: -1, release: 2.73, land: 3.36 },
  { index: 3, side: 1, release: 2.91, land: 3.55 },
]
const beats = [[.1, 'logo-swell'], [2.43, 'logo-shine'], [3.36, 'drop-1'], [3.55, 'drop-2'], [3.93, 'blob-born']] as const

// Measure only on resize. The two SVGs share a coordinate system during
// release, so the falling drops start exactly at the tips on the small mark.
function measure(brand: HTMLElement, stage: SVGSVGElement) {
  const width = brand.offsetWidth, size = brand.firstElementChild!.clientWidth
  const box = stage.getBoundingClientRect()
  const units = 160 / box.width
  const mid = centre(box)
  const cx = brand.offsetLeft + size / 2
  const cy = brand.offsetTop + brand.offsetHeight / 2
  return {
    width, size, cy,
    scale: Math.min(4.45, innerWidth * .77 / width, innerHeight * .31 / size),
    origins: landings.map(({ index }) => {
      const { x, y, r } = arms[index]
      const k = size / 890
      // The neck extends by a quarter of its free length before it parts.
      const reach = 1 + .25 * (1 - 88 / Math.hypot(x, y))
      return {
        x: (cx - mid.x + (61 + x * reach) * k) * units,
        y: (cy - mid.y + (-35 + y * reach) * k) * units,
        r: r * k * units,
      }
    }),
  }
}

function logo(t: number, brand: HTMLElement, layout: ReturnType<typeof measure>) {
  const { width, size, scale, cy } = layout
  const rise = ramp(t, 1.73, .83)
  const word = ramp(t, .67, .68)
  const zoom = mix(scale, 1, rise)
  const x = (width - size) / 2 * zoom * (1 - ramp(t, .5, .72))
  const y = (innerHeight / 2 - cy) * (1 - rise) - 4 * Math.sin(Math.PI * ramp(t, 2.14, .42))
  brand.style.transform = `translate(${x}px,${y}px) scale(${zoom})`
  const mark = brand.firstElementChild as SVGSVGElement
  mark.style.transform = `scale(${ramp(t, .1, .51)})`
  const text = brand.lastElementChild as HTMLElement
  text.style.opacity = String(word)
  text.style.clipPath = word < 1 ? `inset(-10% ${(1 - word) * 100}% -10% -10%)` : 'none'
  text.style.transform = `translateX(${(1 - word) * -6}px)`
  const angle = -3.12 * (1 - ramp(t, .32, 1.19))
  const parts = pose((t - .17) * 1.03, t > 1.5, angle, 0, 0, index => {
    const drop = landings.find(d => d.index === index)
    if (!drop) return
    const elapsed = t - drop.release
    if (elapsed < -.23) return
    const pinch = ramp(elapsed, -.23, .23)
    return elapsed < 0
      ? { pinch: 1 - pinch, length: 1 + .25 * pinch, bud: 1 }
      : { pinch: 1, length: 1, bud: ramp(elapsed, .14, .46) }
  })
  parts.forEach(({ d, transform }, i) => {
    mark.children[i].setAttribute('d', d)
    mark.children[i].setAttribute('transform', transform)
  })
}

function bodyScale(t: number) {
  return mix(14 / radius, 1, ramp(t, 3.88, .73)) + .045 * Math.sin(Math.PI * ramp(t, 4.19, .69))
}

function fall(t: number, group: SVGGElement, { origins }: ReturnType<typeof measure>) {
  const meet = ramp(t, 3.59, .57)
  const gap = 26 * (1 - meet)
  const size = radius * bodyScale(t)
  landings.forEach(({ side, release, land }, i) => {
    const node = group.children[i]
    const from = origins[i]
    const u = Math.max(0, Math.min(1, (t - release) / (land - release)))
    const air = Math.sin(Math.PI * u)
    const squash = Math.sin(Math.PI * ramp(t, land - .025, .18))
    const bounce = Math.sin(Math.PI * ramp(t, land + .065, .23))
    const x = mix(from.x, side * gap, smooth(u)) + side * 10 * air
    const y = mix(from.y, 0, u * u) + 3 * squash - 3.4 * bounce
    const r = mix(from.r, size, smooth(u))
    const stretch = 1 + .36 * air - .23 * squash + .07 * bounce
    node.setAttribute('transform', `translate(${x} ${y}) scale(${r / stretch} ${r * stretch})`)
    node.setAttribute('visibility', t >= release ? 'visible' : 'hidden')
    node.setAttribute('fill', `color-mix(in srgb, var(--accent) ${ramp(u, 0, .48) * 100}%, black)`)
  })
  // A tangent bridge forms just before contact and thickens as the poles meet.
  const join = ramp(t, 3.735, .21)
  const neck = group.children[2]
  neck.setAttribute('transform', `translate(${-gap} 0)`)
  neck.setAttribute('d', join && gap > .05 ? liquidArm(size, 2 * gap, size, 1.57 * join, 1.57 * join, Math.min(gap * .65, 10) * join) : '')
}

function birth(t: number, body: SVGGElement, face: SVGGElement) {
  const breathe = Math.sin(Math.PI * ramp(t, 4.19, .69))
  const scale = bodyScale(t)
  const tilt = -6 * Math.sin(Math.PI * ramp(t, 4.25, .98))
  body.setAttribute('transform', `translate(0 ${-2 * breathe}) scale(${scale}) rotate(${tilt})`)
  body.setAttribute('visibility', 'visible')
  for (let i = 0; i < 2; i++) {
    const delay = i * .105
    const bud = ramp(t, 4.18 + delay, .54)
    const reach = mix(radius, restReach, bud) + 2.5 * Math.sin(Math.PI * ramp(t, 4.47 + delay, .39))
    body.children[i + 1].setAttribute('d', arm(reach))
    const lens = face.children[i]
    const draw = ramp(t, 4.48 + delay, .44)
    const rim = lens.querySelector('rect')!
    rim.setAttribute('pathLength', '1')
    rim.setAttribute('stroke-dasharray', '1')
    rim.setAttribute('stroke-dashoffset', String(1 - draw))
    rim.setAttribute('visibility', draw ? 'visible' : 'hidden')
    const open = ramp(t, 4.92, .21) - .94 * Math.sin(Math.PI * ramp(t, 5.17, .19))
    lens.children[1].setAttribute('transform', `scale(1 ${open})`)
  }
  face.lastElementChild!.setAttribute('transform', `scale(${ramp(t, 4.54, .21)} 1)`)
  face.setAttribute('transform', `translate(0 ${mix(3.6, -.75, ramp(t, 4.84, .55))})`)
}

export function Birth({ onEnd }: { onEnd: (skipped: boolean) => void }) {
  const stage = useRef<SVGSVGElement>(null)
  const face = useRef<SVGGElement>(null)
  const time = useRef(0)
  const brandRef = useRef<HTMLElement | null>(null)
  const layout = useRef<ReturnType<typeof measure>>(undefined)
  useLayoutEffect(() => {
    const brand = brandRef.current = stage.current!.closest('.onb')!.querySelector<HTMLElement>('.onb-brand')!
    const resize = () => { layout.current = measure(brand, stage.current!) }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(brand)
    observer.observe(stage.current!.closest('.onb')!)
    observer.observe(stage.current!)
    const skip = (e: Event) => {
      if (e.type === 'keydown') e.preventDefault()
      onEnd(true)
    }
    window.addEventListener('keydown', skip)
    window.addEventListener('click', skip)
    return () => {
      observer.disconnect()
      window.removeEventListener('keydown', skip)
      window.removeEventListener('click', skip)
      brand.style.removeProperty('transform')
      for (const child of brand.children) child.removeAttribute('style')
      rest.forEach(({ d, transform }, i) => {
        const path = brand.firstElementChild!.children[i]
        path.setAttribute('d', d)
        path.setAttribute('transform', transform)
      })
    }
  }, [onEnd])

  useMotionFrame((dt, calm) => {
    const t = time.current += dt * 1.35 // a touch quicker: testers read the slow logo swell as a stuck page
    if (calm || t >= 5.41) {
      onEnd(calm)
      return false
    }
    for (const [at, sound] of beats) if (t >= at && t - dt < at) cue(sound)
    const stageEl = stage.current!
    if (t < 3.56) logo(t, brandRef.current!, layout.current!)
    const drops = stageEl.children[0] as SVGGElement
    if (t >= 4.16) {
      drops.setAttribute('display', 'none')
      birth(t, stageEl.children[1] as SVGGElement, face.current!)
    } else if (t >= landings[0].release) fall(t, drops, layout.current!)
  }, null)

  return (
    <svg ref={stage} viewBox="-80 -51.2 160 102.4" fill="var(--accent)" aria-hidden>
      <g><circle r="1" visibility="hidden" /><circle r="1" visibility="hidden" /><path /></g>
      <g visibility="hidden">
        <circle r={radius} /><path transform="scale(-1 1)" /><path />
        <BlobOutfit look={DEFAULT_LOOK} faceRef={face} />
      </g>
    </svg>
  )
}
