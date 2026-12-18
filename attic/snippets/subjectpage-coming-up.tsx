// Moved to the Plan panel (src/screens/PlanPanel.tsx) on 19 Dec.
      <section className="src-due-block" aria-label={`Coming up in ${sub.name}`}>
        <h2 className="src-due-heading">Coming up in {sub.name}</h2>
        {tasks.length > 0 ? (
          <div className="src-due-list">
            {tasks.slice(0, 5).map((t) => {
              const kind = taskKindInfo(t, blobName)
              const when = t.done ? 'Done' : dueIn(t.due)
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
                    {kind.tone === 'study' && !t.done && <button type="button" className="src-due-start" onClick={openLearnTab}>Start in Learn</button>}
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

  const all = s.tasks
    .filter((t) => t.subjectId === subjectId)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due)
  // Blob's study sessions show one at a time (the next one), not the same line five times
  const nextSession = all.find((t) => t.fromTask && !t.done)
  const tasks = all.filter((t) => !t.fromTask || t === nextSession)
  const laterSessions = all.filter((t) => t.fromTask && !t.done).length - (nextSession ? 1 : 0)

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
