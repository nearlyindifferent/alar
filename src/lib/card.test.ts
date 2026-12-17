import { describe, expect, it } from 'vitest'
import { cleanCard } from './blob'

describe('cleanCard', () => {
  it('keeps a good quiz and drops broken questions', () => {
    const c = cleanCard({ kind: 'quiz', questions: [
      { q: 'What is x if 2x = 12?', options: ['12', '6', '13', '21'], answer: 1, why: 'Divide both sides by 2.' },
      { q: 'Three options only', options: ['a', 'b', 'c'], answer: 0, why: '' },
      { q: 'Answer out of range', options: ['a', 'b', 'c', 'd'], answer: 4, why: '' },
      { q: 'Same option twice', options: ['a', 'a', 'c', 'd'], answer: 0, why: '' },
    ] })
    expect(c).toEqual({ kind: 'quiz', questions: [{ q: 'What is x if 2x = 12?', options: ['12', '6', '13', '21'], answer: 1, why: 'Divide both sides by 2.' }] })
  })
  it('keeps flashcards with both sides', () => {
    expect(cleanCard({ kind: 'flashcards', cards: [{ front: 'Mitosis', back: 'Two identical cells' }, { front: 'No back' }] }))
      .toEqual({ kind: 'flashcards', cards: [{ front: 'Mitosis', back: 'Two identical cells' }] })
  })
  it('rejects anything else', () => {
    expect(cleanCard(null)).toBeUndefined()
    expect(cleanCard({ kind: 'quiz', questions: [] })).toBeUndefined()
    expect(cleanCard({ kind: 'poll' })).toBeUndefined()
  })
})
