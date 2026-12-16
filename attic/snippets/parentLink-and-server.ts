// Removed 2026-12-16. subjectImprovements fed the parent view Improvements list, which Areeb removed (the grade charts show the same).
export interface SubjectImprovement {
  subject: Subject
  first: Mark | null
  latest: Mark | null
  delta: number | null
  count: number
  line: string
}

/** Compute first mark, latest mark, and change per subject for the Parent view Improvements section. */
export function subjectImprovements(subjects: Subject[], marks: Mark[]): SubjectImprovement[] {
  return subjects.map((subject) => {
    const sorted = marks
      .filter((m) => m.subjectId === subject.id)
      .sort((a, b) => a.at - b.at)
    if (sorted.length === 0) {
      return { subject, first: null, latest: null, delta: null, count: 0, line: `${subject.name}: no marks yet` }
    }
    const first = sorted[0]
    const latest = sorted[sorted.length - 1]
    if (sorted.length === 1) {
      return {
        subject,
        first,
        latest,
        delta: 0,
        count: 1,
        line: `${subject.name} ${latest.percent}% (1 mark)`,
      }
    }
    const delta = latest.percent - first.percent
    const change = delta > 0 ? `up ${delta}` : delta < 0 ? `down ${Math.abs(delta)}` : 'no change'
    return {
      subject,
      first,
      latest,
      delta,
      count: sorted.length,
      line: `${subject.name} ${first.percent}% to ${latest.percent}% (${change})`,
    }
  })
}


// Its test, from src/lib/parentLink.test.ts:
    const rows = subjectImprovements(s.subjects, s.marks)
    const math = rows.find((r) => r.subject.id === 'math')
    const phy = rows.find((r) => r.subject.id === 'phy')
    const chem = rows.find((r) => r.subject.id === 'chem')

    expect(math?.line).toBe('Mathematics 62% to 68% (up 6)')
    expect(phy?.line).toBe('Physics 71% to 64% (down 7)')
    expect(chem?.line).toBe('Chemistry: no marks yet')


// From server/brain.mjs (DEAD-05): no caller anywhere, and it showed the model setup to anyone.
  if (req.method === 'GET' && req.url === '/api/brain') return send(res, 200, { openrouter: !!OR_KEY, codex: USE_CODEX, model: OR_MODEL, voice: !!(EL_KEY || OR_KEY), gameVoice: !!EL_KEY })
