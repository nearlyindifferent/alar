import { useAlar } from '../lib/store'
import { kindLabel } from '../lib/calendar'
import { applyEvents, applyPlan, closeJob, planCalendar, planChapters, sessionsFor, useJob } from '../lib/organise'

const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

/** Blob's control panel for jobs it does across the app: sorting notes into chapters, putting dates on the calendar.
 * Nothing changes until the student says yes, and it can be undone. */
export function BlobJob() {
  const job = useJob()
  const sources = useAlar((s) => s.sources)
  const subjects = useAlar((s) => s.subjects)
  if (!job) return null
  const titles = new Map(sources.map((n) => [n.id, n.title]))
  const subjectName = (id: string) => subjects.find((x) => x.id === id)?.name ?? ''
  return (
    <aside className="blob-job" aria-live="polite" aria-label="Blob's job">
      <div className="blob-job-head"><b>Blob</b><span>{job.what === 'chapters' ? 'Sort into chapters' : 'Plan your calendar'}</span>
        {job.step !== 'thinking' && <button type="button" className="blob-job-x" onClick={closeJob} aria-label="Close">×</button>}
      </div>
      {job.step === 'thinking' && <p>{job.label}</p>}
      {job.step === 'error' && <p>{job.message}</p>}
      {job.step === 'plan' && job.what === 'chapters' && <>
        <p>Here is my plan: {job.plan.chapters.length} chapters. Nothing moves until you say so.</p>
        <ol className="blob-job-plan">
          {job.plan.chapters.map((c) => <li key={c.name}><b>{c.name}</b><span>{c.ids.map((id) => titles.get(id)).join(', ')}</span></li>)}
        </ol>
        <div className="blob-job-actions">
          <button type="button" className="blob-job-go" onClick={() => applyPlan(job.subjectId, job.plan)}>Sort them</button>
          <button type="button" onClick={() => void planChapters(job.subjectId)}>Try again</button>
          <button type="button" onClick={closeJob}>Not now</button>
        </div>
      </>}
      {job.step === 'plan' && job.what === 'calendar' && <>
        <p>I will add {job.events.length === 1 ? 'this' : 'these'} to your calendar. Nothing changes until you say so.</p>
        <ol className="blob-job-plan">
          {job.events.map((e, i) => {
            const n = sessionsFor(e)
            return (
              <li key={i}><b>{e.title}</b>
                <span>{day(e.due)} · {subjectName(e.subjectId)} · {kindLabel(e.kind)}{e.chapters ? ` · ${e.chapters.join(', ')}` : ''}</span>
                {n > 0 && <span>Plus {n} study session{n === 1 ? '' : 's'} before it</span>}
              </li>
            )
          })}
        </ol>
        <div className="blob-job-actions">
          <button type="button" className="blob-job-go" onClick={() => applyEvents(job.subjectId, job.events)}>Add to calendar</button>
          <button type="button" onClick={() => void planCalendar(job.ask, job.subjectId)}>Try again</button>
          <button type="button" onClick={closeJob}>Not now</button>
        </div>
      </>}
      {job.step === 'done' && <>
        <p>{job.message}</p>
        <div className="blob-job-actions">
          <button type="button" onClick={() => { job.undo(); closeJob() }}>Undo</button>
          <button type="button" onClick={closeJob}>Close</button>
        </div>
      </>}
    </aside>
  )
}
