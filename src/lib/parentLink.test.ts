import { describe, expect, test } from 'vitest'
import { parentFacts } from './blob'
import { parentWeekSummary } from './calendar'
import {
  PARENT_ALPHABET,
  buildParentSnapshot,
  focusWeekComparison,
  formatCodeInput,
  formatHours,
  formatNumericDate,
  formatNumericDateRange,
  formatNumericMonth,
  isValidParentCode,
  normalizeParentCode,
  parseParentHash,
  qrSvgData,
  snapshotToAppState,
  subjectImprovements,
} from './parentLink'
import { sampleState } from './sample'

// Wednesday, 16 Dec 2026 at 10:00 local time (Monday = 14 Dec, Sunday = 20 Dec)
const WED_NOW = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()

describe('Parent snapshot builder', () => {
  test('never contains note text, sources, boards, files, questions, or archive data', () => {
    const base = sampleState(WED_NOW)
    const secretNote = 'TOP_SECRET_STUDENT_DIARY_NOTE_987654'
    const secretScene = '{"type":"excalidraw","elements":[{"text":"PRIVATE_BOARD_SKETCH"}]}'
    const secretFile = 'data:image/jpeg;base64,PRIVATE_PHOTO_PAYLOAD'
    const state = {
      ...base,
      sources: [
        ...base.sources,
        {
          id: 'secret-src',
          subjectId: 'phy',
          title: 'Private thoughts',
          kind: 'text' as const,
          text: secretNote,
          addedAt: WED_NOW,
          scene: secretScene,
          files: { img1: secretFile },
        },
      ],
      tasks: base.tasks.map((t, i) => (i === 0 ? { ...t, sourceIds: ['secret-src'] } : t)),
      archive: [{ kind: 'source' as const, item: base.sources[0], archivedAt: WED_NOW }],
    }

    const snap = buildParentSnapshot(state, WED_NOW)
    const json = JSON.stringify(snap)

    expect(json).not.toContain(secretNote)
    expect(json).not.toContain(secretScene)
    expect(json).not.toContain(secretFile)
    expect(json).not.toContain("Newton's first law")
    expect(json).not.toContain('Avogadro')
    expect(json).not.toContain('sourceIds')
    expect('sources' in snap).toBe(false)
    expect('questions' in snap).toBe(false)
    expect('archive' in snap).toBe(false)

    // Includes what the parent view needs
    expect(snap.studentName).toBe('Sample Student')
    expect(snap.blobName).toBe('Blob')
    expect(snap.theme).toBe('blue')
    expect(snap.subjects.length).toBe(base.subjects.length)
    expect(snap.marks.length).toBe(base.marks.length)
    expect(snap.tasks.length).toBe(base.tasks.length)
    expect(snap.focusLog.length).toBe(base.focusLog.length)
    expect(snap.attempts.length).toBe(base.attempts.length)
  })

  test('snapshotToAppState works with parentFacts and parentWeekSummary identically to student state', () => {
    const s = sampleState(WED_NOW)
    const snap = buildParentSnapshot(s, WED_NOW)
    const restored = snapshotToAppState(snap)

    expect(parentWeekSummary(restored, WED_NOW)).toEqual(parentWeekSummary(s, WED_NOW))
    expect(parentFacts(restored, WED_NOW)).toBe(parentFacts(s, WED_NOW))
  })
})

