import { expect, test } from 'vitest'
import {
  answerXp,
  blankParts,
  buildJourneyLevels,
  buildWarmUp,
  calcStars,
  chapterSources,
  DEFAULT_RATING,
  formatDelta,
  getJourney,
  MIN_RATING,
  recordLevelFinish,
  resetChapterJourney,
  saveUnitStart,
  startsHard,
  emphasiseKeywords,
  updateRating,
} from './journey'
import { sampleState } from './sample'
import { clozeQuiz } from './blob'
import { getState, resetToSample } from './store'
import type { AppState } from './types'

test('blank detection handles literal slots, repeated words and real clozeQuiz output', () => {
  expect(blankParts('What is x_1 or x__2?')).toBeNull()
  expect(blankParts('___ is also _____.')).toEqual(['', ' is also ', '.'])
  // A lone sentence has no other terms to offer as wrong options, so give it a few defined ones.
  const [q] = clozeQuiz('Mitochondria release energy during aerobic respiration.\nRibosomes: make proteins.\nChloroplasts: absorb light.\nNucleus: holds the DNA.', 'bio', 'Cells')
  expect(blankParts(q.q)).toEqual(['', ' release energy during aerobic respiration.'])
})

test('only confident learners start in hard mode', () => {
  expect(startsHard()).toBe(false)
  expect(startsHard('new')).toBe(false)
  expect(startsHard('some')).toBe(false)
  expect(startsHard('well')).toBe(true)
  expect(startsHard('teach')).toBe(true)
})

test('warm-up stays inside the unit and puts hard questions first for confident learners', () => {
  const s = sampleState(Date.now())
  const unit = 'Chapter 1: Quadratics'
  const level = buildJourneyLevels(s, 'math', unit, true)[0]
  const warm = buildWarmUp(s, 'math', unit, level, true)
  expect(warm).toHaveLength(3)
  expect(warm[0].hard).toBe(true)
  expect(new Set(warm.map(q => q.q)).size).toBe(3)
  expect(warm.every(q => q.topic.includes('Quadratics'))).toBe(true)
  expect(chapterSources(s, 'math', 'Missing')).toHaveLength(0)
  expect(buildWarmUp(s, 'math', 'Missing', level, false)).toEqual([])
})

test('saved answers and a zero warm-up score survive a replay without changing game stats', () => {
  resetToSample()
  const before = getState()
  const start = { familiarity: 'well', purpose: 'homework', warmUpScore: 0 } as const
  saveUnitStart('bio', 'Cells', start)
  resetChapterJourney('bio', 'Cells')
  const after = getState()
  expect(getJourney(after, 'bio', 'Cells').start).toEqual(start)
  expect(getJourney(after, 'bio', 'Plants').start).toBeUndefined()
  expect(after.attempts).toEqual(before.attempts)
  expect(after.xp).toBe(before.xp)
  expect(after.rating).toBe(before.rating)
})

test('reading emphasis preserves existing bold text and maths', () => {
  const level = buildJourneyLevels(sampleState(Date.now()), 'bio')[0]
  expect(emphasiseKeywords('**Cells** have mitochondria. $cells$ and cells.', level.questions))
    .toBe('**Cells** have **mitochondria**. $cells$ and **cells**.')
})

test('rating rises more for 3 stars and high combo than for 1 star with misses', () => {
  const perfect = updateRating({ rating: DEFAULT_RATING, stars: 3, maxCombo: 3, misses: 0, passed: true, level: 1 })
  const oneMiss = updateRating({ rating: DEFAULT_RATING, stars: 2, maxCombo: 2, misses: 1, passed: true, level: 1 })
  const barely = updateRating({ rating: DEFAULT_RATING, stars: 1, maxCombo: 1, misses: 1, passed: true, level: 1 })

  expect(perfect.delta).toBeGreaterThan(oneMiss.delta)
  expect(oneMiss.delta).toBeGreaterThan(barely.delta)
  expect(perfect.rating).toBe(DEFAULT_RATING + perfect.delta)
  expect(barely.delta).toBeGreaterThan(0)
})

test('rating drops on a failed level and never goes below the floor', () => {
  const failed = updateRating({ rating: DEFAULT_RATING, stars: 0, maxCombo: 0, misses: 3, passed: false, level: 1 })
  expect(failed.delta).toBeLessThan(0)
  expect(failed.rating).toBeLessThan(DEFAULT_RATING)

  const floored = updateRating({ rating: MIN_RATING + 5, stars: 0, maxCombo: 0, misses: 3, passed: false, level: 1 })
  expect(floored.rating).toBe(MIN_RATING)
  expect(floored.delta).toBe(-5)
})

test('higher combo increases rating delta while misses reduce it', () => {
  const highCombo = updateRating({ rating: 800, stars: 2, maxCombo: 3, misses: 1, passed: true, level: 2 })
  const lowCombo = updateRating({ rating: 800, stars: 2, maxCombo: 1, misses: 1, passed: true, level: 2 })
  const moreMisses = updateRating({ rating: 800, stars: 2, maxCombo: 1, misses: 2, passed: true, level: 2 })

  expect(highCombo.delta).toBeGreaterThan(lowCombo.delta)
  expect(lowCombo.delta).toBeGreaterThan(moreMisses.delta)
})

