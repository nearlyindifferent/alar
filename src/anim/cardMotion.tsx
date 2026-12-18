import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { CardStyle } from '../lib/types'
import { move, still } from './startMotion'

// The setting and pressed swatch update immediately. Change the printed
// face edge-on, without remounting the live portrait or disturbing its tilt.
export function useCardFace(value: CardStyle, card: RefObject<HTMLElement | null>) {
  const [face, setFace] = useState(value)
  const previous = useRef(value)
  const interrupted = useRef('none')
  useLayoutEffect(() => {
    if (previous.current === value) return
    previous.current = value
    const scene = card.current?.parentElement
    if (!scene || still()) {
      interrupted.current = 'none'
      setFace(value)
      return
    }
    const swatch = scene.closest('.profile-hero')?.querySelector('.card-swatch[aria-pressed=true] span')
    const pop = swatch && move(swatch, [
      { transform: 'scale(.88)' }, { transform: 'scale(1.18)', offset: .48 }, { transform: 'none' },
    ], 240, 0, 'ease-in-out')
    const edge = (angle: number) => `perspective(1400px) rotateY(${angle}deg) scale(.94)`
    let turn = move(scene, [{ transform: interrupted.current }, { transform: edge(90) }], 135, 0, 'ease-in', 'both')
    turn.onfinish = () => {
      turn.cancel()
      flushSync(() => setFace(value))
      if (still()) return
      turn = move(scene, [{ transform: edge(-90) }, { transform: 'none' }], 225, 0, 'cubic-bezier(.18,.72,.24,1)')
      scene.querySelectorAll('.card-pattern [pathLength]').forEach(line => {
        move(line, [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], 260, 15, 'ease-in-out')
      })
    }
    return () => {
      interrupted.current = turn.playState === 'running' ? getComputedStyle(scene).transform : 'none'
      turn.onfinish = null
      turn.cancel()
      pop?.cancel()
    }
  }, [value, card])
  return face
}

// One tile per print. Normalised lengths let each orbit, ring and bond
// finish in the same time regardless of its circumference.
export function CardPattern({ face }: { face: CardStyle }) {
  const id = useId()
  if (face === 'tier' || face === 'ink') return null
  const [width, height] = face === 'biology' ? [64, 64] : face === 'chemistry' ? [56, 97] : [88, 88]
  return (
    <svg className="card-pattern" aria-hidden="true">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width={width} height={height}>
          <g fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="2" strokeDasharray="1">
            {face === 'biology' && [16, 48].map(c => (
              <g key={c}>
                <circle pathLength="1" cx={c} cy={c} r="10" />
                <circle pathLength="1" cx={c} cy={c} r="2.5" fill="currentColor" fillOpacity=".16" />
              </g>
            ))}
            {face === 'chemistry' && <path pathLength="1" d="M28 0 56 16v32L28 64 0 48V16zM28 64v33" />}
            {face === 'physics' && <>
              {[0, 60, -60].map(angle => (
                <ellipse key={angle} pathLength="1" cx="44" cy="44" rx="30" ry="11" transform={`rotate(${angle} 44 44)`} />
              ))}
              <circle pathLength="1" cx="44" cy="44" r="3" fill="currentColor" fillOpacity=".16" />
            </>}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

