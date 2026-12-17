// Blob's first agentic job: read every note in a subject and sort them into chapters. Blob proposes a plan,
// the student sees it in Blob's panel and says yes (or not now), and it can be undone.
import { useSyncExternalStore } from 'react'
import { aiJson, callBrain } from './blob'
import { getState, setState } from './store'

export interface Plan { chapters: { name: string; ids: string[] }[] }
type Undo = { subjectId: string; chapters: string[]; was: Record<string, string | undefined> }
export type Job =
  | { step: 'thinking'; subjectId: string; count: number }
  | { step: 'plan'; subjectId: string; plan: Plan }
  | { step: 'done'; subjectId: string; count: number; undo: Undo }
  | { step: 'error'; subjectId: string; message: string }

/** "sort my notes into chapters", "organise my resources", "group these sources by topic" */
export const wantsChapters = (q: string) =>
  /\b(chapters?|organi[sz]e|sort|group|arrange)\b/i.test(q) && /\b(notes?|sources?|resources?|files?|chapters?|everything|all)\b/i.test(q) && !/\bquiz|flashcard/i.test(q)

/** Keep only real notes, each in one chapter, with short distinct names. */
export function cleanPlan(raw: unknown, ids: string[]): Plan {
  const known = new Set(ids), used = new Set<string>(), names = new Set<string>()
  const out: Plan['chapters'] = []
  for (const c of ((raw as { chapters?: unknown })?.chapters as unknown[] | undefined) ?? []) {
    const name = typeof (c as { name?: unknown })?.name === 'string' ? (c as { name: string }).name.trim().slice(0, 40) : ''
    const list = (c as { ids?: unknown })?.ids
    if (!name || names.has(name.toLowerCase()) || !Array.isArray(list)) continue
    const mine = list.filter((id): id is string => typeof id === 'string' && known.has(id) && !used.has(id))
    if (!mine.length) continue
    mine.forEach((id) => used.add(id)); names.add(name.toLowerCase())
    out.push({ name, ids: mine })
  }
  return { chapters: out.slice(0, 10) }
}

let job: Job | null = null
const subs = new Set<() => void>()
const set = (j: Job | null) => { job = j; subs.forEach((f) => f()) }
export const useJob = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => job)
export const closeJob = () => set(null)

export async function planChapters(subjectId: string) {
  const s = getState()
  const subject = s.subjects.find((x) => x.id === subjectId)?.name ?? ''
  const notes = s.sources.filter((x) => x.subjectId === subjectId)
  if (notes.length < 2) return set({ step: 'error', subjectId, message: 'Add a few notes first, then I can sort them into chapters.' })
  set({ step: 'thinking', subjectId, count: notes.length })
  const list = notes.map((n) => `id ${n.id}: ${n.title}\n${n.text.replace(/\s+/g, ' ').slice(0, 300)}`).join('\n\n')
  try {
    const r = await callBrain(
      'You sort a student\'s notes into chapters, like a textbook\'s table of contents. Group notes on the same topic; use 2 to 8 chapters with short school-style names (e.g. "Algebra", "Forces and motion"), in the order they are usually taught. Every note goes in exactly one chapter. Reply with ONLY JSON: {"chapters": [{"name": string, "ids": [note ids]}]}',
      [{ role: 'user', content: `Subject: ${subject}\n\nNotes:\n${list}` }], true)
    const plan = cleanPlan(aiJson(r.text), notes.map((n) => n.id))
    if (job?.step !== 'thinking' || job.subjectId !== subjectId) return // closed while Blob was thinking
    set(plan.chapters.length ? { step: 'plan', subjectId, plan } : { step: 'error', subjectId, message: 'I could not find a good way to sort these. Try again in a moment.' })
  } catch {
    if (job?.step === 'thinking') set({ step: 'error', subjectId, message: 'I need the internet to read your notes for this. Try again when you are online.' })
  }
}

export function applyPlan(subjectId: string, plan: Plan) {
  const s = getState()
  const undo: Undo = { subjectId, chapters: s.subjects.find((x) => x.id === subjectId)?.chapters ?? [], was: {} }
  const to = new Map(plan.chapters.flatMap((c) => c.ids.map((id) => [id, c.name] as const)))
  s.sources.forEach((n) => { if (to.has(n.id)) undo.was[n.id] = n.chapter })
  setState((st) => ({
    ...st,
    subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters: [...new Set([...(x.chapters ?? []), ...plan.chapters.map((c) => c.name)])] } : x)),
    sources: st.sources.map((n) => (to.has(n.id) ? { ...n, chapter: to.get(n.id) } : n)),
  }))
  set({ step: 'done', subjectId, count: plan.chapters.length, undo })
}

export function undoPlan(u: Undo) {
  setState((st) => ({
    ...st,
    subjects: st.subjects.map((x) => (x.id === u.subjectId ? { ...x, chapters: u.chapters } : x)),
    sources: st.sources.map((n) => (n.id in u.was ? { ...n, chapter: u.was[n.id] } : n)),
  }))
  set(null)
}
