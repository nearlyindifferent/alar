// These are captions only. The end-of-level voice lines live in Journey.
export const learnLines = {
  read: [
    "I'll read along.",
    "Let's get the gist first.",
    'I brought my good glasses.',
    'Spot anything familiar?',
    'One line at a time.',
  ],
  question: [
    "This one's easy, you got this.",
    'Take your time.',
    'Ooh, I like this one.',
    'What do you reckon?',
    "I've got a hunch. You first.",
  ],
  hard: [
    'Big one. You ready?',
    'Boss question. Bring it on.',
    "Okay, now we're playing.",
    'Tricky one. Show it who’s boss.',
    'Glasses on. Game face on.',
  ],
  right: [
    'You got it. Next!',
    'Too easy for you.',
    'Yes! Keep going.',
    'Called it. You know your stuff.',
    'Nailed it!',
  ],
  wrong: [
    'I thought you were better than that.',
    'Close. Read the why, then go again.',
    'Hmm, not quite.',
    'That one was sneaky.',
    "Oof. Let's see why.",
  ],
  streak: [
    "Three straight! I'm proud of you.",
    'Three for three. Look at you!',
    'A hat trick! I knew you had it.',
    'Three in a row. Teach me?',
    "Didn't miss a single one!",
  ],
  rain: [
    "It's raining on me now...",
    'Good thing I packed this.',
    'My glasses are fogging up.',
    'Tiny cloud. Terrible timing.',
    'I could use a little sunshine.',
  ],
  passed: [
    'Level cleared! High five.',
    'You earned those stars.',
    'We did it! Mostly you.',
    'Look at that score!',
    'That’s one for the books.',
  ],
  failed: [
    "I'm still on your team.",
    "Let's give it another go.",
    'Rematch? I’m in.',
    'We know what to practise now.',
    "You've got this. I'll stick around.",
  ],
  tap: [
    'Hey! Focus on the question.',
    'That tickles.',
    'Boop right back at you.',
    'Careful, my glasses!',
    'Yep, still squishy.',
  ],
}

export type LearnSituation = keyof typeof learnLines

// Remember each situation separately so even two questions with feedback
// in between get different prompts. No retry loop or shared student state.
export function createLearnLinePicker() {
  const last: Partial<Record<LearnSituation, string>> = {}
  return (situation: LearnSituation) => {
    const choices = learnLines[situation].filter(line => line !== last[situation])
    const line = choices[Math.floor(Math.random() * choices.length)]
    last[situation] = line
    return line
  }
}
