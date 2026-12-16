# A12: Blob's card becomes a poster

Read `PLAN.md`, `src/screens/Profile.tsx` (the card is the `section.player-card`), `src/lib/profile.ts` (overall, tiers, stats), the `.player-card*` rules in `src/styles/game.css`, and `src/anim/LiquidBlob.tsx` and `BlobOutfit.tsx` (yours, from A10).

The Profile card is Blob's FIFA-style card: an overall rating from 1 to 99, a tier (bronze under 65, silver 65 to 74, gold 75 to 84, special 85 and over), and six stats (subjects, STREAK, DONE).

Right now it looks like a normal beige trading card with a small Blob in the corner. The student says it feels "very normal, very mediocre" and does not match Alar's visual identity.

## Direction
Think of a year-in-review poster: big, flat and graphic. The student's reference for the spirit is a black field with a white panel and one huge blue arc sweeping through it, bleeding off the edge (`C:\Users\Areeb\AppData\Local\Temp\claude\s\738167101546\scratchpad\card-ref.png`). Take the boldness and the scale, not the exact shapes.

- **Blob is the hero.** Blob covers most of the card: a large share of it, cropped and bleeding off one or two edges so it feels huge. It is the real `LiquidBlob` with the student's colour and cosmetics, so outfits show up. Blob must stay our flat blue Blob with glasses: no shading, no gradients on Blob, 3D only from motion.
- **The ranking takes the rest, loud.** The overall number is enormous, in a heavy display weight, and could even overlap Blob. The tier name is clear. The six stats sit in a tight, confident strip or grid, with code labels that read instantly (MAT, PHY, CHE, BIO, STREAK, DONE are fine).
- **Each tier is a different flat colour world.** No metallic gradients and no skeuomorphic shine. Getting to gold or special should feel like a reward. Special can be the boldest, for example a dark field with Blob blue at full saturation.
- **Motion.** Use motion the way you did in A10:
  - the card arrives with a confident entrance, and the number counts up;
  - Blob reacts when it is hovered or tapped;
  - a tier-up has its own moment (the `tier-up` state already exists).
  - Respect reduced motion.
- **The page around the card.**
  - The card is the centrepiece of the Profile page. Make it big: roughly 340 to 420 px wide on desktop, and full width on phones.
  - The intro beside it, with the name, tier chips and the "Customise Blob" button, can be restyled to sit well next to the poster.
  - Keep everything below it (the XP and rating tiles, Grades) working. Only touch their styles if the hero layout needs it.
- Use our fonts and Blob blue `#1d3fe0`, and keep it to a few strong colours per tier. It must look good at 1440x900 and at 390x844.

## Rules
- You may edit `src/screens/Profile.tsx` (the card and the hero only, not the grades logic) and anything under `src/anim/`.
  - Move the card's styles out of `src/styles/game.css` into a new `src/anim/card.css`, and delete the old `.player-card*` rules from game.css.
  - Do not edit other rules in game.css.
- Do NOT edit `src/lib/`, `src/screens/Draw.tsx`, `src/index.css`, or other screens. Another agent may be editing them.
- No emoji. No new npm dependencies. Do not commit. The dev server is already on port 5180. No AI calls are needed.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- You have checked each tier. Force each one temporarily, for example with a sample state at around 50, 70, 80 and 90 overall, then remove the forcing.
- You have screenshotted all four tiers at desktop size, and one tier on a phone.
- On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead", then Profile), the card is clearly a poster with a huge Blob.
- No console errors.

Finish with the files you changed and the screenshot paths.
