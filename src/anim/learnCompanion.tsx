import type { LearnSituation } from '../lib/learnLines'
import type { useLearnCompanion } from './learnMotion'
import { LiquidBlob } from './LiquidBlob'
import { useLearnScene } from './learnScene'

function Reaction({ situation }: { situation: LearnSituation }) {
  return (
    <g className="learn-reaction" fill="none" aria-hidden>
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
    </g>
  )
}

type Props = ReturnType<typeof useLearnCompanion>['props'] & { raining?: boolean; locking?: boolean }

export function LearnCompanion({ situation, line, button, gaze, tap, onTap, raining, locking }: Props) {
  const happy = ['right', 'streak', 'passed'].includes(situation)
  const sad = raining || situation === 'wrong' || situation === 'failed'
  const mood = raining ? 'sad' : tap ? 'tickled' : sad ? 'sad' : happy ? 'happy' : situation === 'read' ? 'reading' : 'focused'

  const scene = useLearnScene(!!raining, tap, !!locking, (tap || happy || (sad && !raining)) &&
    <Reaction key={tap || situation} situation={tap ? 'tap' : situation} />)

  return (
    <div className="learn-companion" data-rain={raining || undefined} data-lock={locking || undefined}>
      <div className="learn-caption" role="status">
        <span className="learn-bubble" key={tap || line}>{tap || line}</span>
      </div>
      <button ref={button} type="button" className="learn-blob" aria-label="Tap Blob"
        onClick={onTap}>
        <span className="learn-pose">
          <LiquidBlob mood={mood} size={340} learn={scene} lookAt={locking || !tap ? gaze : undefined} />
        </span>
      </button>
    </div>
  )
}
