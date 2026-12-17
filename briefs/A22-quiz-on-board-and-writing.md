# A22: The quiz lives on the board, and Blob writes instead of popping

You are working in a git worktree of Alar (React 19 + TypeScript + Vite, Excalidraw boards). Do not start a dev server. Read `BRAND.md` first: calm, white, black house colour, Blob in the accent colour, flat (no gradients, glows or shadows), depth only from motion.

## 1. The quiz is written on the board (Areeb's idea, in his words)

"I'm on a note and say: Blob, can you ask me some quiz questions on this? I can tell Blob how difficult, mathematical or not. Blob makes it, and the quiz is there on the board. There is a Lock button that locks it, so it can't be moved anymore and I can't write over it. Then I answer on the board, and Blob knows where it is."

Your earlier floating `QuizCard` was the wrong idea; it is in `attic/snippets/QuizCard-floating.tsx` now (do not bring it back). Flashcards keep their floating panel (`FlashCards.tsx`, `StudyPanel.tsx`); leave them as they are.

`askBoard()` (`src/lib/blob.ts`, do not change it) returns `reply.card = { kind: 'quiz', questions }` where each question is either:
- multiple choice: `{ q, options: [4 strings], answer: 0-3, why }`, or
- written (maths with working): `{ q, why }` where `why` is the worked answer. No options.

In `src/screens/Draw.tsx` (around the `askBoard` call), when the reply is a quiz:

- Write it onto the board in Blob's handwriting, the same way answers are written (`answerElements`, `drop`, the hand font), as one block under the question: a heading like "Quiz: 4 questions", then each question numbered. Multiple choice shows A) B) C) D) on one or two lines. **Under every question, leave a clear working space** for the student's pen: an empty area about 160 px tall with a faint dotted outline and a small grey label "Your working" (bigger for written maths questions). Questions must not overlap anything already on the board.
- Keep the answer key with the quiz (for example in the elements' `customData`), never visible on the board.
- **Lock button**: a small pill attached to the top-right corner of the quiz block that follows it when the board scrolls or zooms. "Lock" makes every element of the quiz `locked` (it cannot be moved, resized, erased or edited; the student can still write in the working spaces with the pen). When locked it says "Unlock" with a lock icon. New quizzes arrive unlocked so the student can place them, then lock them.
- **Marking**: while a quiz is on the board, a chip "Mark my quiz" appears with the other chips (Explain this board, Quiz me on this, Check my working). It sends the picture of the quiz area with the student's handwriting to `askBoard` with a question that includes the answer key, so Blob marks each question: he writes a tick or a cross and one short line beside each question (for written ones, which step went wrong), and the score at the end, in his handwriting. A correct quiz earns XP the way the Learn game does if there is an easy existing function for it; otherwise skip XP.

## 2. Blob writes, not pops

Today Blob's answers pop onto the board. Areeb wants them to look like they are being written: text and drawings appear stroke by stroke, left to right and line by line, quickly (a short answer in about one second, a long one at most about three), with no pen or pencil icon. It should feel like fast, confident handwriting. This applies to every answer Blob writes on a board, including the quiz and the marking. Reduced motion: appear at once.

**Paper sound**: while Blob is writing, play a soft, quiet pencil-on-paper sound. Make it with the Web Audio API (filtered noise in short strokes that follow the writing), so no sound file is needed. Very quiet, never harsh; it respects the sound switch (`soundOn()` in `src/lib/sound.ts`) and the board's voice/sound settings, and stops the moment writing ends.

## Checks before you finish

- `npx tsc -b` passes and `npx vitest run` passes (82 tests).
- Only these change: `src/screens/Draw.tsx` and files in `src/anim/`. Not `blob.ts`, not `Home.tsx`, nothing else.
- Write a short note of what you made to your result file. No emoji.
