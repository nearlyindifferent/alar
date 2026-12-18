// Blob's agentic jobs, done like a chat agent asking permission: Blob writes its plan on the board as a card,
// the student approves it there (or not), and it can be undone. Jobs: sort the notes into chapters; put exams
// and homework on the calendar. The card keeps everything it needs, so it still works after a reload.
import { aiJson, callBrain } from './blob'
import { addCalendarTask, parseTask, removeTask } from './actions'
import { isAssessmentKind, normalizeTaskKind, planBlobSessions, shortChapterName } from './calendar'
import { getState, setState } from './store'
import { chaptersOf } from './subjects'
import type { TaskKind } from './types'
import type { PlanProposal } from './plan'

export interface Plan { chapters: { name: string; ids: string[] }[] }
export interface CalEvent { subjectId: string; title: string; kind: TaskKind; due: number; chapters?: string[] }
export type Proposal = ({ what: 'chapters'; plan: Plan } | { what: 'calendar'; events: CalEvent[] } | PlanProposal) & { note?: string }
/** Blob's one line on what it assumed ("I took the 28th as 28 December"), if the model gave one. */
const noteOf = (raw: unknown) => { const n = (raw as { note?: unknown })?.note; return typeof n === 'string' && n.trim() ? { note: n.trim().replace(/\s*\u2014\s*/g, ', ').slice(0, 140) } : {} }
export type ChapterUndo = { chapters: string[]; was: Record<string, string | null> }

/** "sort my notes into chapters", "organise my resources", "group these sources by topic" */
export const wantsChapters = (q: string) =>
  /\b(chapters?|organi[sz]e|sort|group|arrange)\b/i.test(q) && /\b(notes?|sources?|resources?|files?|chapters?|everything|all)\b/i.test(q) && !/\bquiz|flashcard/i.test(q)

const WHEN = /\b(today|tomorrow|tonight|next|this|on|in|by|due|mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d{1,2}(st|nd|rd|th)?\b/i
/** "my maths exam is on Monday and physics test on the 22nd", "add my homework to the calendar", "plan my week" */
export const wantsCalendar = (q: string) =>
  !/\b(quiz|test) me\b/i.test(q) && (
    // A question about an exam ("what will come in my test on this?") is for Blob to answer, not a date to file.
    /\b(calendar|schedule|timetable|plan my (week|revision|exams?|studying))\b/i.test(q) ||
    (/\b(exams?|tests?|mocks?|homework|assignments?|deadlines?|half[- ]?yearly|finals?|papers?)\b/i.test(q) && WHEN.test(q) && /\b(my|i have|i've got|there'?s|is|are)\b/i.test(q) && !/^\s*(what|which|how|why|who|explain|can|could|will|would|should|do|does|is|are)\b|\?\s*$/i.test(q)))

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

const chapterKey = (name: string) => shortChapterName(name).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '')
/** The chapter that already exists for a proposed name: "Simultaneous equations" is "Chapter 2: Simultaneous equations", "Quadratic equations" is "Quadratics". */
export function sameChapter(name: string, existing: string[]): string | undefined {
  const k = chapterKey(name)
  if (!k) return undefined
  return existing.find((e) => chapterKey(e) === k) ?? existing.find((e) => { const x = chapterKey(e); return x.length >= 5 && (k.startsWith(x) || x.startsWith(k)) })
}

