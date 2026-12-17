import { describe, expect, it } from 'vitest'
import { stackBelow } from './combine'

const el = (x: number, y: number, width = 10, height = 10, isDeleted = false) => ({ x, y, width, height, isDeleted })

describe('stackBelow', () => {
  it('puts the second board under the first, lined up on the left', () => {
    const out = stackBelow([el(100, 0, 50, 40), el(120, 60, 10, 20)], [el(500, 300), el(520, 330)], 100)
    expect(out.slice(2).map(({ x, y }) => [x, y])).toEqual([[100, 180], [120, 210]]) // a ends at y 80, + gap 100
  })
  it('drops deleted elements and copes with an empty side', () => {
    expect(stackBelow([el(0, 0, 10, 10, true)], [el(5, 5)])).toEqual([el(5, 5)])
  })
})
