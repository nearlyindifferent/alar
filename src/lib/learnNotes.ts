import { callBrain } from './blob'
import { getState, setState, uid } from './store'
import type { Source } from './types'

// Subjects Blob is writing notes for in this tab. A saved learnMaking flag without a running job (the page was reloaded) is ignored.
const running = new Set<string>()
const startedAt = new Map<string, number>()
export const isMakingLearn = (subjectId: string) => running.has(subjectId)
/** When the current making began, for the timer on the Learn start screen. */
export const learnStartedAt = (subjectId: string) => startedAt.get(subjectId) ?? Date.now()
const setMaking = (subjectId: string, on: boolean) => {
  if (on) { running.add(subjectId); startedAt.set(subjectId, Date.now()) } else running.delete(subjectId)
  setState((st) => ({ ...st, subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, learnMaking: on || undefined } : x)) }))
}
// Sample subjects already come with their notes, so their levels need no AI: a short wait with the timer, then the levels.
export const SAMPLE_WAIT = 8000
const isSampleSubject = (subjectId: string) => getState().sources.some((x) => x.subjectId === subjectId && x.id.startsWith('lib-'))

export interface LearnNote { chapter: string; title: string; text: string }

/** Read Blob's reply: {"notes": [{chapter, title, text}]}, tolerating code fences. Keeps 2 to 6 well-formed notes. */
export function parseLearnNotes(reply: string): LearnNote[] {
  const raw = reply.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()
  let data: unknown
  try { data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) } catch { return [] }
  const notes = (data as { notes?: unknown })?.notes
  if (!Array.isArray(notes)) return []
  return notes
    .map((n) => n as Partial<LearnNote>)
    .filter((n) => typeof n.chapter === 'string' && typeof n.title === 'string' && typeof n.text === 'string' && n.text.trim().length > 40)
    .slice(0, 6)
    .map((n) => ({ chapter: n.chapter!.trim().slice(0, 60), title: n.title!.trim().slice(0, 80), text: n.text!.trim() }))
}

/** Learn's first step: Blob writes a few short study notes for the subject (from its files, if any), one chapter each.
 *  They are saved as ordinary notes, so Learn builds its levels from them. Throws when Blob cannot be reached. */
export async function makeLearnNotes(subjectId: string): Promise<number> {
  const s = getState()
  const sub = s.subjects.find((x) => x.id === subjectId)
  if (!sub) return 0
  if (isSampleSubject(subjectId)) {
    setMaking(subjectId, true)
    await new Promise((r) => setTimeout(r, SAMPLE_WAIT))
    running.delete(subjectId)
    setState((st) => ({ ...st, subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, learnReady: true, learnMaking: undefined } : x)) }))
    return 0
  }
  const material = s.sources
    .filter((x) => x.subjectId === subjectId && x.text.trim())
    .slice(0, 6)
    .map((x) => `# ${x.title}\n${x.text.slice(0, 1500)}`)
    .join('\n\n')
  const system = `You write short study notes for a school student (${s.settings.level ?? 'Cambridge O Level / IGCSE'}) in ${sub.name}. ` +
    'Reply with ONLY JSON: {"notes": [{"chapter": a 1 to 4 word topic name, "title": the note title, "text": 150 to 220 words of plain text}]}. ' +
    'Write 3 to 5 notes, each on a different topic, in the order a teacher would teach them. Each text: the key ideas and definitions, one short worked example, ' +
    'and one common mistake to avoid. Plain sentences, British English, no markdown, no bullet symbols.' +
    (material ? ' Base the notes on the student\'s own material below; cover what it covers.' : ' Cover the most important early topics of the syllabus.')
  const flag = (on: boolean) => setMaking(subjectId, on)
  flag(true)
  let r: Awaited<ReturnType<typeof callBrain>>
  try { r = await callBrain(system, [{ role: 'user', content: material ? `My material:\n\n${material}` : `Make my first ${sub.name} notes.` }], true, true) } catch (e) { flag(false); throw e }
  const notes = parseLearnNotes(r.text)
  if (!notes.length) { flag(false); throw new Error('no notes') }
  const now = Date.now()
  running.delete(subjectId)
  setState((st) => {
    const subject = st.subjects.find((x) => x.id === subjectId)
    if (!subject) return st
    const chapters = [...(subject.chapters ?? [])]
    for (const n of notes) if (!chapters.includes(n.chapter)) chapters.push(n.chapter)
    const made: Source[] = notes.map((n, i) => ({ id: uid(), subjectId, title: n.title, kind: 'text', text: n.text, addedAt: now + i, chapter: n.chapter }))
    return {
      ...st,
      subjects: st.subjects.map((x) => (x.id === subjectId ? { ...x, chapters, learnReady: true, learnMaking: undefined } : x)),
      sources: [...st.sources, ...made],
    }
  })
  return notes.length
}
