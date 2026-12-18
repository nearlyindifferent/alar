import { clozeQuiz } from './blob'
import { orderQuestions, type JourneyQuestion } from './journeyOrder'
import { getState, setState, uid } from './store'
import type { AppState, ChapterJourney, JourneyLevelProgress, QuizQuestion, Source, UnitStart } from './types'

export const LEVEL_COUNT = 5
export const QUESTIONS_PER_LEVEL = 3
export const STARTING_HEARTS = 3
export const PASS_SCORE = 2
export const DEFAULT_RATING = 800
export const MIN_RATING = 100
export const ALL_NOTES_LABEL = 'All notes'
export const HARD_QUESTION_SECONDS = 15
export const HARD_QUESTION_MS = HARD_QUESTION_SECONDS * 1000
export const HARD_XP_MULTIPLIER = 1.5

export interface TimerSnapshot {
  remainingMs: number
  secondsLeft: number
  fraction: number
  expired: boolean
}

const LEVEL_TITLES = ['First steps', 'Core ideas', 'Practice', 'Challenge', 'Destination'] as const

export function startsHard(familiarity?: UnitStart['familiarity']) {
  return familiarity === 'well' || familiarity === 'teach'
}

/** clozeQuiz can hide the same word several times in one sentence. */
export function blankParts(question: string): string[] | null {
  if (!/_{3,}/.test(question)) return null
  return question.replace(/^\s*Fill the gap:\s*/i, '').split(/_{3,}/)
}

// Preserve the maths, citations and existing emphasis understood by Rich.
export function emphasiseKeywords(sentence: string, questions: JourneyQuestion[]) {
  const terms = new Set(questions.flatMap(q =>
    ('steps' in q ? q.steps.join(' ') : (blankParts(q.q) ? '' : q.q) + ' ' + q.options[q.answer])
      .toLowerCase().match(/[\p{L}]{4,}/gu) ?? []))
  return sentence.replace(/\$[^$]+\$|\[\d+\]|\*\*[^*]+\*\*|[\p{L}]+/gu, word => {
    const key = word.toLowerCase()
    if (!terms.has(key) || /^(which|what|where|when|that|this|have|does|from|with|into|their|also|they|both|than|these|there|fill|through|other|only|between|about|some|then|more|most|each|will|your|using|first|after|before)$/.test(key)) return word
    return '**' + word + '**'
  })
}

export interface JourneyLevel {
  index: number // 0..4
  number: number // 1..5
  title: string
  reading: string[] // 2 to 4 sentences from the chapter's notes
  questions: JourneyQuestion[] // up to 3 questions
  isDestination: boolean
}

export interface RatingInput {
  rating: number
  stars: 0 | 1 | 2 | 3
  maxCombo: number
  misses: number
  passed: boolean
  level?: number
}

export interface RatingResult {
  rating: number
  delta: number
}

export interface LevelFinishInput {
  subjectId: string
  chapter?: string
  levelIndex: number
  topic: string
  correct: number
  total: number
  misses: number
  maxCombo: number
  earnedXp: number
  firstTry: boolean
  hard?: boolean
}

export interface LevelFinishResult {
  passed: boolean
  stars: 0 | 1 | 2 | 3
  rating: number
  delta: number
  earnedXp: number
  journey: ChapterJourney
}

export function journeyKey(subjectId: string, chapter?: string): string {
  return `${subjectId}::${chapter?.trim() ?? ''}`
}

export function emptyLevelProgress(): JourneyLevelProgress {
  return { done: false, stars: 0, bestScore: 0, attempts: 0 }
}

export function emptyJourney(subjectId: string, chapter?: string): ChapterJourney {
  return {
    subjectId,
    chapter,
    unlocked: 1,
    levels: Array.from({ length: LEVEL_COUNT }, () => emptyLevelProgress()),
    xp: 0,
    ratingDelta: 0,
  }
}

