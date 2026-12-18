// The Plan panel: one study plan per subject, a short checklist of what to learn, practise and test.
// Blob writes it as a card on a board (like the calendar job); Approve puts it in the panel.
import { aiJson, callBrain } from './blob'
import { chaptersOf } from './subjects'
import { getState, setState, uid } from './store'
import type { PlanStep, PlanStepKind, StudyPlan } from './types'

const KINDS: PlanStepKind[] = ['teach', 'practice', 'quiz', 'flashcards', 'levels', 'test', 'other']

/** "make me a study plan for quadratics", "add flashcards to my plan", "give me a checklist" */
export const wantsPlan = (q: string) =>
  /\b(study|revision|learning)\s+plan\b|\b(make|create|build|give|write|set ?up|need|want)\b.{0,24}\bplan\b|\bplan\s+(for|to learn|to study|on)\b|\b(my|the|this)\s+plan\b|\bcheck ?list\b|\bto-?do list\b|\broad ?map\b/i.test(q)
  && !/\b(calendar|timetable|schedule)\b/i.test(q)

/** Keep only steps with a title and a known kind; 2 to 10 of them. */
export function cleanStudyPlan(raw: unknown, old?: StudyPlan): StudyPlan | null {
  const r = raw as { goal?: unknown; about?: unknown; steps?: unknown }
  const steps: PlanStep[] = (Array.isArray(r?.steps) ? r.steps : []).flatMap((x): PlanStep[] => {
    const s = x as { title?: unknown; kind?: unknown }
    const title = typeof s?.title === 'string' ? s.title.replace(/\s*\u2014\s*/g, ', ').trim().slice(0, 70) : ''
    if (!title) return []
    const kind = KINDS.includes(s.kind as PlanStepKind) ? s.kind as PlanStepKind : 'other'
    const was = old?.steps.find((o) => o.title.toLowerCase() === title.toLowerCase()) // a step kept in a changed plan stays ticked
    return [{ id: was?.id ?? uid(), title, kind, done: was?.done ?? false }]
  }).slice(0, 10)
  if (steps.length < 2) return null
  const text = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/\s*\u2014\s*/g, ', ').trim().slice(0, n) : '')
  return { goal: text(r.goal, 40) || 'My plan', about: text(r.about, 140), steps }
}

