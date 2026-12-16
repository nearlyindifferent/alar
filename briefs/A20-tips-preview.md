# A20: Tips preview (Blob's thinking dots as cosmetics)

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). Do not start a dev server; I will serve your page myself on port 5190.

Read `BRAND.md` first: calm, lots of white, black as the house colour, Blob in the student's accent colour, flat (no gradients, glows, shadows or shading), 3D only from motion.

## The idea

When Blob thinks (`mood="thinking"` in `src/anim/LiquidBlob.tsx`), his arm tips pinch off and six dots orbit him, joined by thin links (`src/anim/thought.ts`, `orbits`, `paintThought`). Areeb wants these dots to become an unlockable cosmetic called **Tips**, and he especially wants a **black hole**. Before we build unlocking, he wants to SEE the styles. Your job is only the visuals and a preview page.

Six styles, from plain to rare:

1. **Classic**: exactly today's dots. The default; it must look and move the same as now.
2. **Rings**: each dot is a hollow ring instead of a filled disc.
3. **Orbit**: the dots ride on a faint thin elliptical track that turns with them, like a tiny solar system around Blob.
4. **Sparks**: the dots are small four-point stars that twinkle (scale pulse, slight rotation) as they orbit.
5. **Comet**: each dot leaves a short tapering tail behind it along its path (flat, made from shapes or a stroked path, no blur filters).
6. **Black hole**: the rarest. While Blob thinks, a small black hole forms beside him: the dots spiral inward toward a black disc and get swallowed, a thin ring in the accent colour (an accretion ring, drawn as flat shapes, tilted in perspective by motion) turns around it, then the dots are spat back out and return to Blob's arms when he stops thinking. It must read clearly as a black hole at Blob's normal size, and still look right on the dark grey theme (the ring and a thin outline keep the black disc visible on dark backgrounds).

Make each one beautiful and alive. All flat: one colour per shape, no gradients or glows.

## How to build it

- Add an optional `tips?: 'classic' | 'rings' | 'orbit' | 'sparks' | 'comet' | 'blackhole'` prop to `LiquidBlob` (default `'classic'`). With the default, the app must look and behave exactly as it does now. Do not wire it into settings, profile or any screen yet.
- Keep the code for the styles small and in `src/anim/` (for example extend `thought.ts`, or add one `tips.ts`).
- Respect reduced motion the way LiquidBlob already does.
- Make a preview page: `tips.html` at the repo root (copy the setup of `lab.html`) with its own entry `src/anim/tipsLab.tsx`. It shows the six styles in a grid of six cards, each with a real `LiquidBlob` thinking in a loop, the style's name, and a one-line "how you earn it" in small grey text:
  - Classic: From the start
  - Rings: 10 Learn stars
  - Orbit: Silver card
  - Sparks: 7-day streak
  - Comet: Gold card
  - Black hole: Special card
- At the top of the page: a row of the eight theme colours (the same ones `BlobSettings.tsx` offers) so Areeb can recolour every Blob at once, a light/dark page switch, and a button that makes all Blobs stop and start thinking again so he can see the dots return to the arms. Clicking a card makes that Blob big in the centre (and click again to go back).
- Typography and layout as calm and well made as the rest of the app. Black chrome; colour only on Blob.

## Checks before you finish

- `npx tsc -b` passes.
- `npx vitest run` passes (78 tests).
- You did not change anything outside `src/anim/`, `tips.html`, and (only if needed to make `tips.html` build) `vite.config.ts`.
- Write a short note of what you made to your result file. No emoji.
