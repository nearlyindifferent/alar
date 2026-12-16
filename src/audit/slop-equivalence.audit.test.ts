import { describe, expect, it } from 'vitest'
import { addLocalDays, DAY_MS, formatDueDayLabel, formatReadableTitle, shortChapterName, startOfLocalDay } from '../lib/calendar'
import { calendarDaysLeft } from '../lib/planner'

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

// Local copies of the duplicated private helpers from actions.ts:31-33 and Work.tsx:1165/1387
function actionsStripChapterPrefix(chapter: string): string {
  return chapter.replace(/^chapter\s+\d+\s*[:\-–—]?\s*/i, '').trim()
}

function workRevisionReason(parentTitle: string, parentDue: number, todayMs: number): string {
  return `Revision for ${/^the\s/i.test(parentTitle) ? formatReadableTitle(parentTitle) : `the ${formatReadableTitle(parentTitle)}`} (${formatDueDayLabel(parentDue, todayMs)})`
}

function calendarRevisionReason(parentTitle: string, parentDue: number, todayMs: number): string {
  const clean = formatReadableTitle(parentTitle).trim()
  const phrase = /^the\s/i.test(clean) ? clean : `the ${clean}`
  return `Revision for ${phrase} (${formatDueDayLabel(parentDue, todayMs)})`
}

describe('slop equivalence proofs (all PASS to prove simplified versions behave identically)', () => {
  it('SLOP-01: unified chapter-prefix stripper matches both actions.ts and calendar.ts across 1,000 generated chapter names', () => {
    const rand = mulberry32(9001)
    const seps = [': ', ' - ', ' – ', ' — ']
    const topics = ['Forces', 'Acids and Bases', 'Quadratic Equations', 'Cell Structure', 'Waves', 'Organic Chemistry', 'Electricity']

    for (let i = 0; i < 1000; i++) {
      const n = Math.floor(rand() * 20) + 1
      const sep = seps[Math.floor(rand() * seps.length)]
      const topic = topics[Math.floor(rand() * topics.length)]
      const input = `Chapter ${n}${sep}${topic}`
      expect(shortChapterName(input)).toBe(actionsStripChapterPrefix(input))
    }
  })

  it('SLOP-02: planner.ts calendarDaysLeft using calendar.ts startOfLocalDay + DAY_MS matches inline implementation across 1,000 seeded timestamp pairs', () => {
    const rand = mulberry32(9002)
    const simplified = (due: number, now: number) =>
      Math.round((startOfLocalDay(due) - startOfLocalDay(now)) / DAY_MS)

    for (let i = 0; i < 1000; i++) {
      const base = new Date(2026, Math.floor(rand() * 12), Math.floor(rand() * 28) + 1, Math.floor(rand() * 24), Math.floor(rand() * 60)).getTime()
      const offsetDays = Math.floor(rand() * 41) - 20
      const due = addLocalDays(base, offsetDays, Math.floor(rand() * 24))
      expect(simplified(due, base)).toBe(calendarDaysLeft(due, base))
    }
  })

  it('SLOP-03: unified revision-reason helper matches Work.tsx:1165/1387 and calendar.ts:434 across 1,000 generated titles and dates', () => {
    const rand = mulberry32(9003)
    const titles = [
      'Forces Test',
      'The Cell Biology Exam',
      'Algebra Mock',
      'the Organic Chemistry Paper',
      'Half-yearly exam week',
      'End of term quiz',
    ]

    for (let i = 0; i < 1000; i++) {
      const todayMs = startOfLocalDay(new Date(2026, Math.floor(rand() * 12), Math.floor(rand() * 28) + 1).getTime())
      const due = addLocalDays(todayMs, Math.floor(rand() * 14) - 3, 9)
      const title = titles[Math.floor(rand() * titles.length)]
      expect(calendarRevisionReason(title, due, todayMs)).toBe(workRevisionReason(title, due, todayMs))
    }
  })

  it('SLOP-07: sketch.ts:123 ternary (color === "black" ? "black" : color) is an identity function for all inputs', () => {
    const values: (string | undefined)[] = [undefined, '', 'black', 'blue', 'red', 'green', 'orange', 'purple', 'grey']
    for (const color of values) {
      const original = color === 'black' ? 'black' : color
      expect(original).toBe(color)
    }
  })
})
