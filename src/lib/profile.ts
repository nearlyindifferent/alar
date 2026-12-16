import { dayKey, addLocalDays, startOfLocalDay } from './calendar'
import { DEFAULT_RATING } from './journey'
import type { AppState, Subject } from './types'

export type CardTier = 'bronze' | 'silver' | 'gold' | 'special'

export interface CardStat {
  code: string
  value: number
  label: string
  detail: string
}

const TIER_ORDER: Record<CardTier, number> = {
  bronze: 0,
  silver: 1,
  gold: 2,
  special: 3,
}

/**
 * Pure mapping from the chess-style rating (800 start) to a FIFA-style overall rating (1 to 99).
 * - Starts at 50 for rating 800.
 * - Drops smoothly below 800 (floor 1).
 * - Uses diminishing returns above 800 so reaching 90+ takes real, sustained work (~2200+ rating).
 */
export function overallFromRating(rating: number): number {
  const shown = previewOverall()
  if (shown) return shown
  const safe = Number.isFinite(rating) ? rating : DEFAULT_RATING
  if (safe <= DEFAULT_RATING) {
    const raw = 50 - (DEFAULT_RATING - safe) * 0.05
    return Math.max(1, Math.min(50, Math.round(raw)))
  }
  const gain = 49 * (1 - Math.exp(-(safe - DEFAULT_RATING) / 800))
  return Math.max(50, Math.min(99, Math.round(50 + gain)))
}

/** Preview a tier for the demo: open the app with ?card=silver, ?card=gold or ?card=special (?card=off to stop).
 * It sticks for this browser tab, so moving around the app keeps it. Real ratings are untouched. */
const PREVIEW: Record<string, number> = { bronze: 58, silver: 70, gold: 80, special: 92 }
/** Show the card as another tier for this tab (tapping a tier chip), or null to go back to the real rating. */
export function previewTier(tier: CardTier | null) {
  if (tier) sessionStorage.setItem('alar.card.preview', tier)
  else sessionStorage.removeItem('alar.card.preview')
}
function previewOverall(): number | undefined {
  if (typeof location === 'undefined') return undefined
  const asked = new URLSearchParams(location.search).get('card')
  if (asked) sessionStorage.setItem('alar.card.preview', asked)
  return PREVIEW[sessionStorage.getItem('alar.card.preview') ?? '']
}

/** Card tier from overall rating: bronze <65, silver 65-74, gold 75-84, special 85+. */
export function cardTier(overall: number): CardTier {
  if (overall >= 85) return 'special'
  if (overall >= 75) return 'gold'
  if (overall >= 65) return 'silver'
  return 'bronze'
}

export function tierRank(tier: CardTier): number {
  return TIER_ORDER[tier]
}

export function tierLabel(tier: CardTier): string {
  switch (tier) {
    case 'bronze':
      return 'Bronze'
    case 'silver':
      return 'Silver'
    case 'gold':
      return 'Gold'
    case 'special':
      return 'Special'
  }
}

/** Count consecutive active days ending today (or yesterday if nothing logged yet today). */
export function studyStreak(s: AppState, now = Date.now()): number {
  const activeDays = new Set<string>()
  for (const t of s.tasks ?? []) {
    if (t.done && typeof t.doneAt === 'number') activeDays.add(dayKey(t.doneAt))
  }
  for (const a of s.attempts ?? []) {
    if (typeof a.at === 'number') activeDays.add(dayKey(a.at))
  }
  for (const f of s.focusLog ?? []) {
    if (typeof f.at === 'number') activeDays.add(dayKey(f.at))
  }
  for (const j of Object.values(s.journeys ?? {})) {
    if (typeof j.completedAt === 'number') activeDays.add(dayKey(j.completedAt))
  }

  const today = startOfLocalDay(now)
  const hasToday = activeDays.has(dayKey(today))
  let cursor = hasToday ? today : addLocalDays(today, -1, 0)
  let streak = 0
  while (activeDays.has(dayKey(cursor))) {
    streak++
    cursor = addLocalDays(cursor, -1, 0)
  }
  return streak
}

function makeSubjectCode(name: string, used: Set<string>): string {
  const letters = name.replace(/[^a-zA-Z]/g, '').toUpperCase()
  let code = (letters.slice(0, 3) || 'SUB').padEnd(3, 'X')
  if (!used.has(code)) {
    used.add(code)
    return code
  }
  for (let i = 3; i < letters.length; i++) {
    const candidate = letters.slice(0, 2) + letters[i]
    if (!used.has(candidate)) {
      used.add(candidate)
      return candidate
    }
  }
  let n = 2
  while (used.has(code.slice(0, 2) + n)) n++
  const fallback = code.slice(0, 2) + n
  used.add(fallback)
  return fallback
}

