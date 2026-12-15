import { useMemo, useState, useSyncExternalStore } from 'react'
import { askBlob } from '../lib/blob'
import { makePlan, type PlanBlock } from '../lib/planner'
import { tMinus, toggleTask } from '../lib/actions'
import { go, setFocus } from '../lib/nav'
import { setState, useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import { useFlip } from '../lib/flip'
import { ArrowRight, ArrowUp, Check } from '../components/icons'

// ---- temporary A/B switch so Areeb can compare the two directions ----
type Variant = 'paper' | 'deck'
let variant: Variant = (new URLSearchParams(location.search).get('v') as Variant) || 'paper'
const vs = new Set<() => void>()
const setVariant = (v: Variant) => { variant = v; vs.forEach((f) => f()) }
const useVariant = () => useSyncExternalStore((f) => (vs.add(f), () => vs.delete(f)), () => variant)

function partOfDay() {
  const h = new Date().getHours()
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'
}

function start(b: PlanBlock) {
  if (b.kind === 'task') setFocus({ taskTitle: b.title, subjectId: b.subjectId, startedAt: Date.now() })
  else go({ screen: 'learning', quiz: { subjectId: b.subjectId, topic: b.topic, count: 3 } })
}

/** Strike-through, then the task is marked done and the plan rewrites itself. */
function useStrike() {
  const [striking, setStriking] = useState<string[]>([])
  const strike = (b: PlanBlock) => {
    if (!b.taskId || striking.includes(b.id)) return
    setStriking((s) => [...s, b.id])
    setTimeout(() => { toggleTask(b.taskId!); setStriking((s) => s.filter((x) => x !== b.id)) }, 700)
  }
  return { striking, strike }
}

export function Today() {
  const s = useAlar((x) => x)
  const v = useVariant()
  const [ask, setAsk] = useState('')
  const plan = useMemo(() => makePlan(s, Date.now()), [s])
  const subj = (id: string) => s.subjects.find((x) => x.id === id)
  const due = s.tasks.filter((t) => !t.done).sort((a, b) => a.due - b.due).slice(0, 4)
  const name = s.settings.studentName.split(' ')[0]
  const minutes = s.settings.minutesToday
  const setMinutes = (m: number) => setState((st) => ({ ...st, settings: { ...st.settings, minutesToday: m } }))

  return (
    <div className={`page today v-${v}`}>
      <div className="variant-switch" role="group" aria-label="Compare designs">
        {(['paper', 'deck'] as const).map((x) => (
          <button key={x} className={v === x ? 'on' : ''} onClick={() => setVariant(x)}>{x === 'paper' ? 'Liquid Paper' : 'Revision Deck'}</button>
        ))}
      </div>

      <h1 className="two-tone">
        <span>Good {partOfDay()}{name ? `, ${name}` : ''}.</span>
        <br />
        {plan.length ? 'Here’s what’s next.' : 'Nothing urgent today.'}
      </h1>

      <form className="ask-line" onSubmit={(e) => { e.preventDefault(); if (ask.trim()) { void askBlob(ask.trim()); setAsk('') } }}>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} aria-label={`Ask ${s.settings.blobName}`}
          placeholder={`Tell ${s.settings.blobName} anything. Even “I don’t know how to study.”`} />
        <button className="round-send" disabled={!ask.trim()} aria-label="Send"><ArrowUp /></button>
      </form>

      <div className="plan-head">
        <h2>Your plan</h2>
        <div className="seg" role="group" aria-label="Time you have today">
          {[30, 60, 90, 120].map((m) => (
            <button key={m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)}>{m < 60 ? `${m} min` : `${m / 60} h`}</button>
          ))}
        </div>
      </div>

      {plan.length === 0 ? (
        <p className="ruled-empty">Everything is done. Take a 10-minute quiz to keep a subject fresh, or add homework in My Work.</p>
      ) : v === 'paper' ? (
        <PaperPlan plan={plan} color={(id) => accent(subj(id)?.color ?? 'blue')} />
      ) : (
        <DeckPlan plan={plan} color={(id) => accent(subj(id)?.color ?? 'blue')} />
      )}

      <h2 className="coming">Coming up</h2>
      <div className="ruled">
        {due.map((t) => {
          const left = t.due - Date.now()
          const [, d] = tMinus(t.due).split('T-MINUS ')
          return (
            <div className="r-line" key={t.id}>
              <button className="tick" onClick={() => toggleTask(t.id)} aria-label={`Mark ${t.title} done`} />
              <span className="r-title">{t.title}</span>
              <span className="r-meta">{subj(t.subjectId)?.name} · {t.kind === 'test' ? 'Test' : 'Homework'}</span>
              <span className={`countdown ${left <= 0 ? 'late' : left < 3 * 86_400_000 ? 'soon' : ''}`}>
                {left <= 0 ? 'Overdue' : <><small>T-MINUS</small> {d}</>}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PaperPlan({ plan, color }: { plan: PlanBlock[]; color: (id: string) => string }) {
  const { striking, strike } = useStrike()
  const box = useFlip(plan.map((b) => b.id))
  return (
    <div className="ruled paper-plan" ref={box}>
      {plan.map((b, i) => (
        <div key={b.id} data-flip={b.id} className={`p-line ${i === 0 ? 'next' : ''} ${striking.includes(b.id) ? 'striking' : ''}`}>
          <span className="margin-n">{i + 1}</span>
          {b.taskId ? (
            <button className="tick" onClick={() => strike(b)} aria-label={`Mark ${b.title} done`}><Check /></button>
          ) : <span className="tick ghost" aria-hidden />}
          <div className="p-body">
            <span className="p-title"><i className="dot" style={{ background: color(b.subjectId) }} />{b.title}<s className="ink-strike" /></span>
            <span className="p-why">{b.reason}</span>
          </div>
          <span className="p-min">{b.minutes} min</span>
          <button className={`cap ${i === 0 ? 'blue' : ''}`} onClick={() => start(b)}>
            {b.kind === 'task' ? 'Focus' : 'Start'}<span className="cap-ico"><ArrowRight size={14} /></span>
          </button>
        </div>
      ))}
    </div>
  )
}

function DeckPlan({ plan, color }: { plan: PlanBlock[]; color: (id: string) => string }) {
  const { striking, strike } = useStrike()
  const [front, ...rest] = plan
  return (
    <div className="deck">
      <div className="deck-light" aria-hidden />
      <article key={front.id} className={`deck-front ${striking.includes(front.id) ? 'leaving' : ''}`}>
        <div className="deck-meta"><i className="dot" style={{ background: '#fff' }} />Next · {front.minutes} min</div>
        <h3>{front.title}</h3>
        <p>{front.reason}</p>
        <div className="deck-actions">
          <button className="cap white" onClick={() => start(front)}>{front.kind === 'task' ? 'Focus now' : 'Start now'}<span className="cap-ico"><ArrowRight size={14} /></span></button>
          {front.taskId && <button className="cap glass" onClick={() => strike(front)}><Check /> Done</button>}
        </div>
      </article>
      {rest.map((b, i) => (
        <div key={b.id} className="deck-edge" style={{ ['--i' as string]: i }} onClick={() => start(b)} role="button" tabIndex={0}>
          <i className="dot" style={{ background: color(b.subjectId) }} />
          <span className="p-title">{b.title}</span>
          <span className="grow" />
          <span className="p-min">{b.minutes} min</span>
        </div>
      ))}
    </div>
  )
}
