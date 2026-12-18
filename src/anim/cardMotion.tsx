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

// Living prints: every card has its own slow motion behind Blob, in the print colour only.
// Bronze ripples out from Blob, silver glides, gold turns a sunburst, special twinkles,
// and the subject prints float their own things: cells rise, molecules turn, electrons orbit.
const SPARKS: [number, number, number][] = [[14, 20, 3.2], [86, 14, 2.4], [8, 62, 2], [30, 46, 1.6], [92, 50, 2.8], [70, 8, 1.8], [52, 26, 1.4], [20, 92, 2.2]]
const GLIDE: [number, number, number][] = [[-6, 22, 7], [8, 14, 10], [22, 30, 8.5], [36, 18, 6.5], [50, 26, 9.5], [64, 12, 7.5], [78, 34, 11], [92, 20, 8], [106, 16, 9]]
const CELLS: [number, number, number][] = [[14, 7, 19], [34, 4.5, 15], [52, 9, 23], [72, 5.5, 17], [90, 7.5, 21], [24, 3.5, 13]]
const MOLECULES: [number, number, number][] = [[20, 26, 9], [80, 20, 7], [14, 80, 7.5], [62, 52, 11], [88, 92, 6]]
const ATOMS: [number, number, number][] = [[24, 34, 17], [78, 72, 21], [86, 16, 9]]
const star = (s: number) => `M0 ${-s}Q0 0 ${s} 0Q0 0 0 ${s}Q0 0 ${-s} 0Q0 0 0 ${-s}Z`
const hex = (r: number) => Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 3 * i - Math.PI / 2
  return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
}).join('') + 'Z'

export function CardAmbient({ face, tier }: { face: CardStyle; tier: 'bronze' | 'silver' | 'gold' | 'special' }) {
  if (face === 'ink') return null // high contrast stays still
  const kind = face === 'tier' ? tier : face
  const rays = (cx: number, cy: number, n: number) => (
    <g className="amb-rays" style={{ transformOrigin: `${cx}px ${cy}px` }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * 2 / n) * i, w = Math.PI / n / 1.6, R = 160
        return <path key={i} d={`M${cx} ${cy}L${cx + R * Math.cos(a - w)} ${cy + R * Math.sin(a - w)}L${cx + R * Math.cos(a + w)} ${cy + R * Math.sin(a + w)}Z`} />
      })}
    </g>
  )
  const sparks = SPARKS.map(([x, y, s], i) => (
    <g key={i} transform={`translate(${x} ${y})`}><path className="amb-spark" d={star(s)} style={{ animationDelay: `${-i * .7}s` }} /></g>
  ))
  return (
    <svg className={`card-ambient amb-${kind}`} viewBox="0 0 100 108" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {kind === 'bronze' && <>
        {[0, 1, 2, 3].map(i => <circle key={i} className="amb-ripple" cx="60" cy="80" r="62" style={{ animationDelay: `${-i * 1.75}s` }} />)}
        {sparks.slice(0, 4)}
      </>}
      {kind === 'silver' && <g transform="rotate(-30 50 54)">
        {GLIDE.map(([y, len, dur], i) => (
          <rect key={i} className="amb-glide" x={-40} y={y} width={len} height={2.6} rx={1.3} style={{ animationDuration: `${dur}s`, animationDelay: `${-i * 1.9}s` }} />
        ))}
      </g>}
      {kind === 'gold' && <>{rays(60, 74, 14)}{sparks.slice(0, 5)}</>}
      {kind === 'special' && <>{rays(47, 30, 18)}{sparks}</>}
      {kind === 'biology' && CELLS.map(([x, r, dur], i) => (
        <g key={i} transform={`translate(${x} 0)`}>
          <g className="amb-rise" style={{ animationDuration: `${dur}s`, animationDelay: `${-i * 3.1}s` }}>
            <g className="amb-sway" style={{ animationDelay: `${-i * .9}s` }}>
              <circle r={r} /><circle r={r * .32} className="amb-dot" />
            </g>
          </g>
        </g>
      ))}
      {kind === 'chemistry' && MOLECULES.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="amb-bob" style={{ animationDelay: `${-i * 1.3}s` }}>
            <g className="amb-turn" style={{ animationDuration: `${26 + i * 5}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
              <path d={hex(r)} /><path d={`M0 ${-r}L0 ${-r * 1.7}`} /><circle cy={-r * 1.9} r={r * .2} className="amb-dot" />
            </g>
          </g>
        </g>
      ))}
      {kind === 'physics' && ATOMS.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`} className="amb-bob" style={{ animationDelay: `${-i * 1.7}s` }}>
          {[0, 60, 120].map((a, j) => {
            const orbit = `M${-r} 0a${r} ${r * .36} 0 1 0 ${2 * r} 0a${r} ${r * .36} 0 1 0 ${-2 * r} 0`
            return (
              <g key={a} transform={`rotate(${a})`}>
                <path d={orbit} />
                <circle r={Math.max(1, r * .08)} className="amb-dot">
                  <animateMotion dur={`${2.6 + j * .7 + i * .5}s`} repeatCount="indefinite" path={orbit} begin={`${-j * .9}s`} />
                </circle>
              </g>
            )
          })}
          <circle r={r * .14} className="amb-dot" />
        </g>
      ))}
    </svg>
  )
}
