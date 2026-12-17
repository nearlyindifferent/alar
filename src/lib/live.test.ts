import { expect, test } from 'vitest'
import { toPcm16k } from './live'

test('microphone audio becomes 16 kHz 16-bit samples', () => {
  const f = new Float32Array(480).map((_, i) => (i % 2 ? 1 : -1)) // 10 ms at 48 kHz
  const pcm = toPcm16k(f, 48000)
  expect(pcm.length).toBe(160)
  expect(Math.max(...pcm)).toBeLessThanOrEqual(0x7fff)
  expect(toPcm16k(new Float32Array([2, -2]), 16000)).toEqual(new Int16Array([0x7fff, -0x7fff]))
})