export function getJourney(s: AppState, subjectId: string, chapter?: string): ChapterJourney {
  const saved = s.journeys?.[journeyKey(subjectId, chapter)]
  if (!saved) return emptyJourney(subjectId, chapter)
  const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => {
    const l = saved.levels?.[i]
    return l
      ? {
          done: !!l.done,
          stars: (l.stars === 1 || l.stars === 2 || l.stars === 3 ? l.stars : 0) as 0 | 1 | 2 | 3,
          bestScore: typeof l.bestScore === 'number' ? l.bestScore : 0,
          attempts: typeof l.attempts === 'number' ? l.attempts : 0,
        }
      : emptyLevelProgress()
  })
  const unlocked = Math.max(1, Math.min(LEVEL_COUNT, typeof saved.unlocked === 'number' ? saved.unlocked : 1))
  return {
    subjectId,
    chapter,
    unlocked,
    levels,
    xp: typeof saved.xp === 'number' ? saved.xp : 0,
    ratingDelta: typeof saved.ratingDelta === 'number' ? saved.ratingDelta : 0,
    completedAt: saved.completedAt,
    start: saved.start,
  }
}

export function saveUnitStart(subjectId: string, chapter: string | undefined, start: UnitStart) {
  setState(st => ({
    ...st,
    journeys: {
      ...st.journeys,
      [journeyKey(subjectId, chapter)]: { ...getJourney(st, subjectId, chapter), start },
    },
  }))
}

export function currentLevelIndex(journey: ChapterJourney): number {
  const firstOpen = journey.levels.findIndex((l, i) => i < journey.unlocked && !l.done)
  if (firstOpen !== -1) return firstOpen
  return Math.min(LEVEL_COUNT - 1, Math.max(0, journey.unlocked - 1))
}

export function totalStars(journey: ChapterJourney): number {
  return journey.levels.reduce((sum, l) => sum + l.stars, 0)
}

/** XP earned for a single correct answer given the current consecutive streak (1-based). */
export function answerXp(combo: number): number {
  if (combo <= 0) return 0
  return 10 + (combo - 1) * 5
}

export function levelXpLimit(count: number, hard: boolean) {
  const perfect = Array.from({ length: count }, (_, i) => answerXp(i + 1))
  return hardModeXp(perfect.reduce((sum, gain) => sum + gain, 0), hard)
}

/** Apply the hard-mode XP multiplier (1.5x, rounded) when hard mode is on. */
export function hardModeXp(baseXp: number, hard: boolean): number {
  const safe = Number.isFinite(baseXp) ? Math.max(0, baseXp) : 0
  return Math.round(safe * (hard ? HARD_XP_MULTIPLIER : 1))
}

/** Pure countdown helper for hard-mode questions (15 seconds each). */
export function questionTimerState(elapsedMs: number, limitMs = HARD_QUESTION_MS): TimerSnapshot {
  const safeLimit = Math.max(1, Number.isFinite(limitMs) ? limitMs : HARD_QUESTION_MS)
  const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0)
  const remainingMs = Math.max(0, safeLimit - elapsed)
  return {
    remainingMs,
    secondsLeft: Math.ceil(remainingMs / 1000),
    fraction: remainingMs / safeLimit,
    expired: remainingMs <= 0,
  }
}

/**
 * Passing is 2 of 3 correct.
 * Stars: 3 = all right first try, 2 = one miss, 1 = passed.
 */
export function calcStars(correct: number, total: number, misses: number, firstTry: boolean): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0
  const required = Math.min(PASS_SCORE, total)
  if (correct < required) return 0
  if (misses === 0 && firstTry) return 3
  if (misses <= 1 && (firstTry || misses === 0)) return 2
  return 1
}

/**
 * Pure rating update (chess.com style, starting from 800):
 * moves up or down based on pass/stars, combo streak, misses, and level depth.
 */
export function updateRating({ rating, stars, maxCombo, misses, passed, level = 1 }: RatingInput): RatingResult {
  const current = Number.isFinite(rating) ? rating : DEFAULT_RATING
  const base = !passed ? -12 : stars === 3 ? 20 : stars === 2 ? 12 : 6
  const comboBonus = Math.max(0, maxCombo) * 3
  const missPenalty = Math.max(0, misses) * 5
  const clampedLevel = Math.max(1, Math.min(LEVEL_COUNT, level))
  const levelBonus = passed ? clampedLevel * 2 : 0
  const rawDelta = base + comboBonus - missPenalty + levelBonus
  const next = Math.max(MIN_RATING, Math.round(current + rawDelta))
  return { rating: next, delta: next - current }
}