/** Offline: a plan from the topic named in the ask ("study plan for quadratics"). */
export function planByRules(ask: string, subjectName: string): StudyPlan {
  const topic = (ask.match(/\b(?:for|on|about|to learn|to study)\s+(?:the\s+|my\s+)?([a-z0-9' -]{3,40})/i)?.[1] ?? subjectName).replace(/\b(please|thanks?)\b.*$/i, '').trim()
  const T = topic.charAt(0).toUpperCase() + topic.slice(1)
  return cleanStudyPlan({
    goal: T, about: `Understand ${topic}, practise it, then prove it in a final test.`,
    steps: [
      { title: `Learn the key ideas of ${topic}`, kind: 'teach' },
      { title: `Practise ${topic} questions`, kind: 'practice' },
      { title: 'Take a quick quiz', kind: 'quiz' },
      { title: 'Review with flashcards', kind: 'flashcards' },
      { title: `Final test on ${topic} with Blob`, kind: 'test' },
    ],
  })!
}

export type PlanProposal = { what: 'plan'; study: StudyPlan }

/** Blob writes the plan for the board card. A string is Blob's reason it cannot. */
export async function proposePlan(ask: string, subjectId: string): Promise<PlanProposal & { note?: string }> {
  const s = getState()
  const sub = s.subjects.find((x) => x.id === subjectId)
  const name = sub?.name ?? 'this subject'
  const chapters = chaptersOf(subjectId, s)
  const notes = s.sources.filter((n) => n.subjectId === subjectId).map((n) => n.title).slice(0, 20)
  const due = s.tasks.filter((t) => t.subjectId === subjectId && !t.done).map((t) => `${t.title} on ${new Date(t.due).toDateString()}`).slice(0, 5)
  try {
    const r = await callBrain(
      `You make a short, clear study plan for a school student (O Level / IGCSE age) in ${name}. Their chapters: ${chapters.join(', ') || 'none yet'}. Their notes: ${notes.join(', ') || 'none yet'}. Coming up: ${due.join('; ') || 'nothing'}.${sub?.plan ? ` Their current plan: ${JSON.stringify({ goal: sub.plan.goal, steps: sub.plan.steps.map((x) => x.title) })}. If they ask to change it, return the whole updated plan.` : ''}
Reply with ONLY JSON: {"goal": the topic in 1 to 3 words, e.g. "Quadratics", "about": one plain sentence on what they will be able to do, "steps": [{"title": a short plain action under 45 characters, e.g. "Learn the quadratic formula", "Practise 20 quadratic questions", "Take a quiz on factorising", "Review with flashcards", "Finish the 3 Learn units", "Final test with Blob", "kind": "teach" | "practice" | "quiz" | "flashcards" | "levels" | "test" | "other"}], "note": "" or one short sentence on anything you assumed}.
4 to 7 steps in a sensible order: understand first (teach), then practise, then check (quiz, flashcards), the Learn levels ("levels") only if they have notes, and end with a final test with Blob ("test"). Numbers in practice steps make them concrete. Simple words a 13 year old understands. No emoji, no dashes.`,
      [{ role: 'user', content: ask }], true)
    const j = aiJson(r.text)
    const plan = cleanStudyPlan(j, sub?.plan)
    const note = (j as { note?: unknown })?.note
    if (plan) return { what: 'plan', study: plan, ...(typeof note === 'string' && note.trim() ? { note: note.trim().slice(0, 140) } : {}) }
  } catch { /* offline: a plain plan below */ }
  return { what: 'plan', study: planByRules(ask, name) }
}

const edit = (subjectId: string, f: (p: StudyPlan | undefined) => StudyPlan | undefined) =>
  setState((s) => ({ ...s, subjects: s.subjects.map((x) => (x.id === subjectId ? { ...x, plan: f(x.plan) } : x)) }))

/** Puts a plan in the panel; returns the old one, for Undo. */
export function setPlan(subjectId: string, plan: StudyPlan | undefined): StudyPlan | undefined {
  const was = getState().subjects.find((x) => x.id === subjectId)?.plan
  edit(subjectId, () => plan)
  return was
}
export const toggleStep = (subjectId: string, id: string) =>
  edit(subjectId, (p) => p && { ...p, steps: p.steps.map((x) => (x.id === id ? { ...x, done: !x.done } : x)) })
export const removeStep = (subjectId: string, id: string) =>
  edit(subjectId, (p) => p && { ...p, steps: p.steps.filter((x) => x.id !== id) })
export function addStep(subjectId: string, title: string) {
  const t = title.trim().slice(0, 70)
  if (!t) return
  const kind: PlanStepKind = /\bflash ?cards?\b/i.test(t) ? 'flashcards' : /\bquiz/i.test(t) ? 'quiz' : /\b(final )?test\b|\bexam\b|\bmock\b/i.test(t) ? 'test'
    : /\bpractis|\bpractic|\bquestions?\b|\bexercise|\bsums?\b/i.test(t) ? 'practice' : /\blevels?\b|\bunits?\b|\blearn tab\b/i.test(t) ? 'levels' : /\blearn|\bunderstand|\bread|\bexplain/i.test(t) ? 'teach' : 'other'
  edit(subjectId, (p) => ({ goal: p?.goal ?? (getState().subjects.find((x) => x.id === subjectId)?.name ?? 'My plan'), about: p?.about ?? '', steps: [...(p?.steps ?? []), { id: uid(), title: t, kind, done: false }] }))
}

/** What a step's button says and what Blob is asked when it is pressed ('levels' opens Learn). */
export function stepAction(step: PlanStep): { label: string; ask?: string } | null {
  const t = step.title
  switch (step.kind) {
    case 'teach': return { label: 'Teach me', ask: `Teach me this step by step: ${t}` }
    case 'practice': return { label: 'Practise', ask: `Give me practice questions for: ${t}. Written questions with worked answers.` }
    case 'quiz': return { label: 'Quiz me', ask: `Quiz me: ${t}` }
    case 'flashcards': return { label: 'Flashcards', ask: `Make flashcards for: ${t}` }
    case 'test': return { label: 'Test me', ask: `Test me: ${t}. 8 exam style questions, mixed.` }
    case 'levels': return { label: 'Open Learn' }
    default: return null
  }
}