describe('Parent code format and alphabet', () => {
  test('unambiguous alphabet excludes 0, O, 1, I, L', () => {
    for (const bad of ['0', 'O', '1', 'I', 'L']) {
      expect(PARENT_ALPHABET).not.toContain(bad)
    }
    expect(new Set(PARENT_ALPHABET.split('')).size).toBe(PARENT_ALPHABET.length)
    expect(PARENT_ALPHABET).toBe('ABCDEFGHJKMNPQRSTUVWXYZ23456789')
  })

  test('normalizes valid codes and rejects ambiguous or malformed codes', () => {
    expect(normalizeParentCode('k7m4qx')).toBe('K7M-4QX')
    expect(normalizeParentCode(' K7M-4QX ')).toBe('K7M-4QX')
    expect(isValidParentCode('K7M-4QX')).toBe(true)

    expect(normalizeParentCode('K7M-0QX')).toBeNull() // 0 forbidden
    expect(normalizeParentCode('K7M-OQX')).toBeNull() // O forbidden
    expect(normalizeParentCode('K7M-1QX')).toBeNull() // 1 forbidden
    expect(normalizeParentCode('K7M-IQX')).toBeNull() // I forbidden
    expect(normalizeParentCode('K7M-LQX')).toBeNull() // L forbidden
    expect(normalizeParentCode('K7M-4Q')).toBeNull() // too short
    expect(normalizeParentCode('K7M-4QXZ')).toBeNull() // too long
  })

  test('formatCodeInput inserts hyphen after 3 characters and uppercases', () => {
    expect(formatCodeInput('k7m')).toBe('K7M')
    expect(formatCodeInput('k7m4qx')).toBe('K7M-4QX')
    expect(formatCodeInput('k7m-4qxz99')).toBe('K7M-4QX')
  })

  test('parseParentHash parses local, enter, and code routes', () => {
    expect(parseParentHash('')).toEqual({ mode: 'none' })
    expect(parseParentHash('#parent')).toEqual({ mode: 'local' })
    expect(parseParentHash('#parent=enter')).toEqual({ mode: 'enter' })
    expect(parseParentHash('#parent=K7M-4QX')).toEqual({ mode: 'code', code: 'K7M-4QX' })
  })

  test('qrSvgData generates a valid SVG module matrix', () => {
    const qr = qrSvgData('http://localhost:5180/#parent=K7M-4QX')
    expect(qr.size).toBeGreaterThanOrEqual(21)
    expect(qr.path.length).toBeGreaterThan(100)
  })
})

describe('Parent plain numeric date formatting and improvements', () => {
  test('formats single dates, date ranges, and months as plain numbers', () => {
    const mon = new Date(2026, 11, 14, 9, 0, 0, 0).getTime()
    const sun = new Date(2026, 11, 20, 9, 0, 0, 0).getTime()
    const jan = new Date(2026, 0, 5, 9, 0, 0, 0).getTime()

    expect(formatNumericDate(mon)).toBe('14/12/2026')
    expect(formatNumericDate(jan)).toBe('05/01/2026')
    expect(formatNumericDateRange(mon, sun)).toBe('14/12/2026 – 20/12/2026')
    expect(formatNumericDateRange(mon, mon)).toBe('14/12/2026')
    expect(formatNumericMonth(2026, 11)).toBe('12/2026')
    expect(formatNumericMonth(2026, 0)).toBe('01/2026')
  })

  test('computes subject improvements and week-over-week focus hours', () => {
    const s = sampleState(WED_NOW)
    const rows = subjectImprovements(s.subjects, s.marks)
    const math = rows.find((r) => r.subject.id === 'math')
    const phy = rows.find((r) => r.subject.id === 'phy')
    const chem = rows.find((r) => r.subject.id === 'chem')

    expect(math?.line).toBe('Mathematics 62% to 68% (up 6)')
    expect(phy?.line).toBe('Physics 71% to 64% (down 7)')
    expect(chem?.line).toBe('Chemistry: no marks yet')

    const focus = focusWeekComparison(s.focusLog, WED_NOW)
    expect(focus.thisWeekMinutes).toBe(120)
    expect(focus.lastWeekMinutes).toBe(65)
    expect(formatHours(120)).toBe('2 hrs')
    expect(formatHours(60)).toBe('1 hr')
    expect(focus.line).toContain('2 hrs this week vs 1.1 hrs last week')
  })
})
