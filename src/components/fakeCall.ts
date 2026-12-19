import type { LiveCall, LiveEvent } from '../lib/live'

// Same event stream and controls as Live. Each line is a separate turn so
// the rehearsal exercises the real transcription, mood and meter paths.
const turns = [
  ['How do fractions work?', 'A fraction tells us how much of a whole we have.'],
  ['Is it like pizza?', 'How many equal slices can you see?'],
  ['Eight slices.', 'Exactly, well done.'],
  ['I ate four. Half!', 'Amazing!'],
  ['And four more.', 'Whoa!'],
  ['Where did my pizza go?', 'Haha, that was a cheesy joke.'],
  ['Can I have zero eighths?', 'Hmm, let me think.'],
  ['I am stuck.', "That's okay, we can use a drawing."],
  ['Eight slices make nine?', "I'm confused, I only count eight."],
  ['Spin the pizza again.', 'My head is spinning.'],
  ['The last slice is gone.', 'That does sound sad.'],
  ['Poke!', 'That tickles.'],
  ['Can we try another one?', 'Happy to help.'],
]

export function fakeCall(on: (event: LiveEvent) => void): LiveCall {
  let index = 0, muted = false
  let timer: ReturnType<typeof setTimeout>
  function listen() {
    on({ kind: 'state', state: 'listening' })
    on({ kind: 'you', text: turns[index][0] })
    timer = setTimeout(speak, index === 0 || index === 7 ? 2100 : 850)
  }
  function speak() {
    on({ kind: 'state', state: 'speaking' })
    on({ kind: 'blob', text: turns[index][1] })
    index = (index + 1) % turns.length
    timer = setTimeout(listen, index === 7 ? 3900 : 2300)
  }
  timer = setTimeout(listen, 1300)
  return {
    stop: () => clearTimeout(timer),
    mute: off => { muted = off },
    send: text => on({ kind: 'you', text }),
    level: mic => {
      const t = performance.now() / 1000
      return mic && muted ? 0 : (.5 + .5 * Math.sin(13 * t)) * (.72 + .28 * Math.cos(4 * t))
    },
  }
}
