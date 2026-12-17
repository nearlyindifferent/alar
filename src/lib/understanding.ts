// Blob's map of what the student understands, so Blob adapts to them. Each entry is one idea in their own
// subject ("multiplying indices"), with what they showed about it ("adds the indices instead of multiplying").
// Blob updates it from real evidence on the board (their questions, writing, quiz answers, marks), and reads it
// before every answer: it starts from what they know, fixes shaky ideas first, and checks solid ones again later.
import { getState, setState } from './store'
import type { AppState, Understanding } from './types'

const DAY = 86_400_000
const GAPS = [1, 3, 7, 21] // days until a solid idea is checked again, growing each time it holds up

export interface LearnerUpdate { concept: string; state: 'solid' | 'shaky'; note: string }

/** Keep only well-formed updates from the model: at most 3, short names and notes. */
export function cleanUpdates(raw: unknown): LearnerUpdate[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((u): LearnerUpdate[] => {
    const x = u as Record<string, unknown>
    const concept = typeof x?.concept === 'string' ? x.concept.trim().slice(0, 50) : ''
    const state = x?.state === 'solid' || x?.state === 'shaky' ? x.state : null
    return concept && state ? [{ concept, state, note: typeof x.note === 'string' ? x.note.trim().slice(0, 120) : '' }] : []
  }).slice(0, 3)
}

const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '')

/** The map after some updates. Solid twice in a row pushes the next check further out; shaky is due now. */
export function withUpdates(map: Understanding[], subjectId: string, chapter: string | undefined, ups: LearnerUpdate[], now = Date.now()): Understanding[] {
  const out = [...map]
  for (const u of ups) {
    const i = out.findIndex((x) => x.subjectId === subjectId && same(x.concept, u.concept))
    const old = i >= 0 ? out[i] : undefined
    const streak = u.state === 'solid' ? (old?.state === 'solid' ? old.streak + 1 : 1) : 0
    const next: Understanding = {
      subjectId, chapter: old?.chapter ?? chapter, concept: old?.concept ?? u.concept, state: u.state,
      note: u.note || old?.note || '', streak, at: now,
      due: u.state === 'solid' ? now + GAPS[Math.min(streak - 1, GAPS.length - 1)] * DAY : now,
    }
    if (i >= 0) out[i] = next; else out.push(next)
  }
  return out
}

export function learn(subjectId: string | undefined, chapter: string | undefined, ups: LearnerUpdate[]) {
  if (!subjectId || !ups.length) return
  setState((s) => ({ ...s, understanding: withUpdates(s.understanding ?? [], subjectId, chapter, ups) }))
}

/** What Blob knows about this student in this subject, for the prompt. Empty when Blob knows nothing yet. */
export function learnerSummary(s: AppState = getState(), subjectId?: string, now = Date.now()): string {
  const mine = (s.understanding ?? []).filter((x) => x.subjectId === subjectId)
  if (!mine.length) return ''
  const shaky = mine.filter((x) => x.state === 'shaky').sort((a, b) => b.at - a.at).slice(0, 6)
  const due = mine.filter((x) => x.state === 'solid' && x.due <= now).slice(0, 3)
  const solid = mine.filter((x) => x.state === 'solid' && x.due > now).slice(0, 12)
  return [
    shaky.length && `Shaky: ${shaky.map((x) => x.concept + (x.note ? ` (${x.note})` : '')).join('; ')}.`,
    due.length && `Solid before, due for a quick check: ${due.map((x) => x.concept).join(', ')}.`,
    solid.length && `Solid: ${solid.map((x) => x.concept).join(', ')}.`,
  ].filter(Boolean).join('\n')
}
