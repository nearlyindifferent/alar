import { describe, expect, it } from 'vitest'
import { parseLearnNotes } from './learnNotes'
import { withSamples } from './sampleStudent'
import { sampleState } from './sample'

const long = 'Forces change how things move. A resultant force is the single force with the same effect as all the forces together.'

describe('Learn notes', () => {
  it('reads Blob\'s notes, even in a code fence, and drops broken ones', () => {
    const reply = '```json\n{"notes":[{"chapter":"Forces","title":"Resultant force","text":"' + long + '"},{"chapter":"x","title":"y","text":"short"},{"title":"no chapter","text":"' + long + '"}]}\n```'
    expect(parseLearnNotes(reply)).toEqual([{ chapter: 'Forces', title: 'Resultant force', text: long }])
    expect(parseLearnNotes('not json')).toEqual([])
  })
})

describe('Sample subjects', () => {
  it('gives the four subjects their PDFs, Learn to start and study data, and keeps an own non-sample subject', () => {
    const own = { id: 'own', name: 'History', color: 'red' as const, mode: 'notes' as const }
    const s = withSamples(sampleState(Date.now()), sampleState(0).settings, own)
    expect(s.subjects.map((x) => x.name)).toEqual(['Mathematics', 'Physics', 'Chemistry', 'Biology', 'History'])
    expect(s.subjects.slice(0, 4).every((x) => !x.learnReady)).toBe(true) // Learn is made on Start learning (a short wait for samples)
    expect(s.sources.length).toBeGreaterThanOrEqual(24)
    expect(s.sources.every((x) => x.kind === 'pdf' && x.doc?.endsWith('.pdf'))).toBe(true)
    expect(s.understanding?.some((u) => u.state === 'shaky')).toBe(true)
    const physicsOwn = withSamples(sampleState(Date.now()), sampleState(0).settings, { ...own, name: 'Physics' })
    expect(physicsOwn.subjects).toHaveLength(4)
  })
})

describe('Sample chapters', () => {
  it('files every sample PDF into one of three chapters per subject', () => {
    const s = withSamples(sampleState(Date.now()), sampleState(0).settings)
    for (const sub of s.subjects) {
      expect(sub.chapters).toHaveLength(3)
      const mine = s.sources.filter((x) => x.subjectId === sub.id)
      expect(mine.every((x) => x.chapter && sub.chapters!.includes(x.chapter))).toBe(true)
    }
  })
})
