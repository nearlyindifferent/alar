// Blob's agentic jobs. Blob reads, proposes a plan, the student sees it in Blob's panel and says yes (or not now),
// and it can be undone. Jobs: sort the notes into chapters; put exams and homework on the calendar.
import { useSyncExternalStore } from 'react'
import { aiJson, callBrain } from './blob'
import { addCalendarTask, parseTask, removeTask } from './actions'
import { isAssessmentKind, normalizeTaskKind, planBlobSessions } from './calendar'
import { getState, setState } from './store'
import { chaptersOf } from './subjects'
import type { TaskKind } from './types'

export interface Plan { chapters: { name: string; ids: string[] }[] }
export interface CalEvent { subjectId: string; title: string; kind: TaskKind; due: number; chapters?: string[] }
type What = 'chapters' | 'calendar'
export type Job =
  | { step: 'thinking'; what: What; subjectId: string; label: string }
  | { step: 'plan'; what: 'chapters'; subjectId: string; plan: Plan }
  | { step: 'plan'; what: 'calendar'; subjectId: string; events: CalEvent[]; ask: string }
  | { step: 'done'; what: What; subjectId: string; message: string; undo: () => void }
  | { step: 'error'; what: What; subjectId: string; message: string }

/** "sort my notes into chapters", "organise my resources", "group these sources by topic" */
export const wantsChapters = (q: string) =>
  /\b(chapters?|organi[sz]e|sort|group|arrange)\b/i.test(q) && /\b(notes?|sources?|resources?|files?|chapters?|everything|all)\b/i.test(q) && !/\bquiz|flashcard/i.test(q)

const WHEN = /\b(today|tomorrow|tonight|next|this|on|in|by|due|mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d{1,2}(st|nd|rd|th)?\b/i
/** "my maths exam is on Monday and physics test on the 22nd", "add my homework to the calendar", "plan my week" */
export const wantsCalendar = (q: string) =>
  !/\b(quiz|test) me\b/i.test(q) && (
    /\b(calendar|schedule|timetable|plan my (week|revision|exams?|studying))\b/i.test(q) ||
    (/\b(exams?|tests?|mocks?|homework|assignments?|deadlines?|half[- ]?yearly|finals?|papers?)\b/i.test(q) && WHEN.test(q) && /\b(my|i have|i've got|there'?s|is|are)\b/i.test(q)))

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

/** Keep only events with a real subject, a date from yesterday to a year ahead, and known chapters. */
export function cleanEvents(raw: unknown, subjects: { id: string; chapters: string[] }[], fallbackSubject: string, now = Date.now()): CalEvent[] {
  const list = (raw as { events?: unknown })?.events
  if (!Array.isArray(list)) return []
  return list.flatMap((e): CalEvent[] => {
    const x = e as Record<string, unknown>
    const m = typeof x?.date === 'string' ? x.date.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null
    if (!m) return []
    const due = new Date(+m[1], +m[2] - 1, +m[3], 9).getTime()
    if (!(due > now - 86_400_000 && due < now + 366 * 86_400_000)) return []
    const sub = subjects.find((s) => s.id === x.subjectId) ?? subjects.find((s) => s.id === fallbackSubject)
    if (!sub) return []
    const kind = normalizeTaskKind(x.kind)
    const chapters = Array.isArray(x.chapters) ? x.chapters.filter((c): c is string => typeof c === 'string' && sub.chapters.includes(c)) : []
    const title = typeof x.title === 'string' && x.title.trim() ? x.title.trim().slice(0, 60) : 'Exam'
    return [{ subjectId: sub.id, title, kind, due, ...(chapters.length ? { chapters } : {}) }]
  }).slice(0, 8)
}

/** Study sessions Blob adds before an event (the same rules the calendar uses). */
export const sessionsFor = (e: CalEvent) => (isAssessmentKind(e.kind) ? planBlobSessions({ id: 'x', subjectId: e.subjectId, title: e.title, kind: e.kind, due: e.due, done: false, blob: true }).length : 0)

let job: Job | null = null
const subs = new Set<() => void>()
const set = (j: Job | null) => { job = j; subs.forEach((f) => f()) }
export const useJob = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => job)
export const closeJob = () => set(null)
const still = (what: What, subjectId: string) => job?.step === 'thinking' && job.what === what && job.subjectId === subjectId // not closed while Blob thought

