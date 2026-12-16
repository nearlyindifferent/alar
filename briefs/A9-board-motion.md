# A9: Board motion

Read `PLAN.md`, then `src/screens/Draw.tsx`. The board is the chat. The student asks at the bottom, and Blob's answer (and sometimes a diagram of boxes and arrows) is added to the Excalidraw board as elements (`answerElements`). There is a round toolbox button (`.toolbox`) that opens a column of tools, and an ask box (`.board-ask`) with Blob in it.

Our look: flat, white, liquid glass, our Blob (`LiquidBlob`; use it, do not change it). Motion is calm and slow; the student has said fast motion feels wrong. Reuse helpers from `src/anim/motion.ts`, including `reduced()`.

## Moments
1. **Blob writes the answer in.**
   - When an answer arrives, it should look like it is being written: reveal the text line by line (or word by word), left to right, over about 1 to 2 seconds.
   - Diagram boxes then pop in one after another, and arrows draw from start to end.
   - You may do this with an overlay that matches the element positions, or by adding elements step by step with `updateScene`. Either way, the final elements on the board must be exactly the ones `answerElements` makes, so saving and undo still work.
2. **Blob goes to the work.**
   - While Blob is thinking, a small Blob (or its droplet) travels from the ask box to where the answer will appear, and waits there with the thinking mood.
   - When the student has selected part of the board, it goes beside that part.
3. **The toolbox opens like a drop.**
   - The round button stretches upward into the tool column, with the tools appearing one after another. It closes back into the circle.
4. **The starter chips** ("Explain this board" and the others) rise in gently. They hide while Blob is writing.

## Rules
- You may edit `src/screens/Draw.tsx` and add files under `src/anim/`. Put CSS in a NEW file, `src/anim/board.css`, imported from `Draw.tsx`.
- Do NOT edit `src/index.css`, `src/screens/Home.tsx`, `src/lib/`, or the other screens. Another agent is editing some of them right now.
- Keep the behaviour of `ask()`, saving, `firstAsk` and selection the same.
- No emoji. No new npm dependencies.
- No live AI or network calls (offline answers are fine for testing). Do not commit. The dev server is already on port 5180. Do not start another.

## Done means
`npx tsc -b` and `npx vitest run` pass. On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead", then Mathematics):
- ask "Solve x^2 - 5x + 6 = 0" from the middle;
- on the new board, press "Explain this board";
- select a text block and ask about it;
- open and close the toolbox.

Every moment shows, with no console errors, and with reduced motion on the final state appears at once. Finish with the files you changed.
