# A13: Blob's hand becomes the pencil

Read `src/anim/boardMotion.ts` and `src/anim/boardPen.ts` (yours, from A9 and A11) and `src/anim/board.css`. Also look at `src/anim/LiquidBlob.tsx`, read only, to see how Blob's side droplets (its "hands") look.

Right now a pen cursor draws Blob's drawings and diagrams on the board, and Blob flies to the answer margin. The student wants the pen to come from Blob itself.

## The moment, in order
1. **A hand breaks off.** Blob is at the answer margin. One of its side droplets pulls away from the body with a gooey stretch and snap, the way droplets break off in the deep-thought state from A10. It travels to where the drawing starts.
2. **A pencil appears.** Once the droplet gets there, a small flat pencil pops into its grip with a quick squash and stretch. The droplet holds the pencil near its tip, so it reads as "Blob's hand holding a pencil".
3. **It draws.** The droplet and pencil draw every stroke, as the pen does now:
   - it lifts between strokes, glides to the next start, and writes the labels;
   - the stroke appears exactly under the pencil tip;
   - the same pacing rules as A11 apply.
4. **The pencil vanishes.** When the drawing is done, the pencil disappears in a quick "spell": a tiny burst of 4 to 6 droplet sparks in Blob blue and a pop, under 300 ms. No emoji or star clip-art; it is made from our flat droplet shapes.
5. **The hand flies home.** The droplet flies back to Blob and reconnects with the same gooey snap, and Blob gives its small happy nudge.

Diagrams (boxes and arrows) use the same moment. A board answer with no drawing or diagram has no hand-off.

## Rules
- Everything stays in the overlay, as in A9 and A11. The final board elements must stay exactly what `answerElements` made, and saving and undo must not change.
- Tap or press a key to finish instantly. With reduced motion, show the final state at once with no hand-off.
- Blob must stay our flat blue Blob with glasses and the student's colour and cosmetics. Do not add shading or gradients.
- You may edit only `src/anim/boardMotion.ts`, `src/anim/boardPen.ts` and `src/anim/board.css`, and add new files under `src/anim/` whose names start with `board`.
  - Another Codex run is editing `src/screens/Profile.tsx`, `src/anim/card.css` and possibly `LiquidBlob.tsx`, `BlobOutfit.tsx` and `blobMotion.ts`. Do NOT touch those.
  - If the board Blob's real droplet can't be hidden from outside, fake it in the overlay: cover the droplet's spot and draw a matching droplet in Blob's current colour.
- Do NOT edit `src/screens/Draw.tsx`, `src/lib/`, `src/index.css`, or other screens.
- No emoji. No new npm dependencies. Do not commit. The dev server is already on port 5180.
- The AI brain is live and costs money: ask at most 3 board questions in total. Use "Draw the graph of y = x^2 - 4" (Mathematics) and "How does photosynthesis work?" (Biology).

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- You have taken screenshots at these points in the moment:
  - the droplet breaking off;
  - the hand with the pencil mid-stroke;
  - the spell;
  - the hand reconnected.
- Reduced motion shows the final state at once.
- No console errors.

Finish with the files you changed and the screenshot paths.