export async function planChapters(subjectId: string) {
  const s = getState()
  const subject = s.subjects.find((x) => x.id === subjectId)?.name ?? ''
  const notes = s.sources.filter((x) => x.subjectId === subjectId)
  if (notes.length < 2) return set({ step: 'error', what: 'chapters', subjectId, message: 'Add a few notes first, then I can sort them into chapters.' })
  set({ step: 'thinking', what: 'chapters', subjectId, label: `Reading your ${notes.length} notes...` })
  const list = notes.map((n) => `id ${n.id}: ${n.title}\n${n.text.replace(/\s+/g, ' ').slice(0, 300)}`).join('\n\n')
  try {
    const r = await callBrain(
      'You sort a student\'s notes into chapters, like a textbook\'s table of contents. Group notes on the same topic; use 2 to 8 chapters with short school-style names (e.g. "Algebra", "Forces and motion"), in the order they are usually taught. Every note goes in exactly one chapter. Reply with ONLY JSON: {"chapters": [{"name": string, "ids": [note ids]}]}',
      [{ role: 'user', content: `Subject: ${subject}\n\nNotes:\n${list}` }], true)
    const plan = cleanPlan(aiJson(r.text), notes.map((n) => n.id))
    if (!still('chapters', subjectId)) return
    set(plan.chapters.length ? { step: 'plan', what: 'chapters', subjectId, plan } : { step: 'error', what: 'chapters', subjectId, message: 'I could not find a good way to sort these. Try again in a moment.' })
  } catch {
    if (still('chapters', subjectId)) set({ step: 'error', what: 'chapters', subjectId, message: 'I need the internet to read your notes for this. Try again when you are online.' })
  }
}

export function applyPlan(subjectId: string, plan: Plan) {
  const s = getState()
  const chapters = s.subjects.find((x) => x.id === subjectId)?.chapters ?? []
  const to = new Map(plan.chapters.flatMap((c) => c.ids.map((id) => [id, c.name] as const)))
  const was = new Map(s.sources.filter((n) => to.has(n.id)).map((n) => [n.id, n.chapter]))
  setState((st) => ({
    ...st,
    subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters: [...new Set([...(x.chapters ?? []), ...plan.chapters.map((c) => c.name)])] } : x)),
    sources: st.sources.map((n) => (to.has(n.id) ? { ...n, chapter: to.get(n.id) } : n)),
  }))
  set({
    step: 'done', what: 'chapters', subjectId, message: `Done. Your notes are in ${plan.chapters.length} chapters.`,
    undo: () => setState((st) => ({
      ...st,
      subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters } : x)),
      sources: st.sources.map((n) => (was.has(n.id) ? { ...n, chapter: was.get(n.id) } : n)),
    })),
  })
}

/** Offline: each part of "maths exam on Monday and physics test on Friday" read by the calendar's own date reader. */
function eventsByRules(ask: string, subjectId: string): CalEvent[] {
  const s = getState()
  return ask.split(/\s*(?:,|;|\band\b|\balso\b)\s*/i).flatMap((part): CalEvent[] => {
    const p = parseTask(part, s, new Date(), undefined)
    return p.matchedDate && p.kind !== 'study' ? [{ subjectId: p.matchedSubject ? p.subjectId : subjectId, title: p.title, kind: p.kind, due: p.due, ...(p.chapter ? { chapters: [p.chapter] } : {}) }] : []
  })
}

export async function planCalendar(ask: string, subjectId: string) {
  set({ step: 'thinking', what: 'calendar', subjectId, label: 'Reading your dates...' })
  const s = getState()
  const subjects = s.subjects.map((x) => ({ id: x.id, name: x.name, chapters: chaptersOf(x.id, s) }))
  const today = new Date()
  let events: CalEvent[] = []
  try {
    const r = await callBrain(
      `You put a student's exams, tests and homework on their calendar. Today is ${today.toDateString()} (${today.toISOString().slice(0, 10)}). Work out each real date ("next Monday", "the 22nd", "in two weeks"). Their subjects (id: name, chapters): ${subjects.map((x) => `${x.id}: ${x.name}${x.chapters.length ? ` (${x.chapters.join(', ')})` : ''}`).join('; ')}. The subject they are in now is ${subjectId}. Reply with ONLY JSON: {"events": [{"subjectId": one of the ids, "title": short, e.g. "Maths exam", "kind": "test" | "exam" | "halfyearly" | "homework", "date": "YYYY-MM-DD", "chapters": [chapter names from the list it covers, or []]}]}. Only what they said; no made-up events. [] if there is no date.`,
      [{ role: 'user', content: ask }], true)
    events = cleanEvents(aiJson(r.text), subjects, subjectId)
  } catch { events = eventsByRules(ask, subjectId) }
  if (!still('calendar', subjectId)) return
  set(events.length ? { step: 'plan', what: 'calendar', subjectId, events, ask }
    : { step: 'error', what: 'calendar', subjectId, message: 'I could not find a date in that. Try "my maths exam is on Monday the 22nd".' })
}

export function applyEvents(subjectId: string, events: CalEvent[]) {
  const ids = events.flatMap((e) => addCalendarTask({ ...e, blob: isAssessmentKind(e.kind) })?.id ?? [])
  const sessions = events.reduce((n, e) => n + sessionsFor(e), 0)
  set({
    step: 'done', what: 'calendar', subjectId,
    message: `Done. ${ids.length === 1 ? 'It is' : `${ids.length} dates are`} on your calendar${sessions ? `, with ${sessions} study sessions before ${ids.length === 1 ? 'it' : 'them'}` : ''}.`,
    undo: () => ids.forEach(removeTask),
  })
}
