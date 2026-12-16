# A11: Blob draws with a pen, like a person

Read `PLAN.md`, `src/anim/boardMotion.ts` (yours, from A9), `src/lib/sketch.ts` and `answerElements` in `src/screens/Draw.tsx`.

Blob can now draw by hand on the board. The AI describes a picture in a 0-100 box, and `drawingSkeleton` turns it into Excalidraw elements: lines and curves (`line` with `points`, curves have `roundness` type 2), `ellipse`, `rectangle`, `arrow` and small `text` labels. Diagrams (boxes and arrows) are drawn too.

Right now these parts just fade in one after another (a stopgap I added to `reveal`). The student wants to watch Blob draw like a person with a pen.

## Build
1. **A pen cursor.** A small pen, or Blob's droplet as a pen tip, in our flat style. It appears where the drawing starts, then travels along each stroke while the stroke appears behind it:
   - lines and curves draw along their path;
   - circles draw round once;
   - boxes draw their four sides;
   - arrows draw shaft then head;
   - labels are written left to right, like the answer text.
2. **Moving between strokes.** Between strokes the pen lifts and glides to the next start, as a quick, eased hop. The pace is natural: about 2 to 4 seconds for a 20-part drawing, faster for many small parts. Scale it to the total stroke length.
3. **Diagrams too.** Boxes are drawn by the pen and their labels written, then arrows draw from box to box.
4. **Finishing.** When it finishes, the pen fades out. Blob (already beside the answer, from A9) gives a small happy nudge.
5. **Skipping and reduced motion.** Tapping or pressing a key finishes instantly, as now. With reduced motion, everything appears at once.

The final elements on the board must stay exactly what `answerElements` made (the overlay-only approach you used in A9). Saving and undo must not change.

## Rules
- You may edit `src/anim/boardMotion.ts` and `src/anim/board.css`, and add files under `src/anim/`.
- Do NOT edit `src/screens/Draw.tsx`, `src/index.css`, `src/lib/`, or other screens. Another agent may be editing them.
- No emoji. No new npm dependencies. Do not commit. The dev server is already on port 5180.
- The AI brain is live and costs money: ask at most 3 board questions in total. Good tests are "Draw the graph of y = x^2 - 4" (a drawing) and "How does photosynthesis work?" (a diagram).

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead", then Mathematics), asking a drawing question shows the pen drawing each part, and a diagram question shows the pen drawing boxes and arrows.
- Reduced motion shows the final state at once.
- No console errors.

Finish with the files you changed.