/** Use the student's existing chapter names wherever Blob means the same chapter, and merge any that end up the same. */
export function reuseChapters(plan: Plan, existing: string[]): Plan {
  const out: Plan['chapters'] = []
  for (const c of plan.chapters) {
    const name = sameChapter(c.name, existing) ?? shortChapterName(c.name)
    const had = out.find((o) => o.name === name)
    if (had) had.ids.push(...c.ids)
    else out.push({ name, ids: [...c.ids] })
  }
  return { chapters: out }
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

/** Blob reads the subject's notes and proposes chapters. A string is Blob's reason it cannot. */
export async function proposeChapters(subjectId: string): Promise<Proposal | string> {
  const s = getState()
  const subject = s.subjects.find((x) => x.id === subjectId)?.name ?? ''
  const notes = s.sources.filter((x) => x.subjectId === subjectId)
  if (notes.length < 2) return 'Add a few notes first, then I can sort them into chapters.'
  const list = notes.map((n) => `id ${n.id}: ${n.title}${n.chapter ? ` (now in "${n.chapter}")` : ''}\n${n.text.replace(/\s+/g, ' ').slice(0, 300)}`).join('\n\n')
  const existing = chaptersOf(subjectId, s)
  try {
    const r = await callBrain(
      'You sort a student\'s notes into chapters, like a textbook\'s table of contents. Group notes on the same topic; use 2 to 8 chapters with short school-style names (e.g. "Algebra", "Forces and motion"), in the order they are usually taught. Every note goes in exactly one chapter. Names are the topic only, never numbered ("Simultaneous equations", not "Chapter 2: Simultaneous equations"). If the student already has a chapter for a topic, use that chapter\'s exact name instead of making a new one; never make two chapters for the same topic. Reply with ONLY JSON: {"chapters": [{"name": string, "ids": [note ids]}], "note": one short sentence on how you grouped them or anything you assumed, in your own voice ("I put the vectors notes with geometry.")}',
      [{ role: 'user', content: `Subject: ${subject}\n\n${existing.length ? `Chapters they already have: ${existing.map((c) => `"${c}"`).join(', ')}\n\n` : ''}Notes:\n${list}` }], true)
    const j = aiJson(r.text)
    const plan = reuseChapters(cleanPlan(j, notes.map((n) => n.id)), existing)
    return plan.chapters.length ? { what: 'chapters', plan, ...noteOf(j) } : 'I could not find a good way to sort these. Ask me again in a moment.'
  } catch { return 'I need the internet to read your notes for this. Ask me again when you are online.' }
}

export function applyPlan(subjectId: string, plan: Plan): ChapterUndo {
  const s = getState()
  const to = new Map(plan.chapters.flatMap((c) => c.ids.map((id) => [id, c.name] as const)))
  const undo: ChapterUndo = { chapters: s.subjects.find((x) => x.id === subjectId)?.chapters ?? [], was: Object.fromEntries(s.sources.filter((n) => to.has(n.id)).map((n) => [n.id, n.chapter ?? null])) }
  setState((st) => {
    const sources = st.sources.map((n) => (to.has(n.id) ? { ...n, chapter: to.get(n.id) } : n))
    // A chapter whose notes all moved away goes, so no old copy is left behind. Chapters that were already empty stay.
    const had = new Set(st.sources.filter((n) => n.subjectId === subjectId && n.chapter).map((n) => n.chapter!))
    const has = new Set(sources.filter((n) => n.subjectId === subjectId && n.chapter).map((n) => n.chapter!))
    const keep = (c: string) => has.has(c) || !had.has(c)
    return {
      ...st,
      subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters: [...new Set([...(x.chapters ?? []).filter(keep), ...plan.chapters.map((c) => c.name)])] } : x)),
      sources,
    }
  })
  return undo
}

export function undoPlan(subjectId: string, u: ChapterUndo) {
  setState((st) => ({
    ...st,
    subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters: u.chapters } : x)),
    sources: st.sources.map((n) => (n.id in u.was ? { ...n, chapter: u.was[n.id] ?? undefined } : n)),
  }))
}

/** Offline: each part of "maths exam on Monday and physics test on Friday" read by the calendar's own date reader. */
function eventsByRules(ask: string, subjectId: string): CalEvent[] {
  const s = getState()
  return ask.split(/\s*(?:,|;|\band\b|\balso\b)\s*/i).flatMap((part): CalEvent[] => {
    const p = parseTask(part, s, new Date(), undefined)
    return p.matchedDate && p.kind !== 'study' ? [{ subjectId: p.matchedSubject ? p.subjectId : subjectId, title: p.title, kind: p.kind, due: p.due, ...(p.chapter ? { chapters: [p.chapter] } : {}) }] : []
  })
}

/** Blob reads the dates the student said and proposes calendar entries. A string is Blob's reason it cannot. */
export async function proposeCalendar(ask: string, subjectId: string): Promise<Proposal | string> {
  const s = getState()
  const subjects = s.subjects.map((x) => ({ id: x.id, name: x.name, chapters: chaptersOf(x.id, s) }))
  const today = new Date()
  let events: CalEvent[]
  let note = {}
  try {
    const r = await callBrain(
      `You put a student's exams, tests and homework on their calendar. Today is ${today.toDateString()} (${today.toISOString().slice(0, 10)}). Work out each real date ("next Monday", "the 22nd", "in two weeks"). Their subjects (id: name, chapters): ${subjects.map((x) => `${x.id}: ${x.name}${x.chapters.length ? ` (${x.chapters.join(', ')})` : ''}`).join('; ')}. The subject they are in now is ${subjectId}. Reply with ONLY JSON: {"events": [{"subjectId": one of the ids, "title": short, e.g. "Maths exam", "kind": "test" | "exam" | "halfyearly" | "homework", "date": "YYYY-MM-DD", "chapters": [chapter names from the list it covers, or []]}]}. Only what they said; no made-up events. [] if there is no date. Also "note": one short sentence on anything you assumed, in your own voice ("I took the 28th as 28 December."), or "".`,
      [{ role: 'user', content: ask }], true)
    const j = aiJson(r.text)
    events = cleanEvents(j, subjects, subjectId)
    note = noteOf(j)
  } catch { events = eventsByRules(ask, subjectId) }
  return events.length ? { what: 'calendar', events, ...note } : 'I could not find a date in that. Try "my maths exam is on Monday the 22nd".'
}

/** Adds the events (with Blob's study sessions before exams) and returns their ids, for undo. */
export const applyEvents = (events: CalEvent[]) => events.flatMap((e) => addCalendarTask({ ...e, blob: isAssessmentKind(e.kind) })?.id ?? [])
export const undoEvents = (ids: string[]) => ids.forEach(removeTask)