function subjectStat(sub: Subject, s: AppState, usedCodes: Set<string>): CardStat {
  const marks = (s.marks ?? []).filter((m) => m.subjectId === sub.id).sort((a, b) => a.at - b.at)
  const attempts = (s.attempts ?? []).filter((a) => a.subjectId === sub.id && a.total > 0)
  const journeys = Object.values(s.journeys ?? {}).filter((j) => j.subjectId === sub.id)
  const stars = journeys.reduce((sum, j) => sum + j.levels.reduce((m, l) => m + l.stars, 0), 0)
  const ratingGain = journeys.reduce((sum, j) => sum + (j.ratingDelta || 0), 0)
  const doneTasks = (s.tasks ?? []).filter((t) => t.subjectId === sub.id && t.done).length

  const signals: { value: number; weight: number }[] = []
  if (marks.length) {
    const recent = marks.slice(-3)
    const avgMark = recent.reduce((sum, m) => sum + m.percent, 0) / recent.length
    signals.push({ value: avgMark, weight: 2 })
  }
  if (attempts.length) {
    const avgQuiz = (attempts.reduce((sum, a) => sum + a.score / a.total, 0) / attempts.length) * 100
    signals.push({ value: avgQuiz, weight: 1.5 })
  }

  const base = signals.length
    ? signals.reduce((sum, x) => sum + x.value * x.weight, 0) / signals.reduce((sum, x) => sum + x.weight, 0)
    : 45
  const learnBoost = Math.min(14, stars * 2 + Math.max(0, Math.round(ratingGain / 35)))
  const workBoost = Math.min(10, doneTasks * 3)
  const value = Math.max(1, Math.min(99, Math.round(base + learnBoost + workBoost)))

  const parts: string[] = []
  if (marks.length) parts.push(`latest mark ${marks[marks.length - 1].percent}%`)
  if (stars > 0) parts.push(`${stars} star${stars === 1 ? '' : 's'}`)
  if (doneTasks > 0) parts.push(`${doneTasks} done`)
  if (!parts.length) parts.push('Starting rating')

  return {
    code: makeSubjectCode(sub.name, usedCodes),
    value,
    label: sub.name,
    detail: `${sub.name}: ${parts.join(', ')}`,
  }
}

/** Six short 1-99 stats from the student's real data (up to 4 subjects + STR, WRK, and fallbacks). */
export function profileStats(s: AppState, now = Date.now()): CardStat[] {
  const usedCodes = new Set<string>()
  const stats: CardStat[] = []

  for (const sub of (s.subjects ?? []).slice(0, 4)) {
    stats.push(subjectStat(sub, s, usedCodes))
  }

  const streakDays = studyStreak(s, now)
  const streakVal = Math.max(1, Math.min(99, 42 + streakDays * 8))

  const allTasks = s.tasks ?? []
  const doneCount = allTasks.filter((t) => t.done).length
  const trackedTasks = allTasks.filter((t) => !t.fromTask || t.done)
  const ratio = trackedTasks.length ? doneCount / trackedTasks.length : 0
  const workVal = Math.max(1, Math.min(99, Math.round(42 + ratio * 42 + Math.min(15, doneCount * 2))))

  const stars = Object.values(s.journeys ?? {}).reduce((n, j) => n + j.levels.reduce((m, l) => m + l.stars, 0), 0)
  const learnVal = Math.max(1, Math.min(99, 42 + stars * 4))

  const validAttempts = (s.attempts ?? []).filter((a) => a.total > 0)
  const accVal = validAttempts.length
    ? Math.max(
        1,
        Math.min(
          99,
          Math.round((validAttempts.reduce((sum, a) => sum + a.score / a.total, 0) / validAttempts.length) * 100),
        ),
      )
    : 45

  const focusMinutes = (s.focusLog ?? []).reduce((sum, f) => sum + (f.minutes || 0), 0)
  const focusVal = Math.max(1, Math.min(99, 42 + Math.round(focusMinutes / 5)))

  const xpVal = Math.max(1, Math.min(99, Math.round(42 + Math.sqrt(Math.max(0, s.xp ?? 0)) * 2)))

  const extras: CardStat[] = [
    {
      code: 'STREAK',
      value: streakVal,
      label: 'Streak',
      detail: `Streak: ${streakDays} active day${streakDays === 1 ? '' : 's'}`,
    },
    {
      code: 'DONE',
      value: workVal,
      label: 'Work done',
      detail: `Work done: ${doneCount} completed`,
    },
    {
      code: 'LRN',
      value: learnVal,
      label: 'Learn',
      detail: `Learn: ${stars} star${stars === 1 ? '' : 's'}`,
    },
    {
      code: 'ACC',
      value: accVal,
      label: 'Accuracy',
      detail: validAttempts.length ? `Quiz accuracy: ${accVal}%` : 'No quizzes yet',
    },
    {
      code: 'FOC',
      value: focusVal,
      label: 'Focus',
      detail: `Focus: ${focusMinutes} min logged`,
    },
    {
      code: 'EXP',
      value: xpVal,
      label: 'XP',
      detail: `XP: ${s.xp ?? 0}`,
    },
  ]

  for (const extra of extras) {
    if (stats.length >= 6) break
    if (!usedCodes.has(extra.code)) {
      usedCodes.add(extra.code)
      stats.push(extra)
    }
  }

  return stats.slice(0, 6)
}
