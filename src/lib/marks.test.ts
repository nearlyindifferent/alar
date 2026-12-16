import { describe, expect, it } from 'vitest'
import { gradeAdvice, parseMark } from './actions'
import { sampleState } from './sample'

describe('grade tracker', () => {
  it('reads a mark from plain text', () => {
    expect(parseMark('Mock 72')).toEqual({ label: 'Mock', percent: 72 })
    expect(parseMark('End of year: 81%')).toEqual({ label: 'End of year', percent: 81 })
    expect(parseMark('Quiz 36/50')).toEqual({ label: 'Quiz', percent: 72 })
    expect(parseMark('88')).toEqual({ label: 'Test', percent: 88 })
    expect(parseMark('Mock')).toBeNull()
    expect(parseMark('Mock 140')).toBeNull()
  })
  it('points at the falling subject first', () => {
    expect(gradeAdvice(sampleState(Date.now()))).toMatch(/^Physics has gone from 71% to 64%/)
    expect(gradeAdvice({ ...sampleState(Date.now()), marks: [] })).toBeNull()
  })
})