test('stars follow 3 = all right first try, 2 = one miss, 1 = passed, 0 = failed', () => {
  expect(calcStars(3, 3, 0, true)).toBe(3)
  expect(calcStars(2, 3, 1, true)).toBe(2)
  expect(calcStars(3, 3, 0, false)).toBe(2)
  expect(calcStars(2, 3, 1, false)).toBe(1)
  expect(calcStars(1, 3, 2, true)).toBe(0)
  expect(calcStars(0, 3, 3, true)).toBe(0)
})

test('answerXp rewards consecutive combos and formatDelta formats signs cleanly', () => {
  expect(answerXp(0)).toBe(0)
  expect(answerXp(1)).toBe(10)
  expect(answerXp(2)).toBe(15)
  expect(answerXp(3)).toBe(20)
  expect(formatDelta(46)).toBe('+46')
  expect(formatDelta(-12)).toBe('-12')
  expect(formatDelta(0)).toBe('0')
})

test('buildJourneyLevels splits sample notes into 5 levels with reading cards and 3 questions each', () => {
  const s = sampleState(Date.now())
  for (const sub of s.subjects) {
    const levels = buildJourneyLevels(s, sub.id)
    expect(levels).toHaveLength(5)
    expect(levels[4].isDestination).toBe(true)
    for (const lvl of levels) {
      expect(lvl.reading.length).toBeGreaterThanOrEqual(2)
      expect(lvl.reading.length).toBeLessThanOrEqual(4)
      expect(lvl.questions).toHaveLength(3)
      const uniqueIds = new Set(lvl.questions.map((q) => q.id))
      expect(uniqueIds.size).toBe(3)
    }
  }
})

test('buildJourneyLevels falls back to clozeQuiz when a subject has no existing questions', () => {
  const s = sampleState(Date.now())
  s.questions = []
  const levels = buildJourneyLevels(s, 'phy', 'Chapter 1: Forces')
  expect(levels).toHaveLength(5)
  expect(levels[0].questions.length).toBeGreaterThan(0)
  expect(levels[0].questions[0].q).toContain('Fill the gap:')
  for (const level of levels) {
    for (const question of level.questions) {
      expect(level.reading).toContain(question.why)
      if ('steps' in question) continue
      const highlighted = emphasiseKeywords(question.why, level.questions)
      expect(highlighted.toLowerCase()).toContain('**' + question.options[question.answer] + '**')
    }
  }
})

test('recordLevelFinish unlocks the next level, updates XP/rating, records a QuizAttempt, and resetChapterJourney keeps rating', () => {
  resetToSample()
  const attemptsBefore = getState().attempts.length
  const res = recordLevelFinish({
    subjectId: 'phy',
    levelIndex: 0,
    topic: 'Forces',
    correct: 3,
    total: 3,
    misses: 0,
    maxCombo: 3,
    earnedXp: 45,
    firstTry: true,
  })

  expect(res.passed).toBe(true)
  expect(res.stars).toBe(3)
  expect(res.delta).toBeGreaterThan(0)
  expect(res.rating).toBe(DEFAULT_RATING + res.delta)

  const after = getState()
  expect(after.rating).toBe(res.rating)
  expect(after.xp).toBe(45)
  expect(after.attempts.length).toBe(attemptsBefore + 1)
  expect(after.attempts[after.attempts.length - 1]).toMatchObject({
    subjectId: 'phy',
    topic: 'Forces',
    score: 3,
    total: 3,
  })

  const journey = getJourney(after, 'phy')
  expect(journey.unlocked).toBe(2)
  expect(journey.levels[0].done).toBe(true)
  expect(journey.levels[0].stars).toBe(3)

  resetChapterJourney('phy')
  const postReset = getState()
  expect(postReset.rating).toBe(res.rating)
  expect(postReset.xp).toBe(45)
  expect(getJourney(postReset, 'phy').unlocked).toBe(1)
  expect(getJourney(postReset, 'phy').levels[0].done).toBe(false)
})

test('getJourney returns safe defaults for an old saved state without journeys', () => {
  const old = { ...sampleState(Date.now()) } as Partial<AppState>
  delete old.journeys
  const journey = getJourney(old as AppState, 'math', 'Chapter 1')
  expect(journey.unlocked).toBe(1)
  expect(journey.levels).toHaveLength(5)
  expect(journey.levels.every((l) => !l.done && l.stars === 0)).toBe(true)
})

test('a chapter only uses its own questions when it has enough', () => {
  const s = sampleState(Date.now())
  const levels = buildJourneyLevels(s, 'math', 'Chapter 2: Simultaneous equations')
  const topics = new Set(levels.flatMap((l) => l.questions.map((q) => q.topic)))
  expect(topics.has('Quadratics')).toBe(false)
  expect(topics.has('Indices')).toBe(false)
})
