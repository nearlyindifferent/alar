import { useAlar } from '../lib/store'
import { applyPlan, closeJob, planChapters, undoPlan, useJob } from '../lib/organise'

/** Blob's control panel for jobs it does across the app (for now: sorting notes into chapters). Nothing happens until the student says yes. */
export function BlobJob() {
  const job = useJob()
  const sources = useAlar((s) => s.sources)
  const titles = new Map(sources.map((n) => [n.id, n.title]))
  if (!job) return null
  return (
    <aside className="blob-job" aria-live="polite" aria-label="Blob's job">
      <div className="blob-job-head"><b>Blob</b><span>Sort into chapters</span>
        {job.step !== 'thinking' && <button type="button" className="blob-job-x" onClick={closeJob} aria-label="Close">×</button>}
      </div>
      {job.step === 'thinking' && <p>Reading your {job.count} notes...</p>}
      {job.step === 'error' && <p>{job.message}</p>}
      {job.step === 'plan' && <>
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
      {job.step === 'done' && <>
        <p>Done. Your notes are in {job.count} chapters.</p>
        <div className="blob-job-actions">
          <button type="button" onClick={() => undoPlan(job.undo)}>Undo</button>
          <button type="button" onClick={closeJob}>Close</button>
        </div>
      </>}
    </aside>
  )
}
