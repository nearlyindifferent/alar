import { describe, expect, it, vi } from 'vitest'
import { gradeAdvice, logFocus, parseMark, parseTask, toggleTask } from '../lib/actions'
import { askBoard, makePicture, parseQuiz, rulesReply } from '../lib/blob'
import { checkMaths } from '../lib/check'
import { sampleState } from '../lib/sample'
import { getState, setState } from '../lib/store'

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

describe('maths checking, parsing, and scoring audit reproductions', () => {
  it('BUG-18a: checkMaths accepts correct fractional solutions x = p/q (500 seeded linear equations)', () => {
    const rand = mulberry32(3018)
    const total = 500
    let tested = 0
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const q = Math.floor(rand() * 8) + 2 // denominator 2..9
      const p = Math.floor(rand() * 9) + 1 // numerator 1..9
      if (p % q === 0) continue
      tested++
      const question = `Solve ${q}x - ${p} = 0`
      const answer = `x = ${p}/${q}`
      const res = checkMaths(question, answer)
      const ok = res.length === 1 && res[0].includes('works') && !res[0].includes('NOT')
      if (!ok) {
        failed++
        if (!minimal) minimal = { question, answer, got: res }
      }
    }

    expect(failed, `${failed}/${tested} non-integer fractional equations falsely marked wrong; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-18b: checkMaths catches wrong fractions, negative operands, and bracketed powers (500 seeded wrong sums)', () => {
    const rand = mulberry32(3019)
    const total = 500
    let missed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const a = Math.floor(rand() * 9) + 2
      const b = Math.floor(rand() * 9) + 2
      const kind = i % 3
      const expr =
        kind === 0
          ? `$\\frac{${a * b}}{${b}} = ${a + 5}$`
          : kind === 1
            ? `${a} × (-${b}) = ${a * b}`
            : `(-${a})^2 = ${-(a * a)}`
      const res = checkMaths('', expr)
      if (!res.some((line) => line.includes('WRONG'))) {
        missed++
        if (!minimal) minimal = { expr, got: res }
      }
    }

    expect(missed, `${missed}/${total} wrong calculations were silently skipped; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-18c: checkMaths handles numbered questions ("Q1. 2x + 4 = 10") and ignores English words ending in x ("max = 5")', () => {
    const numbered = checkMaths('Q1. 2x + 4 = 10', 'x = 3')
    expect(numbered, `numbered question returned ${JSON.stringify(numbered)}`).toEqual(['x = 3: works'])

    const prose = checkMaths('Solve 2x = 4', 'max = 5 and x = 2')
    expect(prose, `"max = 5" was falsely tested as x = 5: ${JSON.stringify(prose)}`).toEqual(['x = 2: works'])
  })

  it('BUG-19: parseMark parses percentage when the label contains a date like "05/12 Mock 85%" (500 seeded dated marks)', () => {
    const rand = mulberry32(3020)
    const total = 500
    let failed = 0
    let minimal: Record<string, unknown> | null = null

    for (let i = 0; i < total; i++) {
      const dd = String(Math.floor(rand() * 28) + 1).padStart(2, '0')
      const mm = String(Math.floor(rand() * 12) + 1).padStart(2, '0')
      const pct = Math.floor(rand() * 61) + 35 // 35..95
      const input = `${dd}/${mm} Mock ${pct}%`
      const parsed = parseMark(input)
      if (!parsed || parsed.percent !== pct) {
        failed++
        if (!minimal) minimal = { input, expectedPercent: pct, got: parsed }
      }
    }

    expect(failed, `${failed}/${total} dated mark inputs misparsed; minimal: ${JSON.stringify(minimal)}`).toBe(0)
  })

  it('BUG-20: parseTask does not match subjects inside unrelated English words and does not backdate "today" into the past', () => {
    const now = new Date(2026, 11, 16, 16, 0, 0, 0) // 4:00 PM
    const s = sampleState(now.getTime())
    s.subjects.push({ id: 'art', name: 'Art', color: 'pink', mode: 'notes' })
    s.subjects.push({ id: 'cs', name: 'Computer Science', color: 'teal', mode: 'notes' })

    const compare = parseTask('Compare ionic bonds due Friday', s, now)
    expect(compare.subjectId, `"Compare..." falsely matched Computer Science via "comp"`).not.toBe('cs')

    const heart = parseTask('Heart diagram due Monday', s, now)
    expect(heart.subjectId, `"Heart..." falsely matched Art via "art"`).not.toBe('art')

    const todayTask = parseTask('Maths homework today', s, now)
    expect(todayTask.due, `task due "today" entered at 16:00 got backdated to ${new Date(todayTask.due).toString()}`).toBeGreaterThanOrEqual(now.getTime())
  })

  it('BUG-21: parseQuiz, askBoard, makePicture, and rulesReply handle whitespace-fenced JSON, null, raw newlines, non-JSON 200, and 0x^2', async () => {
    const fenced = '\n```json\n{"questions":[{"q":"What is 2+2?","options":["1","2","3","4"],"answer":3,"why":"2+2=4"}]}\n```\n'
    expect(parseQuiz(fenced, 'math', 'Arith')).toHaveLength(1)
    expect(() => parseQuiz('null', 'math', 'Arith')).not.toThrow()

    const s = sampleState(Date.now())
    const deg = rulesReply('show me 0x^2 + 2x + 4 = 0', s)
    expect(deg, `0x^2 produced NaN/Infinity: ${deg}`).not.toMatch(/NaN|Infinity/)

    const origFetch = globalThis.fetch
    try {
      globalThis.fetch = vi.fn().mockResolvedValue(new Response('<html>oops</html>', { status: 200 })) as unknown as typeof fetch
      await expect(makePicture('leaf')).resolves.toBeNull()

      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ text: '{"text":"Line 1\nLine 2","diagram":null}', brain: 'openrouter' }), { status: 200 }),
      ) as unknown as typeof fetch
      const boardRes = await askBoard('explain', '', 'math')
      expect(boardRes.brain, `raw newline inside JSON string fell back to rules mode: ${JSON.stringify(boardRes)}`).toBe('openrouter')
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('BUG-22: logFocus rejects NaN, toggleTask reports actual clamped xpDelta, and gradeAdvice detects recent crashes over old peaks', () => {
    const base = sampleState(Date.now())
    setState(() => ({ ...base, xp: 0 }))

    const res = toggleTask('t5') // t5 is done:true in sampleState, xp is 0 so actual delta is 0
    expect(getState().xp).toBe(0)
    expect(res?.xpDelta, `toggleTask reported xpDelta=${res?.xpDelta} while xp stayed 0`).toBe(0)

    logFocus('math', Number.NaN, 25)
    expect(Number.isFinite(getState().xp), `logFocus('math', NaN, 25) corrupted state.xp to ${getState().xp}`).toBe(true)

    const s = sampleState(Date.now())
    s.subjects = [
      { id: 'a', name: 'Biology', color: 'green', mode: 'notes' },
      { id: 'b', name: 'Physics', color: 'blue', mode: 'notes' },
    ]
    s.marks = [
      // Biology dipped once and rebounded strongly (last step +28)
      { id: 'm1', subjectId: 'a', label: 'T1', percent: 80, at: 1 },
      { id: 'm2', subjectId: 'a', label: 'T2', percent: 50, at: 2 },
      { id: 'm3', subjectId: 'a', label: 'T3', percent: 78, at: 3 },
      // Physics just crashed by 35 points (80 -> 45)
      { id: 'm4', subjectId: 'b', label: 'T1', percent: 40, at: 1 },
      { id: 'm5', subjectId: 'b', label: 'T2', percent: 80, at: 2 },
      { id: 'm6', subjectId: 'b', label: 'T3', percent: 45, at: 3 },
    ]
    const advice = gradeAdvice(s)
    expect(advice, `gradeAdvice blamed rebounding Biology instead of crashing Physics: "${advice}"`).toContain('Physics')
  })
})
