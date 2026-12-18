// Removed 19 Dec: the moving card backgrounds covered the card (Areeb). Was in src/anim/cardMotion.tsx and card.css.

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

/* CSS

/* Living prints (CardAmbient): slow motion behind Blob, print colour only, flat. */
.card-ambient {
  position: absolute; inset: 0; width: 100%; height: 100%;
  pointer-events: none; overflow: hidden;
  clip-path: inset(0 round 22px 22px 0 0);
  color: var(--print);
  fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round;
  transform-origin: 60% 70%;
}
.tier-special .card-ambient { transform: translateZ(1px); }
.card-ambient .amb-dot, .card-ambient .amb-spark, .card-ambient .amb-glide, .card-ambient .amb-rays path { fill: currentColor; stroke: none; }
.amb-bronze .amb-ripple { opacity: 0; stroke-width: 2.2; transform-box: fill-box; transform-origin: center; animation: amb-ripple 7s cubic-bezier(.2, .6, .35, 1) infinite; }
.amb-spark { opacity: 0; transform-box: fill-box; transform-origin: center; animation: amb-spark 5.6s ease-in-out infinite; }
.amb-silver .amb-glide { opacity: .24; animation: amb-glide 8s linear infinite; }
.amb-rays { animation: amb-turn 70s linear infinite; }
.amb-gold .amb-rays path { opacity: .1; }
.amb-special .amb-rays path { opacity: .07; }
.amb-special .amb-spark { color: var(--print); }
.amb-biology, .amb-chemistry, .amb-physics { opacity: .3; stroke-width: 1.3; }
.amb-rise { animation: amb-rise 18s linear infinite; }
.amb-sway { animation: amb-sway 3.6s ease-in-out infinite alternate; }
.amb-bob { animation: amb-bob 6s ease-in-out infinite alternate; }
.amb-turn { transform-box: fill-box; transform-origin: center; animation: amb-turn 30s linear infinite; }
.player-card-stage:has(.player-card-art[data-cheer=true]) .card-ambient { animation: amb-cheer .9s cubic-bezier(0.2, 1.15, 0.3, 1); }

@keyframes amb-ripple {
  0% { transform: scale(.12); opacity: 0; }
  12% { opacity: .42; }
  100% { transform: scale(1); opacity: 0; }
}
@keyframes amb-spark {
  0%, 55%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
  70% { transform: scale(1) rotate(45deg); opacity: .62; }
  85% { transform: scale(.3) rotate(90deg); opacity: .2; }
}
@keyframes amb-glide { from { transform: translateX(0); } to { transform: translateX(190px); } }
@keyframes amb-turn { to { rotate: 360deg; } }
@keyframes amb-rise { from { transform: translateY(124px); } to { transform: translateY(-16px); } }
@keyframes amb-sway { from { transform: translateX(-3px); } to { transform: translateX(3px); } }
@keyframes amb-bob { from { translate: 0 -2.5px; } to { translate: 0 2.5px; } }
@keyframes amb-cheer { 0% { transform: scale(1); } 35% { transform: scale(1.09); } 100% { transform: scale(1); } }

@media (prefers-reduced-motion: reduce) { .card-ambient { display: none; } }
html[data-calm] .card-ambient { display: none; }

*/
