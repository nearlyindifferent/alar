# A19: The first minute of Alar, cinematic

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. Open `/?reset` to see the first run from the start (it is `src/screens/Onboarding.tsx`).

Read `BRAND.md` first. It is the design philosophy: calm like Apple Notes, lots of white, black as the house colour, Blob in the student's accent colour, flat (no gradients, shadows or shading), 3D only from motion. The logo is `src/anim/AnimatedLogo.tsx` (a hub with five liquid drops, `logo-mark.png`). Blob is `src/anim/LiquidBlob.tsx`, his outfits are in `src/anim/BlobOutfit.tsx`, and the full Customise screen is `src/screens/BlobSettings.tsx`.

This is the first thing the judges see. Areeb (Grade 8, the designer) wants every click to feel like a piece of art, and the typography to be excellent. Take your time and make it beautiful.

## What Areeb asked, in order

1. **The logo arrives.** The screen starts empty white. The alar logo appears in the centre, cinematically: it grows out of nothing with its drops reaching out (the liquid-arm growth that `AnimatedLogo` already has is the right material), with real depth from motion (a slow turn so the drops pass in front of and behind the hub). The wordmark "alar" writes or fades in beside or under it. Hold for a beat.
2. **The logo rises.** It glides up to the top centre and settles small there, where it stays for the rest of onboarding as the header.
3. **Two drops become Blob.** Two drops come off the logo (for example the big upper-left drop and the bottom drop pinch off at their necks). They fall toward the centre of the page, each with a small squash on landing, meet, merge with a gooey join, and slowly form Blob: the blob body grows, the arms bud out, the black glasses draw on, the ^ ^ eyes blink open. He looks at the student. This is the birth of Blob, so it should feel tender and alive, not fast.
4. **Then the first step appears**, connected to what just happened (no cut): "Hi. I help you study." and Begin. The "I'm a parent" link stays on this first screen.
5. **Every step change is a connected scene.** Begin, Next, naming, making the first subject, adding notes, the ready screen, and "Start studying" should each move things that exist on both sides to their new place, with the rest fading and sliding a short way. No white flashes, no layout jumps. "Start studying" should hand over into the app smoothly (Blob travels toward his corner place, the logo to the top-left wordmark spot).
6. **Customise Blob from the start.** Add one step right after "First, give me a name.": "Make me yours." The student picks Blob's colour (this colour becomes the app theme, `settings.theme`), and can try glasses, eyes, hair, a hat and extras, with the same items as Customise Blob. Reuse the pieces of `BlobSettings.tsx` where you can rather than copying them. Keep it light: colour first and big, outfits as a small optional row; a "Later" option is fine. The chosen look must be saved the same way Customise Blob saves it (`settings.look` / `settings.theme`).
7. **Match every theme.** Whatever colour the student picks, the whole onboarding re-tints to it right away (Blob, the primary buttons, the progress dots, focus rings), and the logo drops take it too once chosen. Check all eight themes look right, including the dark grey one.
8. **Typography.** Make the headings, the input text and the small print feel designed: size, weight, letter spacing, line length and rhythm between the elements. Use the fonts the app already loads; no new font files.

## Sound

Areeb wants sound that is not the default beeps. Use the new `play()` in `src/lib/sound.ts` (already written; do not change its API). The files are short, quiet CC0 sounds from Kenney's Interface Sounds in `public/sounds/`:

| name | use it for |
|---|---|
| `logo-swell` | the logo growing in the centre |
| `logo-shine` | the logo settling at the top |
| `drop-1`, `drop-2` | each drop landing |
| `blob-born` | the merge, the moment Blob exists |
| `tap` | Begin, Next and other forward buttons |
| `pick` | choosing a colour or an outfit item |
| `back` | going back or undoing a choice |
| `done` | "Start studying" |

Volume about 0.3 to 0.4; never more than one sound at once except the two drops. Add a small sound on/off button in the top-right corner of onboarding (a speaker icon, black, with `aria-pressed`) using `soundOn()` / `setSoundOn()`. Browsers block sound before the first click, so the very first logo swell may be silent; do not try to work around that.

## Look and motion rules (strict)

- Blob and the logo stay flat: one colour, black glasses, white ^ ^ eyes. No gradients, glows or shadows. Depth only from motion: turn, tilt, depth order, squash and stretch.
- Black is the house colour for chrome. Colour only on Blob, the logo, the primary buttons and the progress dots.
- The opening sequence should take about 4 to 6 seconds in total and be skippable: any click or key press during it jumps to the end state (Blob formed, first step showing).
- Reduced motion (`reduced()` in `src/anim/motion.ts`, which also honours `html[data-calm]`): no opening sequence; show the end state with a short fade. Sounds still play on clicks.
- Keep it cheap: transform, opacity, clip-path and SVG paths; one animation loop at a time; nothing when the tab is hidden. It must stay smooth on a mid laptop.
- Keep every existing behaviour: naming, the first subject and its colour, file drop and paste, "Skip for now", "Use the sample student instead", the filing animation, "I'm a parent", and the ready screen copy. No new npm dependencies. No emoji.

## Files

You may edit: `src/screens/Onboarding.tsx`, `src/screens/BlobSettings.tsx` (only to share pieces with onboarding), `src/index.css` (onboarding rules), `src/styles/*.css` except `parent.css`, any file in `src/anim/`, and new files you add under `src/anim/` or `src/components/`. Do not touch `src/lib/` (except reading it), `server/`, `src/audit/`, `attic/`, `public/sounds/`, `src/screens/Parent.tsx`, `src/screens/Profile.tsx`, `src/screens/Work.tsx`, `src/styles/parent.css` or `src/styles/game.css`. Another agent may be tidying `src/lib/`, `server/` and `src/styles/game.css` at the same time. Do not commit.

## Check and report

- `npx tsc -b` must pass and `npx vitest run` must stay green.
- Walk the whole first run yourself at 1440x900 and 390x844, with blue and with two other themes, and with reduced motion on.
- Save screenshots and frame strips to `C:\Users\Areeb\Pictures\alar-A19\`: the logo growing (3 frames), rising, the two drops falling and merging into Blob (6 frames), each step, each step change mid-way, the customise step in two themes, the hand-over into the app, and the reduced-motion end state.
- Finish with the files you changed, one line per motion, where each sound plays, and the screenshot paths.
