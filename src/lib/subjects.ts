import { getState, setState, uid } from './store'
import { freeShape } from '../components/SubjectShape'
import type { AppState, ChapterLook, Source, Subject, ThemeName } from './types'

/** Students make their own subjects, chapters and notes. */
export function addSubject(name: string, color: ThemeName, shape?: string): string {
  const sub: Subject = { id: uid(), name: name.trim() || 'New subject', color, mode: 'notes', chapters: [] }
  setState((s) => ({ ...s, subjects: [...s.subjects, { ...sub, shape: shape ?? freeShape(s.subjects) }] }))
  return sub.id
}

/** Change a subject's name, colour or shape (the pen on its card). An empty name keeps the old one. */
export function updateSubject(id: string, patch: Partial<Pick<Subject, 'name' | 'color' | 'shape'>>) {
  const name = patch.name?.trim()
  setState((s) => ({ ...s, subjects: s.subjects.map((x) => (x.id === id ? { ...x, ...patch, name: name || x.name } : x)) }))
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

/** A notes page: typed like a document (headings, bullets, checklists), not drawn. blocks: the BlockNote document as JSON. */
export function addPage(subjectId: string, chapter?: string, blocks?: unknown[], title = 'Untitled page', text = ''): string {
  const n: Source = { id: uid(), subjectId, title, kind: 'page', text, addedAt: Date.now(), chapter, ...(blocks?.length ? { blocks: JSON.stringify(blocks) } : {}) }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

/** A file the student added (PDF, photo or text), already read into text. */
export function addSource(subjectId: string, f: { title: string; kind: 'pdf' | 'text'; text: string; doc?: string }, chapter?: string): string {
  const n: Source = { id: uid(), subjectId, title: f.title, kind: f.kind, text: f.text, addedAt: Date.now(), chapter, ...(f.doc ? { doc: f.doc } : {}) }
  setState((s) => ({ ...s, sources: [...s.sources, n] }))
  return n.id
}

export function updateNote(id: string, patch: Partial<Pick<Source, 'title' | 'text' | 'chapter' | 'scene' | 'files' | 'reading' | 'original' | 'autoTitle' | 'blocks'>>) {
  setState((s) => ({ ...s, sources: s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
}

/** Chapters in a subject: the ones the student made plus any found on notes. */
export function chaptersOf(subjectId: string, s = getState()): string[] {
  const sub = s.subjects.find((x) => x.id === subjectId)
  const fromNotes = s.sources.filter((x) => x.subjectId === subjectId && x.chapter).map((x) => x.chapter!)
  return [...new Set([...(sub?.chapters ?? []), ...fromNotes])]
}

/** Rename a chapter everywhere it is used: the subject, its notes, work, what Blob knows, Learn progress and its look. */
export function withChapterRenamed(s: AppState, subjectId: string, from: string, to: string): AppState {
  const name = to.trim()
  if (!name || name === from || chaptersOf(subjectId, s).includes(name)) return s
  const swap = (c?: string) => (c === from ? name : c)
  const journeys = Object.fromEntries(Object.entries(s.journeys ?? {}).map(([k, j]) =>
    j.subjectId === subjectId && j.chapter === from ? [`${subjectId}::${name}`, { ...j, chapter: name }] : [k, j]))
  return {
    ...s,
    subjects: s.subjects.map((x) => {
      if (x.id !== subjectId) return x
      const looks = x.looks && from in x.looks ? Object.fromEntries(Object.entries(x.looks).map(([k, v]) => [k === from ? name : k, v])) : x.looks
      return { ...x, chapters: (x.chapters ?? []).map((c) => swap(c)!), ...(looks ? { looks } : {}) }
    }),
    sources: s.sources.map((x) => (x.subjectId === subjectId && x.chapter === from ? { ...x, chapter: name } : x)),
    tasks: s.tasks.map((x) => (x.subjectId === subjectId && (x.chapter === from || x.chapters?.includes(from))
      ? { ...x, chapter: swap(x.chapter), ...(x.chapters ? { chapters: x.chapters.map((c) => swap(c)!) } : {}) } : x)),
    ...(s.understanding ? { understanding: s.understanding.map((u) => (u.subjectId === subjectId && u.chapter === from ? { ...u, chapter: name } : u)) } : {}),
    journeys,
  }
}

export function renameChapter(subjectId: string, from: string, to: string) {
  setState((s) => withChapterRenamed(s, subjectId, from, to))
}

export function setChapterLook(subjectId: string, chapter: string, look: ChapterLook) {
  setState((s) => ({ ...s, subjects: s.subjects.map((x) => (x.id === subjectId ? { ...x, looks: { ...x.looks, [chapter]: { ...x.looks?.[chapter], ...look } } } : x)) }))
}

/** Delete a note or file for good. Returns it (and where it was) so the student can undo straight away. */
export function deleteNote(id: string): { note: Source; at: number } | null {
  const s = getState()
  const at = s.sources.findIndex((x) => x.id === id)
  if (at < 0) return null
  setState((st) => ({ ...st, sources: st.sources.filter((x) => x.id !== id) }))
  return { note: s.sources[at], at }
}

export function restoreNote({ note, at }: { note: Source; at: number }) {
  setState((st) => (st.sources.some((x) => x.id === note.id) ? st : { ...st, sources: [...st.sources.slice(0, at), note, ...st.sources.slice(at)] }))
}

export type SubjectUndo = { at: number; subject: Subject; removed: Record<string, unknown[]> }
/** Deletes a subject and everything filed under it (notes, tasks, quizzes...). Returns what Undo needs. */
export function deleteSubject(id: string): SubjectUndo | null {
  const s = getState()
  const at = s.subjects.findIndex((x) => x.id === id)
  if (at < 0) return null
  const removed: Record<string, unknown[]> = {}
  const next: Record<string, unknown> = { ...s, subjects: s.subjects.filter((x) => x.id !== id) }
  for (const [k, v] of Object.entries(s)) {
    if (k === 'subjects' || !Array.isArray(v)) continue
    const gone = v.filter((x) => (x as { subjectId?: string })?.subjectId === id)
    if (gone.length) { removed[k] = gone; next[k] = v.filter((x) => !gone.includes(x)) }
  }
  setState(() => next as unknown as AppState)
  return { at, subject: s.subjects[at], removed }
}

export function restoreSubject(u: SubjectUndo) {
  setState((st) => {
    if (st.subjects.some((x) => x.id === u.subject.id)) return st
    const next: Record<string, unknown> = { ...st, subjects: [...st.subjects.slice(0, u.at), u.subject, ...st.subjects.slice(u.at)] }
    for (const [k, gone] of Object.entries(u.removed)) next[k] = [...((st as unknown as Record<string, unknown[]>)[k] ?? []), ...gone]
    return next as unknown as AppState
  })
}
