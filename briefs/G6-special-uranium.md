# G6: Special goes back to uranium, and the particles come alive

You were partway through `briefs/G5-special-titanium.md` when the student changed direction. Your uncommitted G5 work is still in `src/screens/Profile.tsx` and `src/anim/card.css`; continue from it, and do not throw it away. The last committed version (`git show HEAD:src/anim/card.css`) has the original Special look.

The student said: remove the titanium. Go back to the "uranium" look, which is the original Special from G4: a black field with the acid lime/yellow-green (`#d9ff4a`-ish, as committed) and Blob blue. They love the particles that come out of the card, and want them animated.

## Build
1. **Special background: uranium again.**
   - Restore the black and lime look from the committed G4 version.
   - Remove the brushed titanium, the grain, the chromatic/holo sheen and the metal highlight from Special.
   - A faint lime glow on the edge or around the number is fine if it helps the "radioactive" feel. Keep it flat and graphic: no metallic shading.
2. **Keep from your G5 work:**
   - the flat droplets and strokes that break out of the card frame;
   - Blob and its droplets parallaxing past the card edge;
   - the 3D tilt toward the pointer;
   - the tier chips that preview each tier with a "Preview" tag.
3. **Animate the particles.** This is the main ask. The particles that leave the card are alive:
   - they float and orbit around the card at different speeds and depths;
   - some drift out from Blob and return, like Blob's deep-thought droplets;
   - they pulse gently in lime and Blob blue, like something faintly radioactive;
   - they react to the tilt (nearer ones move more);
   - when the Special card arrives or a tier-up happens, they burst out from Blob and settle into their orbits.
   Keep it smooth (transform and opacity only, about 6 to 14 particles), and pause it when the tab is hidden. With reduced motion, the particles sit still in place.
4. The other tiers (Bronze, Silver, Gold) stay as committed. Only Special gets the particles.

## Rules
- Blob stays our flat blue Blob with glasses, with the student's colour and cosmetics. Do not add gradients or shading to Blob.
- It must look good at 1440x900 and 390x844. The particles must not block the Customise button or the chips from being clicked (use `pointer-events: none`).
- You may edit only `src/screens/Profile.tsx` (the card and the chips) and `src/anim/card.css`.
- Do not touch other files; other agents are working on the board and Blob's motion files.
- No emoji. No new npm dependencies. Do not commit. No AI calls. Preview tiers with `http://localhost:5180/?card=special`, or with the chips.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- You have taken these screenshots:
  - Special at rest;
  - Special tilted;
  - Special mid-burst;
  - Special on a phone;
  - Gold, unchanged.
- No console errors.

Finish with the files you changed and the screenshot paths.
