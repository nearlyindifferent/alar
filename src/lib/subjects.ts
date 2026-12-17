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
  const n: Source = { id: uid(), subjectId, title: 'Untitled note', kind: 'text', text: '', addedAt: Date.now(), chapter, autoTitle: true }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

/** A file the student added (PDF, photo or text), already read into text. */
export function addSource(subjectId: string, f: { title: string; kind: 'pdf' | 'text'; text: string; doc?: string }, chapter?: string): string {
  const n: Source = { id: uid(), subjectId, title: f.title, kind: f.kind, text: f.text, addedAt: Date.now(), chapter, ...(f.doc ? { doc: f.doc } : {}) }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

export function updateNote(id: string, patch: Partial<Pick<Source, 'title' | 'text' | 'chapter' | 'scene' | 'files' | 'reading' | 'original' | 'autoTitle'>>) {
  setState((s) => ({ ...s, sources: s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
}

/** Chapters in a subject: the ones the student made plus any found on notes. */
export function chaptersOf(subjectId: string, s = getState()): string[] {
  const sub = s.subjects.find((x) => x.id === subjectId)
  const fromNotes = s.sources.filter((x) => x.subjectId === subjectId && x.chapter).map((x) => x.chapter!)
  return [...new Set([...(sub?.chapters ?? []), ...fromNotes])]
}
