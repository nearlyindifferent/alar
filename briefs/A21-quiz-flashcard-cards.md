# A21: Quiz and flashcard cards on the board

You are working in a git worktree of Alar (React 19 + TypeScript + Vite). Do not start a dev server. Read `BRAND.md` first: calm, lots of white, black as the house colour, Blob in the student's accent colour, flat (no gradients, glows or shadows), depth only from motion.

## The idea (Areeb's words, cleaned up)

"In the chat, instead of going somewhere else, you just tell Blob: quiz me on this. It deploys a ready-made template. The template is already there, with the look and the animation; the AI only writes the questions. For example: what is the value of x? A 12, B 6, C 13, D 21."

The data side is done. `askBoard()` in `src/lib/blob.ts` can now return `reply.card`:

```ts
type CardQuestion = { q: string; options: string[]; answer: number; why: string } // exactly 4 options, answer is 0-3
type Card = { kind: 'quiz'; questions: CardQuestion[] } | { kind: 'flashcards'; cards: { front: string; back: string }[] }
```

A quiz has 1 to 5 questions; flashcards 1 to 12 cards. When there is a card, `reply.text` is one short intro line and there is no diagram or drawing. Offline (no AI), "quiz me" still returns a quiz card made from the notes. Do not change `blob.ts`.

## What to build

1. **The two cards**, as new components in `src/anim/` (for example `QuizCard.tsx`, `FlashCards.tsx`, and one CSS file):
   - **Quiz**: one question at a time, the four options labelled A to D as large tappable rows. Tapping one marks it at once: the right option turns green with a tick, a wrong pick turns red and the right one shows green, and the `why` line appears. Then Next. At the end: the score ("4 out of 5") with a small celebration from Blob, and Try again (reshuffled order) or Done. Keyboard: 1 to 4 or A to D to answer, Enter for Next.
   - **Flashcards**: a stack. Tap or Space flips the card (a real 3D turn, flat faces). Two buttons after flipping: Again (goes to the back of the stack) and Got it. A small progress line. At the end, "All done" and Done.
   - Make both feel like a piece of art: the card arrives from Blob's ask bar, options settle in one after another, the flip has weight, the marking has a tiny satisfying motion. Use the sounds in `src/lib/sound.ts` (`play('pick')` on answer, `play('done')` at the end; soft, never more than one at once). Respect reduced motion.
   - Maths in the text is plain (x^2, sqrt(x)); render it as is, readable.
2. **Show them on the board.** In `src/screens/Draw.tsx`, after `askBoard` (around line 290), when `reply.card` exists: still write the intro text on the board as now, and open the card as a floating panel over the board, above the ask bar, centred, about 520 px wide (full width on a phone). Esc or Done closes it. When a quiz ends, write one line on the board in Blob's handwriting the same way answers are written, like "Quiz: 4 out of 5", so the board keeps a record.
3. Colours: the card itself is white with black text and thin grey lines; Blob's accent colour only on the progress and the primary button; green and red only for marking. It must look right on the dark grey theme too.

## Checks before you finish

- `npx tsc -b` passes and `npx vitest run` passes (81 tests).
- Only these change: new files in `src/anim/`, and `src/screens/Draw.tsx`. Nothing else.
- Write a short note of what you made to your result file. No emoji.
