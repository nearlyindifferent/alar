import { play, soundOn, type Sound } from '../lib/sound'

// play() makes independent voices. Reserve each clip's duration so that
// rapid taps don't stack voices. The two landings may overlap each other.
const duration: Record<Sound, number> = {
  'logo-swell': 388, 'logo-shine': 292, 'drop-1': 202, 'drop-2': 199,
  'blob-born': 133, tap: 63, pick: 280, back: 280, done: 501,
}
let until = 0
let last: Sound | undefined

export function cue(sound: Sound) {
  const now = performance.now()
  if (document.hidden || !soundOn() || (now < until && !(last === 'drop-1' && sound === 'drop-2'))) return
  play(sound, .35)
  last = sound
  // Leave room for HTMLAudioElement startup and the output buffer.
  until = now + duration[sound] + 120
}
