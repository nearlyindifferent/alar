import { play } from '../lib/sound'

// play clones clips. Leave room for pick (280 ms) and done (501 ms)
// even if the student answers and presses Enter in quick succession.
let quietAt = 0
export function cue(sound: 'pick' | 'done') {
  const now = performance.now()
  const wait = Math.max(0, quietAt - now)
  if (wait && sound === 'pick') return
  quietAt = now + wait + (sound === 'pick' ? 320 : 550)
  if (wait) window.setTimeout(() => play(sound, .25), wait)
  else play(sound, .25)
}
