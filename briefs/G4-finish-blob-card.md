# G4: Finish Blob's poster card (continue A12)

Codex started `briefs/A12-blob-card-poster.md` but stopped partway through when it hit its usage limit. Read that brief first; it is the full spec, and you are finishing it.

What Codex already did, uncommitted:
- moved the card styles from `src/styles/game.css` into the new `src/anim/card.css`;
- rewrote the card part of `src/screens/Profile.tsx`.

Check what state it is in (`git diff src/screens/Profile.tsx src/styles/game.css`, and read `src/anim/card.css`), then finish the job to the A12 spec. In short: a poster, not a trading card. Blob is huge and bleeds off the edges, the overall number is enormous, there are flat colour worlds per tier, the motion is confident, and reduced motion is respected.

## Rules
- You may edit only `src/screens/Profile.tsx`, `src/anim/card.css`, and the card rules in `src/styles/game.css`.
- Do not edit `LiquidBlob.tsx`, `BlobOutfit.tsx`, `blobMotion.ts`, anything `board*` in `src/anim/`, `src/screens/Draw.tsx`, `src/lib/`, or `src/index.css`. Other agents are working there.
- Blob stays our flat blue Blob with glasses (no shading or gradients on Blob) and wears the student's colour and cosmetics.
- No emoji. No new npm dependencies. Do not commit. The dev server is already on port 5180. No AI calls.

## Done means
The same as A12:
- `npx tsc -b` and `npx vitest run` pass;
- all four tiers screenshotted at 1440x900 and one at 390x844, with any temporary forcing removed;
- no console errors.

Finish with the files you changed and the screenshot paths.