export function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`
}

/** Sources belonging to this chapter, or every note in the subject for "All notes". */
export function chapterSources(s: AppState, subjectId: string, chapter?: string): Source[] {
  return s.sources.filter((x) => x.subjectId === subjectId && (!chapter || x.chapter === chapter))
}

function splitSentences(sources: Source[]): string[] {
  const out: string[] = []
  for (const src of sources) {
    const parts = src.text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((x) => x.trim().replace(/^[-•]\s+/, ''))
      .filter((x) => x.length >= 3)
      // a heading on its own line ("Key ideas and definitions") is not a reading card, and exam-board codes are noise
      .filter((x) => /[.!?:]$/.test(x) || x.split(/\s+/).length >= 7)
      .filter((x) => !/\(\d{4}\)/.test(x))
    out.push(...parts)
  }
  return out
}

function buildReadingCards(sentences: string[], chapterLabel: string, subjectName: string): string[][] {
  if (!sentences.length) {
    return Array.from({ length: LEVEL_COUNT }, (_, i) => [
      `Level ${i + 1} focuses on ${chapterLabel} in ${subjectName}.`,
      'Add a few sentences to your notes here to get tailored reading cards for each step.',
    ])
  }
  if (sentences.length === 1) {
    return Array.from({ length: LEVEL_COUNT }, () => [sentences[0]])
  }
  if (sentences.length >= LEVEL_COUNT * 2) {
    return Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const start = Math.floor((i * sentences.length) / LEVEL_COUNT)
      const end = Math.floor(((i + 1) * sentences.length) / LEVEL_COUNT)
      const chunk = sentences.slice(start, end)
      return chunk.slice(0, 4)
    })
  }
  // Fewer than 10 sentences (e.g. 4–5 in sample notes): sliding window of 2–3 sentences per level.
  return Array.from({ length: LEVEL_COUNT }, (_, i) => {
    if (i === LEVEL_COUNT - 1 && sentences.length >= 3) {
      const mid = Math.floor(sentences.length / 2)
      return [...new Set([sentences[0], sentences[mid], sentences[sentences.length - 1]])]
    }
    const a = sentences[i % sentences.length]
    const b = sentences[(i + 1) % sentences.length]
    return a === b ? [a] : [a, b]
  })
}

function buildQuestionPool(s: AppState, subjectId: string, sources: Source[], chapter?: string, unitOnly = false): QuizQuestion[] {
  const subjectQuestions = s.questions.filter((q) => q.subjectId === subjectId)
  const noteKeywords = sources
    .map((x) => x.title.toLowerCase())
    .concat(chapter ? [chapter.toLowerCase()] : [])

  const matchesChapter = (q: QuizQuestion) => {
    if (!chapter) return true
    const t = q.topic.toLowerCase()
    const ch = chapter.toLowerCase()
    return t.includes(ch) || ch.includes(t) || noteKeywords.some((k) => k.includes(t))
  }

  // Existing s.questions first: chapter/topic matches before other subject questions; non-hard before hard.
  const matched = subjectQuestions.filter(matchesChapter)
  const rest = subjectQuestions.filter((q) => !matchesChapter(q))
  const sortDifficulty = (list: QuizQuestion[]) => [
    ...list.filter((q) => !q.hard),
    ...list.filter((q) => q.hard),
  ]
  // Rules-based clozeQuiz questions from the chapter's notes (no AI call). Short notes can give none.
  const noteText = sources.map(src => src.text.replace(/^[-•][ \t]+/gm, ''))
  const combinedText = noteText.join('\n')
  const clozeTitle = chapter ?? sources[0]?.title ?? ALL_NOTES_LABEL
  const subjectNotes = s.sources.filter((x) => x.subjectId === subjectId && !sources.includes(x)).map((x) => x.text).join('\n') // wrong options come from the whole subject's terms (own notes left out so a one-off word does not count twice)
  const clozeFromAll = combinedText.trim() ? clozeQuiz(combinedText, subjectId, clozeTitle, subjectNotes) : []
  const clozeFromEach =
    sources.length > 1
      ? sources.flatMap((src, i) => clozeQuiz(noteText[i], subjectId, src.title, subjectNotes))
      : []

  // A chapter only borrows other chapters' questions when it has too few of its own (3 = one level).
  const ownCount = matched.length + clozeFromAll.length + clozeFromEach.length
  const orderedExisting = [...sortDifficulty(matched), ...(unitOnly || ownCount >= QUESTIONS_PER_LEVEL ? [] : sortDifficulty(rest))]

  const seen = new Set<string>()
  const pool: QuizQuestion[] = []
  for (const q of [...orderedExisting, ...clozeFromAll, ...clozeFromEach]) {
    const norm = q.q.trim().toLowerCase()
    if (seen.has(norm) || (norm.startsWith('fill the gap:') && !blankParts(q.q))) continue
    seen.add(norm)
    pool.push(q)
  }
  return pool
}

/** Prefer short, fresh prompts. A thin unit can reuse its own questions, never another unit's. */
export function buildWarmUp(s: AppState, subjectId: string, chapter: string | undefined, firstLevel: JourneyLevel, hard: boolean) {
  const pool = buildQuestionPool(s, subjectId, chapterSources(s, subjectId, chapter), chapter, true)
  if (!pool.length) return []
  const opening = new Set(firstLevel.questions.map(q => q.q))
  const priority = (q: QuizQuestion) => Number(Boolean(q.hard) !== hard) * 4 +
    Number(q.q.length > 150) * 2 + Number(opening.has(q.q))
  pool.sort((a, b) => priority(a) - priority(b) || a.q.length - b.q.length)
  return Array.from({ length: QUESTIONS_PER_LEVEL }, (_, i) => pool[i % pool.length])
}

/**
 * Split the chapter's notes into 5 levels, each with a 2–4 sentence reading card and 3 questions.
 * Works completely offline with no AI required.
 * When `hardMode` is true, hard questions come first.
 */
export function buildJourneyLevels(
  s: AppState,
  subjectId: string,
  chapter?: string,
  hardMode = false,
): JourneyLevel[] {
  const sub = s.subjects.find((x) => x.id === subjectId)
  const sources = chapterSources(s, subjectId, chapter)
  const sentences = splitSentences(sources)
  const readings = buildReadingCards(sentences, chapter ?? ALL_NOTES_LABEL, sub?.name ?? 'this subject')
  const pool = buildQuestionPool(s, subjectId, sources, chapter)
  const sequences = sources.flatMap(orderQuestions)

  const hardPool = pool.filter((q) => q.hard)
  const normalPool = pool.filter((q) => !q.hard)
  // Keep normal questions first by default; in hard mode, put hard questions first.
  const ordered = hardMode ? [...hardPool, ...normalPool] : [...normalPool, ...hardPool]

  return Array.from({ length: LEVEL_COUNT }, (_, levelIdx) => {
    const questions: JourneyQuestion[] = []
    const sequence = sequences[levelIdx % sequences.length]
    if (ordered.length > 0) {
      const usedInLevel = new Set<string>()
      const slots = QUESTIONS_PER_LEVEL - (sequence ? 1 : 0)
      const want = Math.min(slots, ordered.length)
      const offset = (levelIdx * slots) % ordered.length

      // In hard mode (or on Level 5 Destination), place hard questions first if available.
      if ((hardMode || levelIdx === LEVEL_COUNT - 1) && hardPool.length > 0) {
        // Start each level further into the hard pool so levels do not repeat the same hard questions.
        const hardOffset = (levelIdx * slots) % hardPool.length
        for (let step = 0; step < hardPool.length; step++) {
          const hq = hardPool[(hardOffset + step) % hardPool.length]
          if (questions.length >= want) break
          if (!usedInLevel.has(hq.id)) {
            questions.push(hq)
            usedInLevel.add(hq.id)
          }
        }
      }

      for (let step = 0; step < ordered.length && questions.length < want; step++) {
        const candidate = ordered[(offset + step) % ordered.length]
        if (!usedInLevel.has(candidate.id)) {
          questions.push(candidate)
          usedInLevel.add(candidate.id)
        }
      }
    }

    if (sequence) questions.splice(1, 0, sequence)

    // A generated gap belongs with the sentence it tests. The general reading
    // window can otherwise land many paragraphs away in a long set of notes.
    const tested = questions.filter(q => q.origin === 'notes' && ('steps' in q || blankParts(q.q))).map(q => q.why)
    const reading = tested.length
      ? [...new Set([...tested, ...readings[levelIdx]])].slice(0, Math.max(2, tested.length))
      : readings[levelIdx]
    return {
      index: levelIdx,
      number: levelIdx + 1,
      title: LEVEL_TITLES[levelIdx],
      reading,
      questions,
      isDestination: levelIdx === LEVEL_COUNT - 1,
    }
  })
}

/** Record a finished level in AppState: updates journey progress, XP, rating, and appends a QuizAttempt. */
export function recordLevelFinish(input: LevelFinishInput): LevelFinishResult {
  const before = getState()
  const key = journeyKey(input.subjectId, input.chapter)
  const prevJourney = getJourney(before, input.subjectId, input.chapter)
  const stars = calcStars(input.correct, input.total, input.misses, input.firstTry)
  const passed = stars > 0
  const currentRating = typeof before.rating === 'number' ? before.rating : DEFAULT_RATING
  const ratingRes = updateRating({
    rating: currentRating,
    stars,
    maxCombo: input.maxCombo,
    misses: input.misses,
    passed,
    level: input.levelIndex + 1,
  })

  const levels = prevJourney.levels.map((lvl, idx) => {
    if (idx !== input.levelIndex) return lvl
    return {
      done: lvl.done || passed,
      stars: (passed ? Math.max(lvl.stars, stars) : lvl.stars) as 0 | 1 | 2 | 3,
      bestScore: Math.max(lvl.bestScore, input.correct),
      attempts: lvl.attempts + 1,
    }
  })

  const nextUnlocked = passed
    ? Math.min(LEVEL_COUNT, Math.max(prevJourney.unlocked, input.levelIndex + 2))
    : prevJourney.unlocked

  const isHard = Boolean(input.hard)
  const finalXp = hardModeXp(input.earnedXp, isHard)
  const updatedJourney: ChapterJourney = {
    ...prevJourney,
    unlocked: nextUnlocked,
    levels,
    xp: prevJourney.xp + finalXp,
    ratingDelta: prevJourney.ratingDelta + ratingRes.delta,
    completedAt: passed && input.levelIndex === LEVEL_COUNT - 1 ? Date.now() : prevJourney.completedAt,
  }

  setState((st) => ({
    ...st,
    rating: ratingRes.rating,
    lastRatingDelta: ratingRes.delta,
    xp: (typeof st.xp === 'number' ? st.xp : 0) + finalXp,
    journeys: { ...(st.journeys ?? {}), [key]: updatedJourney },
    attempts: [
      ...st.attempts,
      {
        id: uid(),
        subjectId: input.subjectId,
        topic: input.topic,
        score: input.correct,
        total: input.total,
        hard: input.hard ?? (input.levelIndex === LEVEL_COUNT - 1),
        at: Date.now(),
      },
    ],
  }))

  return {
    passed,
    stars,
    rating: ratingRes.rating,
    delta: ratingRes.delta,
    earnedXp: finalXp,
    journey: updatedJourney,
  }
}

export function resetChapterJourney(subjectId: string, chapter?: string) {
  const key = journeyKey(subjectId, chapter)
  const fresh = emptyJourney(subjectId, chapter)
  fresh.start = getJourney(getState(), subjectId, chapter).start
  setState((st) => ({
    ...st,
    journeys: { ...(st.journeys ?? {}), [key]: fresh },
  }))
  return fresh
}

// ---------- Web Audio API sound effects (no audio files; respects settings.voice === false) ----------
let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function tone(ctx: AudioContext, freq: number, startOffset: number, duration: number, type: OscillatorType, gainLevel: number) {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

export function playJourneySound(kind: 'correct' | 'wrong' | 'done', enabled: boolean) {
  if (!enabled) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    if (kind === 'correct') {
      tone(ctx, 523.25, 0, 0.11, 'sine', 0.11)
      tone(ctx, 659.25, 0.08, 0.16, 'sine', 0.12)
    } else if (kind === 'wrong') {
      tone(ctx, 230, 0, 0.12, 'triangle', 0.1)
      tone(ctx, 185, 0.09, 0.18, 'triangle', 0.09)
    } else {
      tone(ctx, 523.25, 0, 0.11, 'sine', 0.11)
      tone(ctx, 659.25, 0.09, 0.11, 'sine', 0.11)
      tone(ctx, 783.99, 0.18, 0.12, 'sine', 0.12)
      tone(ctx, 1046.5, 0.28, 0.24, 'sine', 0.13)
    }
  } catch {
    /* ignore audio errors in restricted environments */
  }
}
