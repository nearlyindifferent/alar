import type { CallState } from '../components/BoardCall'
import type { Mood } from './LiquidBlob'

type Turn = { state: CallState; blobText?: string; youText?: string }

// Consider the current sentence, including its punctuation. Live transcriptions
// arrive in fragments, sometimes several sentences before the next speaker.
export function emotionFor({ state, blobText = '', youText = '' }: Turn): Mood {
  if (state === 'connecting') return 'thinking'
  if (state === 'ended') return 'idle'
  const recent = (text: string) => text.slice(-200).toLowerCase().replaceAll('’', "'").trim().split(/[.!?]\s+/).at(-1)!
  const you = recent(youText)
  const stuck = /\b(stuck|lost|confused|struggling|too hard|no idea|can't do|don't (get|know|understand)|help me)\b/.test(you)
  if (state === 'listening') return stuck ? 'empathetic' : 'listening'

  const line = recent(blobText)
  if (/\b(not quite|that's (ok(ay)?|alright)|don't worry|no worries|take your time|it's ok(ay)?)\b/.test(line)) return 'empathetic'
  if (/\b(ha( ?ha)+|he( ?he)+|lol|joke|funny|pun)\b/.test(line)) return 'laughing'
  if (/\b(wow|whoa|woah|oh my)\b/.test(line)) return 'surprised'
  if (/\b(hm+|let me think|let's think)\b/.test(line)) return 'thinking'
  if (/\b(confused|puzzled|doesn't add up|not sure|mixed up)\b/.test(line)) return 'confused'
  if (/\b(dizzy|head is spinning)\b/.test(line)) return 'dizzy'
  if (/\b(tickle[sd]?|giggle[sd]?)\b/.test(line)) return 'tickled'
  if (/\b(sad|sorry to hear)\b/.test(line)) return 'sad'
  if (/\b(well done|great( job| work)?|excellent|brilliant|nicely done|nice( work| job)?|correct|exactly|perfect|proud|nailed it|you got it|that's right)\b/.test(line)) return 'proud'
  if (/\b(amazing|incredible|fantastic)\b|!/.test(line)) return 'excited'
  if (line.includes('?')) return 'curious'
  if (/\b(happy|glad|hooray)\b/.test(line)) return 'happy'
  return !line && stuck ? 'empathetic' : 'talking'
}

// Each call owns its hold. Plain speech can react immediately, but a
// distinctive expression needs time to land before another takes its place.
export function emotionHold() {
  let current: Mood = 'idle'
  let until = 0
  return (next: Mood, now: number) => {
    if (current !== next && (now >= until || next === 'idle')) {
      current = next
      until = now + (['idle', 'talking', 'listening'].includes(next) ? 0 : 1050)
    }
    return { mood: current, retry: current === next ? 0 : until - now }
  }
}
