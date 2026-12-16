import { expect, it } from 'vitest'
import { createLearnLinePicker, learnLines, type LearnSituation } from './learnLines'

it('rotates captions within every situation, including after other prompts', () => {
  const pick = createLearnLinePicker()
  const situations = Object.keys(learnLines) as LearnSituation[]
  const first = situations.map(pick)
  situations.forEach((situation, i) => {
    const next = pick(situation)
    expect(learnLines[situation]).toContain(next)
    expect(next).not.toBe(first[i])
    expect(pick(situation)).not.toBe(next)
  })
})
