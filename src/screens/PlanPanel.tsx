// The Plan panel on the right of a subject: the study plan (goal, progress, steps with a button for the next one)
// and what is coming up (homework, tests, Blob's study sessions). Blob fills it from a board ("make me a study plan").
import { useState } from 'react'
import { holdPosition } from '../anim/startMotion'
import { nod } from '../anim/blobGestures'
import { tickTask } from '../anim/taskInk'
import { LiquidBlob } from '../anim/LiquidBlob'
import { addTask, toggleTask } from '../lib/actions'
import { normalizeTaskKind } from '../lib/calendar'
import { addStep, removeStep, stepAction, toggleStep } from '../lib/plan'
import { dueLabel, isOverdue } from '../lib/planner'
import { getJourney, LEVEL_COUNT } from '../lib/journey'
import { chaptersOf } from '../lib/subjects'
import { useAlar } from '../lib/store'
import type { PlanStep, Task } from '../lib/types'
import '../styles/plan.css'

function taskKindInfo(t: Task, blobName: string): { label: string; tone: 'test' | 'study' | 'work' } {
  const kind = normalizeTaskKind(t.kind)
  if (t.fromTask) return { label: `${blobName}'s study session`, tone: 'study' }
  if (kind === 'study') return { label: 'Study session', tone: 'study' }
  if (kind === 'test') return { label: 'Test', tone: 'test' }
  if (kind === 'exam') return { label: 'Exam', tone: 'test' }
  if (kind === 'halfyearly') return { label: 'Half-yearly', tone: 'test' }
  if (kind === 'custom') return { label: t.customKind?.trim() || 'Task', tone: 'work' }
  return { label: 'Homework', tone: 'work' }
}

