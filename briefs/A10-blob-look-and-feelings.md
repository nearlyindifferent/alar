# A10: Blob's wardrobe and Blob's feelings

Read `PLAN.md` first. Then read `src/anim/LiquidBlob.tsx`, `src/anim/blobMotion.ts`, `src/anim/Gooey.tsx`, `src/screens/BlobSettings.tsx`, `src/lib/blobLook.ts`, `src/lib/theme.ts`, and the `.bs` rules in `src/index.css`.

Blob is our mascot: a flat blue liquid body with round glasses and two droplet "arms" that stretch out and snap back. The student, Areeb, wants Blob to feel like a character you own and dress up, and to show more feeling when it works hard.

Our look must stay ours. The rules:
- Flat colour and no shading. 3D comes from motion only.
- Our Blob shape and our glasses stay the default.
- Use the reference apps for structure only: tabs, a colour row, a grid of items. Never copy their shapes or art.

## 1. The customiser (rewrite `BlobSettings.tsx`)
- Remove the colour-scheme tiles. In their place, put one row of 8 colour swatches (the 8 `THEMES`). Tapping a swatch recolours Blob and the app accent at once, as `settings.theme` already does.
- Under the swatches, add tabs: **Eyes, Glasses, Hair, Hats, Extras**. Each tab shows a grid of square tiles. Each tile previews the item on a small grey Blob silhouette, and the selected tile gets an accent ring. A big live Blob on the left (on top on a phone) shows the result.
- Keep the existing settings: the name and the answer style. Put them in a final **About** tab, or below the grid. Keep their behaviour.
- Save to `settings.look` (type `BlobLook` in `src/lib/blobLook.ts`). You own `blobLook.ts`: add a cosmetics catalogue there (ids, labels, and the SVG for each). Old saves with no `look` use `DEFAULT_LOOK`.

## 2. The cosmetics (draw them as SVG, flat, our line weight)
At least:
- **Eyes, 6:** default, sparkle, sleepy, determined, star, happy arcs.
- **Glasses, 8:** our default round pair, none, square, aviator, star-shaped, heart-shaped, visor, monocle, 3D-cinema.
- **Hair, 6:** none, tuft, curly top, spiky, swoosh, bun.
- **Hats, 8:** none, beanie, cap, graduation cap, crown, wizard hat, beret, party hat.
- **Extras, 6:** none, headphones, bow tie, scarf, pencil behind ear, tiny book.

Every item must:
- sit correctly on the body;
- move with Blob's head and lean;
- never cover the eyes unless that is the point (visor);
- read at 44px as well as at 160px.

`LiquidBlob` reads `settings.look` from the store itself, so every Blob in the app wears the outfit. Add a `look` prop that overrides the store, for the previews.

## 3. Feelings: thinking hard
Add this to `LiquidBlob`. When `mood` stays `'thinking'` for more than about 2.5 seconds, Blob escalates into deep thought:
- The two droplet arms pinch off and become free balls that orbit the body, fast at first.
- More balls appear, up to about 6, on different orbits.
- Thin lines connect neighbouring balls into a little network, like it is joining ideas.
- The body wobbles in a short "freak out" (squash, quick shakes).
- When the mood changes (the answer arrives), the balls fly back in and merge, the body settles with one soft overshoot, and Blob is calm again.

Respect `prefers-reduced-motion`: show a calm still version instead. Keep it smooth at 60 fps: animate transforms, no layout. It must look good at 44px (in the board's ask box) and at 120px (the subject home).

## Rules
- You may edit `src/anim/LiquidBlob.tsx`, `src/anim/blobMotion.ts`, `src/anim/Gooey.tsx`, `src/screens/BlobSettings.tsx` and `src/lib/blobLook.ts`, and add files under `src/anim/`. Put CSS in a NEW file, `src/anim/blob.css`.
- Do NOT edit `src/index.css`, `src/lib/types.ts`, `src/screens/Home.tsx`, `src/screens/Draw.tsx`, `src/screens/Work.tsx`, or anything else. Other agents are editing those right now.
- Keep `LiquidBlob`'s existing props working; every screen uses it.
- No emoji. No new npm dependencies. Do not commit. The dev server is already on port 5180, so do not start another.

## Done means
`npx tsc -b` and `npx vitest run` pass. On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead"):
- open a subject and tap Blob: the new customiser opens;
- dress Blob in each tab and change the colour, and it shows everywhere after saving: the subject home, the board ask box, and the Learn path;
- ask a question on a board: while Blob thinks for more than 2.5 seconds, it goes into deep thought and settles when the answer lands. The brain is live and costs money: ask at most 3 questions. Answers take about 10 seconds.
- There are no console errors.

Finish with the files you changed.
