import { describe, expect, it } from 'vitest'
import { withChapterRenamed } from './subjects'
import type { AppState } from './types'

const base = {
  subjects: [{ id: 'm', name: 'Maths', color: 'blue', mode: 'notes', chapters: ['Algebra', 'Geometry'], looks: { Algebra: { color: 'green', symbol: 'sigma' } } }],
  sources: [{ id: 'n1', subjectId: 'm', title: 'Indices', kind: 'text', text: '', addedAt: 0, chapter: 'Algebra' }],
  tasks: [{ id: 't1', subjectId: 'm', title: 'Test', kind: 'test', due: 0, done: false, chapter: 'Algebra', chapters: ['Algebra', 'Geometry'] }],
  understanding: [{ subjectId: 'm', chapter: 'Algebra', concept: 'x', state: 'solid', note: '', streak: 1, at: 0, due: 0 }],
  journeys: { 'm::Algebra': { subjectId: 'm', chapter: 'Algebra', unlocked: 2, levels: [], xp: 5, ratingDelta: 0 } },
} as unknown as AppState

describe('withChapterRenamed', () => {
  it('renames the chapter everywhere it is used', () => {
    const s = withChapterRenamed(base, 'm', 'Algebra', ' Equations ')
    expect(s.subjects[0].chapters).toEqual(['Equations', 'Geometry'])
    expect(s.subjects[0].looks).toEqual({ Equations: { color: 'green', symbol: 'sigma' } })
    expect(s.sources[0].chapter).toBe('Equations')
    expect(s.tasks[0]).toMatchObject({ chapter: 'Equations', chapters: ['Equations', 'Geometry'] })
    expect(s.understanding![0].chapter).toBe('Equations')
    expect(s.journeys['m::Equations']).toMatchObject({ chapter: 'Equations', xp: 5 })
    expect(s.journeys['m::Algebra']).toBeUndefined()
  })
  it('refuses an empty name or one that is already a chapter', () => {
    expect(withChapterRenamed(base, 'm', 'Algebra', '  ')).toBe(base)
    expect(withChapterRenamed(base, 'm', 'Algebra', 'Geometry')).toBe(base)
  })
})

describe('deleteNote', () => {
  it('removes a note and puts it back in the same place on undo', async () => {
    const { setState, getState } = await import('./store')
    const { deleteNote, restoreNote } = await import('./subjects')
    setState((s) => ({ ...s, sources: [base.sources[0], { ...base.sources[0], id: 'n2', title: 'Two' }] }))
    const gone = deleteNote('n1')!
    expect(getState().sources.map((x) => x.id)).toEqual(['n2'])
    restoreNote(gone)
    expect(getState().sources.map((x) => x.id)).toEqual(['n1', 'n2'])
    expect(deleteNote('missing')).toBeNull()
  })
})

describe('asSample', () => {
  it('turns an old text copy of a sample note into its PDF, and leaves other notes alone', async () => {
    const { asSample, LIBRARY, libraryPdf } = await import('./library')
    const lib = LIBRARY[0]
    expect(asSample({ title: lib.title, kind: 'text', text: lib.text })).toEqual({ title: lib.title, kind: 'pdf', text: lib.text, doc: libraryPdf(lib) })
    const board = { title: lib.title, kind: 'text', text: '' } // a board Blob happened to name the same
    expect(asSample(board)).toBe(board)
  })
})
