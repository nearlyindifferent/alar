import { expect, it, vi } from 'vitest'
import { fakeCall } from '../components/fakeCall'
import { emotionFor, emotionHold } from './blobEmotion'

it.each([
  ['Great work!', 'proud'], ['You got it.', 'proud'], ['Amazing', 'excited'], ['Yes!', 'excited'],
  ['Which side?', 'curious'], ['Hmm...', 'thinking'], ['Let me think', 'thinking'],
  ['Not quite!', 'empathetic'], ["That's okay.", 'empathetic'], ['Don’t worry!', 'empathetic'],
  ['Ha ha!', 'laughing'], ['Haha', 'laughing'], ['A little joke', 'laughing'],
  ['Whoa!', 'surprised'], ['Wow', 'surprised'], ['I’m confused', 'confused'], ['My head is spinning', 'dizzy'],
  ['That tickles', 'tickled'], ['That sounds sad', 'sad'], ['Glad to help', 'happy'],
  ['Great job! What comes next?', 'curious'], ['The hypotenuse is opposite the angle.', 'talking'],
])('reads %s as %s', (blobText, mood) => {
  expect(emotionFor({ state: 'speaking', blobText })).toBe(mood)
})

it('reacts to the student without replaying the previous reply', () => {
  expect(emotionFor({ state: 'listening', blobText: 'Wow!' })).toBe('listening')
  expect(emotionFor({ state: 'listening', youText: 'I don’t get it' })).toBe('empathetic')
  expect(emotionFor({ state: 'speaking', youText: "I'm stuck" })).toBe('empathetic')
  expect(emotionFor({ state: 'connecting' })).toBe('thinking')
  expect(emotionFor({ state: 'ended' })).toBe('idle')
})

it('holds a reaction across fragments, then releases it even if the transcript stops', () => {
  const hold = emotionHold()
  expect(hold('talking', 10).mood).toBe('talking')
  expect(hold('proud', 20).mood).toBe('proud')
  expect(hold('proud', 340).retry).toBe(0)
  const pending = hold('curious', 430)
  expect(pending.mood).toBe('proud')
  expect(pending.retry).toBeGreaterThan(0)
  expect(hold('listening', 430 + pending.retry).mood).toBe('listening')
  expect(emotionHold()('surprised', 440).mood).toBe('surprised')
})

it('rehearses every expression through the transcript rules and stops cleanly', () => {
  vi.useFakeTimers()
  const seen = new Set<string>()
  const call = fakeCall(event => {
    if (event.kind === 'blob') seen.add(emotionFor({ state: 'speaking', blobText: event.text }))
    if (event.kind === 'you') seen.add(emotionFor({ state: 'listening', youText: event.text }))
  })
  try {
    vi.advanceTimersByTime(48000)
    expect(seen).toEqual(new Set(['listening', 'talking', 'thinking', 'happy', 'sad', 'tickled',
      'excited', 'proud', 'curious', 'surprised', 'laughing', 'empathetic', 'confused', 'dizzy']))
    call.mute(true)
    expect(call.level(true)).toBe(0)
    call.stop()
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})
