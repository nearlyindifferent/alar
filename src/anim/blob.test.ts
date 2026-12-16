import { describe, expect, it } from 'vitest'
import { COSMETICS, DEFAULT_LOOK, itemFor, type BlobLook } from '../lib/blobLook'
import { mergeDuration, thoughtPoints } from './thought'

describe('Blob wardrobe', () => {
  it('resolves each saved id to its tile and falls back per slot', () => {
    for (const slot of Object.keys(DEFAULT_LOOK) as (keyof BlobLook)[]) {
      for (const item of COSMETICS[slot]) expect(itemFor(slot, item.id)).toBe(item)
      expect(itemFor(slot, 'unknown').id).toBe(DEFAULT_LOOK[slot])
    }
  })
})

describe('deep thought', () => {
  it('releases the two arm tips before adding the other four drops', () => {
    const tips = thoughtPoints(0).filter(point => point.r > 0)
    expect(tips).toHaveLength(2)
    for (const tip of tips) {
      expect(Math.abs(tip.x)).toBeCloseTo(60)
      expect(tip.y).toBeCloseTo(0)
      expect(tip.r).toBeCloseTo(8.6)
    }
    expect(thoughtPoints(1.1).filter(point => point.r > 0)).toHaveLength(6)
  })

  it.each([.03, .4, 1.5, 12])('merges all visible drops after an interruption at %ss', elapsed => {
    const start = thoughtPoints(elapsed)
    const firstFrame = thoughtPoints(elapsed, 1 / 60)
    const end = thoughtPoints(elapsed, mergeDuration)
    start.forEach((point, i) => {
      expect(Math.hypot(firstFrame[i].x - point.x, firstFrame[i].y - point.y)).toBeLessThan(9)
      expect(Math.hypot(end[i].x, end[i].y) + end[i].r).toBeLessThan(34.3)
    })
  })
})
