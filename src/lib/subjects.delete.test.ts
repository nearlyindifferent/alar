import { expect, test } from 'vitest'
import { getState } from './store'
import { addSubject, addNote, deleteSubject, restoreSubject } from './subjects'

test('deleting a subject removes its notes and Undo brings them back', () => {
  const id = addSubject('Delete me', 'blue')
  const note = addNote(id)
  const u = deleteSubject(id)!
  expect(getState().subjects.some((x) => x.id === id)).toBe(false)
  expect(getState().sources.some((x) => x.id === note)).toBe(false)
  restoreSubject(u)
  expect(getState().subjects.some((x) => x.id === id)).toBe(true)
  expect(getState().sources.some((x) => x.id === note)).toBe(true)
})
