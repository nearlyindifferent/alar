import type { LearnSituation } from '../lib/learnLines'
import type { useLearnCompanion } from './learnMotion'
import { LiquidBlob } from './LiquidBlob'

// Same coordinate space as LiquidBlob. The shaft runs behind the left hand.
function Weather() {
  return (
    <svg className="learn-weather" viewBox="-80 -51.2 160 102.4" aria-hidden>
      <g className="learn-cloud">
        <g stroke="#609ee5" strokeWidth="3" strokeLinecap="round">
          {[-60, -46, -31, -16, 0, 17, 32, 47, 62].map((x, i) => (
            <path key={x} d={`M${x} ${-88 + i * 7 % 17}l-3 7`} style={{ animationDelay: `-${i * 137}ms` }} />
          ))}
        </g>
        <path fill="#97a5be" d="M-48-92a13 13 0 0 1 1-26 21 21 0 0 1 33-11 26 26 0 0 1 47 8 17 17 0 0 1 16 8 11 11 0 0 1-1 21Z"/>
      </g>
      <g className="learn-umbrella" fill="none" stroke="#161729" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-8-71-56 17a6 6 0 0 0 11 6" />
        <g className="learn-canopy">
          <g transform="translate(-9 -72) rotate(12)">
            <path d="M0 2V-5" />
            <path fill="#ffbf23" d="M-54 34Q-45 0 0 0Q45 0 54 34Q40 25 27 34Q14 25 0 34Q-14 25-27 34Q-40 25-54 34Z" />
            <path fill="#fff1bd" strokeWidth="2" d="M-27 34Q-21 4 0 0Q21 4 27 34Q14 25 0 34Q-14 25-27 34Z" />
          </g>
        </g>
      </g>
    </svg>
  )
}

function Reaction({ situation }: { situation: LearnSituation }) {
  return (
    <svg className="learn-reaction" viewBox="-80 -51.2 160 102.4" aria-hidden>
      {situation === 'tap' ? (
        <path d="M-58-21l-9-4m15-4-6-9m15 3-2-9M52 12l8 6m-16 1 5 10"
          stroke="var(--accent)" strokeWidth="3.2" strokeLinecap="round" />
      ) : situation === 'wrong' || situation === 'failed' ? (
        <path fill="#60b3fc" d="M-35-29q-12 14-7 19a8 8 0 0 0 13-1q3-5-6-18" />
      ) : (
        <g fill="#ffbb19">
          {[[43,-28,1], [62,-38,.53], [-49,-31,.72], [-39,21,.48]].map(([x,y,s]) => (
            <path key={x} transform={`translate(${x} ${y}) scale(${s})`}
              d="M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12" />
          ))}
        </g>
      )}
    </svg>
  )
}

type Props = ReturnType<typeof useLearnCompanion>['props'] & { raining?: boolean; locking?: boolean }

export function LearnCompanion({ situation, line, button, gaze, tap, onTap, raining, locking }: Props) {
  const happy = ['right', 'streak', 'passed'].includes(situation)
  const sad = raining || situation === 'wrong' || situation === 'failed'
  const mood = raining ? 'sad' : tap ? 'tickled' : sad ? 'sad' : happy ? 'happy' : situation === 'read' ? 'reading' : 'focused'

  return (
    <div className="learn-companion" data-rain={raining || undefined} data-lock={locking || undefined}>
      <div className="learn-caption" role="status">
        <span className="learn-bubble" key={tap || line}>{tap || line}</span>
      </div>
      <button ref={button} type="button" className="learn-blob" aria-label="Tap Blob"
        onClick={onTap}>
        <span className="learn-pose">
          <Weather />
          <LiquidBlob mood={mood} size={340} lookAt={locking || !tap ? gaze : undefined} />
          {(tap || happy || (sad && !raining)) && <Reaction key={tap || situation} situation={tap ? 'tap' : situation} />}
        </span>
      </button>
    </div>
  )
}
