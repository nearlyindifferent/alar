# G5: The Special card is titanium

This follows G4, so read `briefs/A12-blob-card-poster.md` and look at the card you just finished (`src/screens/Profile.tsx`, `src/anim/card.css`). You can preview any tier with `http://localhost:5180/?card=special`, and likewise `silver` or `gold`; `?card=off` stops the preview.

The student wants the Special tier (85+) to feel like the top prize. Everything below applies to Special only; Bronze, Silver and Gold stay as they are.

## Build
1. **Titanium.** The card face is brushed titanium:
   - a cool grey metal with fine brushed lines (a repeating linear gradient at a slight angle is enough);
   - a chromatic, iridescent sheen across it, shifting through soft blue, violet, teal and a little warm gold, like oil on metal or a holo foil, kept tasteful;
   - Blob blue `#1d3fe0` stays the strongest colour on the card.
2. **Shiny and 3D on hover.** When the pointer is over the card it tilts toward the pointer in 3D (perspective plus rotateX/rotateY, at most about 12 degrees). As it tilts:
   - the chromatic sheen and a bright specular highlight slide across the metal, following the pointer;
   - on touch, a gentle idle sway plays instead;
   - on pointer leave, it eases back flat.
3. **Things break out of the card.** Parts come off the card in depth, as if the card were a window:
   - Blob's body and one or two of its droplets extend past the card's edge (top or side) and sit at a higher translateZ, so they parallax more than the card when it tilts;
   - the big overall number can sit slightly forward too;
   - add a few flat droplet shapes or path strokes in our style that leave the frame and float around it.
   All of this must be flat shapes: depth comes only from layering and motion, never from shading on Blob.
4. **Arrival.** When the Special card first appears, the sheen sweeps across it once.

5. **Tap a tier chip to see that card.** The Bronze, Silver, Gold and Special chips beside the card become buttons.
   - Tapping one calls `previewTier(tier)` from `src/lib/profile.ts` (already there) and re-renders, so the card instantly shows that tier, with its tier-up moment.
   - Tapping the chip that is already showing calls `previewTier(null)` to go back to the real rating.
   - While previewing, show a small "Preview" tag on the card.
   - The student said they could not find the other versions of the card, so this must be obvious.

## Rules
- Blob itself stays our flat blue Blob with glasses, with the student's colour and cosmetics. Do not add gradients or shading to Blob. The metal and the sheen belong to the card, not to Blob.
- Respect reduced motion: no tilt, no sweep and no idle sway, but keep the static titanium look.
- It must look good at 1440x900 and 390x844. Nothing that leaves the card may cover the Customise button or the page text in a way that breaks it.
- You may edit only `src/screens/Profile.tsx` (the card) and `src/anim/card.css`.
- Do not edit other files; other agents are working on the board and Blob's motion files.
- No emoji. No new npm dependencies. Do not commit. No AI calls.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- You have taken these screenshots:
  - Special at rest;
  - Special tilted, with the pointer near a corner;
  - Special on a phone;
  - Gold, to show it is unchanged.
- No console errors.

Finish with the files you changed and the screenshot paths.
