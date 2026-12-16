# A8: Motion for the new two-level layout

Alar was just restructured. Read `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Subjects.tsx`, `src/screens/Draw.tsx`, and the CSS block `/* ===== Two levels ... */` at the end of `src/index.css`. Reuse helpers from `src/anim/motion.ts` and `src/anim/blobMotion.ts`. The look is flat, white, liquid glass, using our Blob (`LiquidBlob`) and our logo (`AnimatedLogo`). Keep motion calm and slow: the student said earlier motion was too fast.

## Moments
1. **Chat becomes a note** (the main one). In the Blob panel, the + menu has "Turn this chat into a note". When it is pressed:
   - the chat messages gather into a circle;
   - a circular colour fill in `--accent` spreads out from the + button;
   - the panel morphs into the full note board as the new note opens;
   - the hand-drawn text appears on the board.
   Today `toNote()` in `BlobPanel` creates the note at once. You may delay the state change until the animation finishes, but the note must always end up created and open.
2. **Blob grows out of the corner.** The `.blob-orb` glass circle in the top-right expands into the `.blob-panel` (same top-right anchor), and shrinks back into the circle when closed. Blob itself moves from the small orb to the panel header.
3. **A note opens full-screen.** Clicking a source in the left panel: the source row expands into the note board, and the tab appears in the tab bar.
4. **Entering a subject.** On My subjects, the clicked subject card grows into the subject workspace: the Sources panel slides in from its left and the Learn units rise in. Going back reverses it into the card.
5. **Learn units.** Unit cards rise in one after another. The pressed unit sinks onto its darker edge (already in CSS), then the Journey opens.
6. **Logo.** On My subjects, the `AnimatedLogo` next to "alar" plays its intro once.

## Rules
- No emoji. No shadows or gradients for depth, beyond the glass already in the CSS.
- Respect `reduced()`: show end states with no movement.
- No new npm dependencies.
- You may edit `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Subjects.tsx`, the Two levels CSS block, and add files under `src/anim/`. Do not change `src/lib/`, `Journey.tsx`, `Draw.tsx` logic, `server/` or `.env`.
- No live AI or network calls. Do not commit. The dev server is already on port 5180. Do not start another.

## Done means
`npx tsc -b` and `npx vitest run` pass. On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead"):
- open Mathematics;
- open a source;
- open Blob, ask "Solve x^2 - 5x + 6 = 0", then use + and "Turn this chat into a note";
- go back to My subjects.

Every moment above shows, with no console errors, and works on a 390 px wide phone too. Finish with the files you changed.
