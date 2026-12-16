import { getState, setState, uid } from './store'
import type { Source, Subject, ThemeName } from './types'

/** Students make their own subjects, chapters and notes. */
export function addSubject(name: string, color: ThemeName): string {
  const sub: Subject = { id: uid(), name: name.trim() || 'New subject', color, mode: 'notes', chapters: [] }
  setState((s) => ({ ...s, subjects: [...s.subjects, sub] }))
  return sub.id
}

export function addChapter(subjectId: string, name: string) {
  const n = name.trim()
  if (!n) return
  setState((s) => ({ ...s, subjects: s.subjects.map((x) => (x.id === subjectId && !(x.chapters ?? []).includes(n) ? { ...x, chapters: [...(x.chapters ?? []), n] } : x)) }))
}

export function addNote(subjectId: string, chapter?: string): string {
  const n: Source = { id: uid(), subjectId, title: 'Untitled note', kind: 'text', text: '', addedAt: Date.now(), chapter }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

export function updateNote(id: string, patch: Partial<Pick<Source, 'title' | 'text' | 'chapter' | 'scene'>>) {
  setState((s) => ({ ...s, sources: s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
}

/** Turn a chat into a note, so a good answer is kept with the subject. */
export function noteFromChat(subjectId: string, msgs: { role: string; content: string }[], chapter?: string): string {
  const first = msgs.find((m) => m.role === 'user')?.content ?? 'Chat'
  const title = first.length > 48 ? first.slice(0, 47).trimEnd() + '…' : first
  const text = msgs.map((m) => (m.role === 'user' ? 'Q: ' : '') + m.content).join('\n\n')
  const n: Source = { id: uid(), subjectId, title, kind: 'text', text, addedAt: Date.now(), chapter }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

/** Chapters in a subject: the ones the student made plus any found on notes. */
export function chaptersOf(subjectId: string, s = getState()): string[] {
  const sub = s.subjects.find((x) => x.id === subjectId)
  const fromNotes = s.sources.filter((x) => x.subjectId === subjectId && x.chapter).map((x) => x.chapter!)
  return [...new Set([...(sub?.chapters ?? []), ...fromNotes])]
}