/** A ring that fills as steps are done: the Plan button's icon. */
function PlanRing({ done, total }: { done: number; total: number }) {
  const c = 2 * Math.PI * 7.5
  return (
    <svg className="plan-ring" width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.2" opacity={total ? .2 : .55} />
      {done > 0 && <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
        strokeDasharray={`${(done / total) * c} ${c}`} transform="rotate(-90 10 10)" />}
      {total > 0 && done === total && <path d="M6.6 10.2l2.2 2.2 4.6-4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}

export function PlanButton({ subjectId, open, onClick }: { subjectId: string; open: boolean; onClick: () => void }) {
  const plan = useAlar((s) => s.subjects.find((x) => x.id === subjectId)?.plan)
  const total = plan?.steps.length ?? 0
  const done = plan?.steps.filter((x) => x.done).length ?? 0
  return (
    <button type="button" className={`plan-btn ${open ? 'is-hidden' : ''}`} onClick={onClick} aria-expanded={open}
      aria-label={total ? `Plan, ${done} of ${total} steps done` : 'Plan'} title="Your plan and what is coming up" tabIndex={open ? -1 : 0} aria-hidden={open}>
      <PlanRing done={done} total={total} />
      <span>Plan</span>
    </button>
  )
}

export function PlanPanel({ subjectId, open, onClose, onAsk, onLearn }: {
  subjectId: string
  open: boolean
  onClose: () => void
  onAsk: (question: string) => void
  onLearn: () => void
}) {
  const s = useAlar((x) => x)
  const [step, setStep] = useState('')
  const [work, setWork] = useState('')
  const sub = s.subjects.find((x) => x.id === subjectId)
  if (!sub) return null
  const blobName = s.settings.blobName || 'Blob'
  const plan = sub.plan
  const total = plan?.steps.length ?? 0
  const done = plan?.steps.filter((x) => x.done).length ?? 0
  const next = plan?.steps.find((x) => !x.done)
  // Status for a Learn step: how many levels are done across the subject's units
  const units = chaptersOf(subjectId, s)
  const levelsDone = (units.length ? units : [undefined]).reduce((n, c) => n + getJourney(s, subjectId, c).levels.filter((l) => l.done).length, 0)
  const levelsAll = Math.max(1, units.length) * LEVEL_COUNT
  const go = (st: PlanStep) => {
    const a = stepAction(st)
    if (!a) return
    if (innerWidth <= 1100) onClose()
    if (a.ask) onAsk(a.ask); else onLearn()
  }
  const all = s.tasks.filter((t) => t.subjectId === subjectId).sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)
  // Blob's study sessions show one at a time (the next one), not the same line five times
  const nextSession = all.find((t) => t.fromTask && !t.done)
  const tasks = all.filter((t) => !t.fromTask || t === nextSession)
  const laterSessions = all.filter((t) => t.fromTask && !t.done).length - (nextSession ? 1 : 0)

  return (
    <aside className={`ws-plan ${open ? 'is-open' : ''}`} aria-label={`${sub.name} plan`} inert={!open} onPointerDownCapture={holdPosition}>
      <div className="plan-in">
        <div className="plan-top">
          <h2>Plan</h2>
          <button type="button" className="plan-close" onClick={onClose} aria-label="Close plan" title="Close plan">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <section className="plan-card" aria-label="Study plan">
          {plan ? (
            <>
              <div className="plan-goal">
                <b>{plan.goal}</b>
                {plan.about && <p>{plan.about}</p>}
              </div>
              <div className="plan-progress" role="progressbar" aria-label="Plan progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
                <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </div>
              <small className="plan-count">{total && done === total ? 'All done. Well done!' : `${done} of ${total} done`}</small>
              <div className="plan-steps src-due-list">
                {plan.steps.map((st) => {
                  const a = !st.done ? stepAction(st) : null
                  return (
                    <div key={st.id} data-step={st.id} className={`plan-step ${st === next ? 'is-next' : ''}`}>
                      <label className={`subj-task src-due-item ${st.done ? 'done' : ''}`}>
                        <input type="checkbox" checked={st.done} onChange={(e) => {
                          if (!st.done) nod()
                          tickTask(e.currentTarget, () => toggleStep(sub.id, st.id))
                        }} />
                        <span className="src-due-body"><span className="src-due-title"><span className="task-ink">{st.title}</span></span>{st.kind === 'levels' && sub.learnReady && <small className="plan-meta">{levelsDone} of {levelsAll} levels done</small>}</span>
                      </label>
                      {a && <button type="button" className="plan-go" onClick={() => go(st)}>{a.label}</button>}
                      <button type="button" className="plan-x" onClick={() => removeStep(sub.id, st.id)} aria-label={`Remove ${st.title}`} title="Remove">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="plan-empty">
              <LiquidBlob mood="idle" size={84} compact />
              <b>No plan for {sub.name} yet</b>
              <p>{blobName} makes one with you: what to learn, practise and test, one step at a time.</p>
              <button type="button" className="plan-make" onClick={() => { if (innerWidth <= 1100) onClose(); onAsk(`Make me a study plan for ${sub.name}`) }}>Make a plan with {blobName}</button>
            </div>
          )}
          <form className="plan-add ws-due-add" onSubmit={(e) => { e.preventDefault(); addStep(sub.id, step); setStep('') }}>
            <input value={step} onChange={(e) => setStep(e.target.value)} placeholder={plan ? 'Add a step' : 'Or add your own first step'} aria-label="Add a step to the plan" />
          </form>
        </section>

        <section className="src-due-block plan-due" aria-label={`Coming up in ${sub.name}`}>
          <h2 className="src-due-heading">Coming up</h2>
          {tasks.length > 0 ? (
            <div className="src-due-list">
              {tasks.slice(0, 5).map((t) => {
                const kind = taskKindInfo(t, blobName)
                const when = t.done ? 'Done' : dueLabel(t.due)
                const late = !t.done && isOverdue(t.due)
                const isToday = !t.done && when === 'Today'
                return (
                  <label key={t.id} data-task={t.id} className={`subj-task src-due-item ${t.done ? 'done' : ''}`}>
                    <input type="checkbox" checked={t.done} onChange={(e) => {
                      if (!t.done) nod()
                      tickTask(e.currentTarget, () => toggleTask(t.id))
                    }} />
                    <span className="src-due-body">
                      <span className="src-due-title"><span className="task-ink">{t.title}</span></span>
                      <span className="src-due-meta">
                        <span className={`src-due-kind tone-${kind.tone}`}>{kind.label}</span>
                        <span className={`subj-due src-due-when ${late ? 'late' : isToday ? 'is-today' : ''}`}>{when}</span>
                      </span>
                      {kind.tone === 'study' && !t.done && <button type="button" className="src-due-start" onClick={onLearn}>Start in Learn</button>}
                    </span>
                  </label>
                )
              })}
              {laterSessions > 0 && <span className="src-due-more">{laterSessions} more study session{laterSessions === 1 ? '' : 's'} planned in My work</span>}
            </div>
          ) : (
            <div className="src-due-empty">Nothing due yet.</div>
          )}
          <form className="ws-due-add" onSubmit={(e) => { e.preventDefault(); if (work.trim()) { addTask(work, subjectId); setWork('') } }}>
            <input value={work} onChange={(e) => setWork(e.target.value)} placeholder="Add: Worksheet due Friday" aria-label="Add homework or a test" />
          </form>
        </section>
      </div>
    </aside>
  )
}
