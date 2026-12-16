import { describe, expect, it, vi } from 'vitest'
import { boardRules, clozeQuiz } from '../lib/blob'
import { buildJourneyLevels, chapterSources } from '../lib/journey'
import { sampleState } from '../lib/sample'
import type { QuizQuestion } from '../lib/types'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('journey and offline quiz audit reproductions', () => {
  it('BUG-14: hard mode rotates through hard questions across levels instead of repeating hardPool[0..2] on every level (500 seeded chapters)', () => {
    const rand = mulberry32(2014)
    const total = 500
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const hardCount = Math.floor(rand() * 6) + 4 // 4..9 hard questions
      const normalCount = Math.floor(rand() * 6) + 4
      const s = sampleState(Date.now())
      s.sources = [
        { id: 'src-1', subjectId: 'phy', chapter: 'Chapter 1: Forces', title: 'Forces', kind: 'text', text: 'F = ma.', addedAt: 1 },
      ]
      const qs: QuizQuestion[] = []
      for (let h = 0; h < hardCount; h++) {
        qs.push({ id: `h-${h}`, subjectId: 'phy', topic: 'Forces', q: `Hard Q${h}?`, options: ['A', 'B', 'C', 'D'], answer: 0, why: 'w', hard: true, origin: 'notes' })
      }
      for (let n = 0; n < normalCount; n++) {
        qs.push({ id: `n-${n}`, subjectId: 'phy', topic: 'Forces', q: `Normal Q${n}?`, options: ['A', 'B', 'C', 'D'], answer: 0, why: 'w', origin: 'notes' })
      }
      s.questions = qs

      const levels = buildJourneyLevels(s, 'phy', 'Chapter 1: Forces', true)
      const lvl1 = levels[0].questions.map((q) => q.id)
      const lvl2 = levels[1].questions.map((q) => q.id)
      if (JSON.stringify(lvl1) === JSON.stringify(lvl2)) {
        failed++
        if (!minimal) minimal = { hardCount, normalCount, level1Ids: lvl1, level2Ids: lvl2 }
      }
    }

    expect(failed, `${failed}/${total} chapters had identical Level 1 and Level 2 hard-mode questions; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-15: chapterSources(s, subjectId, undefined) ("All notes") returns all subject notes even when notes have chapters', () => {
    const s = sampleState(Date.now())
    const allPhy = s.sources.filter((x) => x.subjectId === 'phy')
    expect(allPhy.length).toBeGreaterThan(0)

    const got = chapterSources(s, 'phy', undefined)
    expect(got.length, `chapterSources(sampleState, 'phy', undefined) returned ${got.length} sources out of ${allPhy.length}`).toBe(allPhy.length)
  })

  it('BUG-16: brief-note chapter still gets playable questions from subject bank instead of 0 questions across all 5 levels', () => {
    const s = sampleState(Date.now())
    s.sources.push({
      id: 'short-ch',
      subjectId: 'phy',
      chapter: 'Chapter 9: Brief',
      title: 'Quick formula',
      kind: 'text',
      text: 'Speed = distance / time.',
      addedAt: Date.now(),
    })
    const levels = buildJourneyLevels(s, 'phy', 'Chapter 9: Brief', false)
    const totalQs = levels.reduce((sum, l) => sum + l.questions.length, 0)
    expect(totalQs, `chapter with brief note got ${totalQs} total questions across 5 levels`).toBeGreaterThan(0)
  })

  it('BUG-17a: offline boardRules "answer" matches the option letter printed by "quiz me" (1,000 seeded trials)', async () => {
    const rand = mulberry32(2017)
    const spy = vi.spyOn(Math, 'random').mockImplementation(rand)
    try {
      const s = sampleState(Date.now())
      const board = 'Photosynthesis converts sunlight into chemical energy inside chloroplasts during daylight hours in green leaves.'
      const total = 1000
      let failed = 0
      let minimal: Record<string, unknown> | null = null

      for (let i = 0; i < total; i++) {
        const quizReply = await boardRules('quiz me', board, s, 'bio')
        const revealReply = await boardRules('answer', board + '\n\nBlob: ' + quizReply, s, 'bio')
        const revealMatch = revealReply.match(/The answer is ([ABCD])\) ([^.]+)\./)
        expect(revealMatch).not.toBeNull()
        const letter = revealMatch![1]
        const word = revealMatch![2]
        const displayedOption = quizReply.match(new RegExp(`${letter}\\)\\s+([^\\s\\n]+)`))?.[1]
        if (displayedOption !== word) {
          failed++
          if (!minimal) minimal = { quizReply, revealReply, expectedWordAtLetter: displayedOption, announcedWord: word }
        }
      }

      expect(failed, `${failed}/${total} offline board quiz reveals gave the WRONG letter; minimal: ${JSON.stringify(minimal)}`).toBe(0)
    } finally {
      spy.mockRestore()
    }
  })

  it('BUG-17b: clozeQuiz blanks whole words and all occurrences instead of mid-word fragments or leaking the answer', () => {
    const q1 = clozeQuiz('Hydrocarbons contain carbon dioxide and oxygen molecules everywhere in nature.', 'chem', 'Chem')[0]
    expect(q1).toBeDefined()
    const key1 = q1.options[q1.answer]
    // Must not leave a partial word like "Hydro_____s" or leak the answer elsewhere in the sentence
    expect(q1.q).not.toMatch(/[a-z]_____|_____[a-z]/i)

    const q2 = clozeQuiz('Photosynthesis happens when plants perform photosynthesis using sunlight energy inside chloroplasts.', 'bio', 'Bio')[0]
    expect(q2).toBeDefined()
    const key2 = q2.options[q2.answer]
    expect(q2.q.toLowerCase(), `clozeQuiz leaked "${key2}" in "${q2.q}"`).not.toContain(key2.toLowerCase())
    expect(key1).toBeTruthy()
  })
})
