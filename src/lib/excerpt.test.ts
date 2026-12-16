import { describe, expect, it } from 'vitest'
import { excerpt, pieces, spread } from './blob'

// A 60-page style text: filler about forces, with one paragraph about refraction far past the first 3000 characters.
const filler = Array.from({ length: 80 }, (_, i) => `Page ${i}. Forces act on objects and change their motion. Newton described this carefully.`).join('\n\n')
const book = `${filler}\n\nRefraction happens when light bends as it passes from air into glass, because its speed changes.\n\n${filler}`

describe('finding the right part of long notes', () => {
  it('sends the paragraph that matches the question, not just the start', () => {
    expect(book.indexOf('Refraction')).toBeGreaterThan(3000)
    const out = excerpt(book, 'Why does light bend in glass?')
    expect(out.length).toBeLessThanOrEqual(3000)
    expect(out).toContain('Refraction happens')
  })
  it('falls back to the start when nothing matches, and leaves short notes whole', () => {
    expect(excerpt(book, 'hello')).toBe(book.slice(0, 3000))
    expect(excerpt('Short notes.', 'anything')).toBe('Short notes.')
  })
  it('quizzes reach the end of a long text', () => {
    const long = book + '\n\n' + filler.replace(/Forces act on objects/g, 'Waves carry energy')
    const out = spread(long, 12000)
    expect(out.length).toBeLessThanOrEqual(12000)
    expect(out).toContain('Waves carry energy') // the last third of the text is quizzed too
  })
  it('cuts text with no full stops into bounded pieces', () => {
    expect(Math.max(...pieces('word '.repeat(2000)).map((p) => p.length))).toBeLessThanOrEqual(1200)
  })
})
