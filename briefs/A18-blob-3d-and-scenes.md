# A18: Blob feels 3D everywhere, scene transitions, and Blob into the ask bar

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. To reach the app as a student: open `/?reset`, click Begin, Next, type any name in `.onb-name`, Next, "Use the sample student instead", wait about 3 seconds, then "Start studying".

Read `BRAND.md` first. It is the design philosophy: calm like Apple Notes, lots of white, black as the house colour, Blob in the student's accent colour, flat (no gradients, shadows or shading), 3D only from motion.

## What Areeb (Grade 8, the designer) asked

1. **Customising Blob feels 2D.** In Customise Blob (`src/screens/BlobSettings.tsx`), tapping decals, outfits, hats and colours feels flat. Make Blob there feel like a solid 3D object:
   - he turns and tilts toward the cursor on hover;
   - he sometimes looks at the cursor by himself;
   - each new item lands on him with a little 3D spin or pop, and he reacts (a look down at it, a happy wiggle);
   - colour changes sweep over him rather than snapping.
   The same "looks at your cursor sometimes, tilts on hover" should hold for the big Blob on the subject start page (`SubjectHome` in `src/screens/Home.tsx`) and the corner Blob.
2. **Scene transitions should be very good looking.** Going from the start page into a subject, from a subject back to My subjects, opening a note, opening Learn, and closing Customise should each have a calm, connected transition: things that exist on both sides move to their new place (shared-element feel), everything else fades and slides a short way. No white flashes and no layout jumps.
3. **Blob goes into the ask bar.** (The start page ask bar now has the same buttons as the board: mic, focus clock, read aloud. Keep them working; a spoken question and a focus start also open the board and should get the same transition.) On the subject start page ("What shall we study in Mathematics?"), when the student clicks into the ask bar and starts typing, the big Blob flies down and shrinks into the small Blob at the left of the ask bar. When the question is sent, the page turns into the board seamlessly: the heading fades, the ask bar glides to its board position, and the board appears behind it. It should feel like ChatGPT's empty chat becoming a conversation. If the student clears the text and leaves the bar, Blob can float back up.
4. **New Blob animations.** Add a few small, characterful moments that fit `BRAND.md` (calm, never noisy). For example: a stretch and yawn after a long idle, peeking at a newly opened note, a nod when a task is ticked, glasses push-up when a question is long. Use them sparingly; at most one surprise every 20 to 30 seconds anywhere.

## Look rules (strict)

- Blob is always the flat Blob in `--accent` with black glasses and white ^ ^ eyes. No shading, gradients, glows or shadows. 3D only from motion: turn, tilt, depth-ordered parts, squash and stretch.
- Black is the house colour for chrome. Do not add colour to panels, tabs or buttons.
- Reduced motion (`reduced()` in `src/anim/motion.ts`, which also honours `html[data-calm]`): no tilts, no flights, no surprises; transitions become instant or a plain short fade.
- Keep it cheap: transform, opacity and clip-path only; one animation loop per Blob; nothing when the tab is hidden.
- No new npm dependencies. No emoji. Do not change copy, data or behaviour beyond motion.

## Files

You may edit: `src/screens/BlobSettings.tsx`, `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Draw.tsx` (only the composer and board entry motion), `src/index.css`, `src/styles/*.css`, and any file in `src/anim/`. Do not touch `src/lib/`, `server/`, `src/audit/`, `attic/`, `src/screens/Parent.tsx`, `src/screens/Profile.tsx` or `src/styles/parent.css` (Neon is rebuilding the parent view). Another agent may be adding files in `src/audit/`; ignore them. Do not commit.

## Check and report

- `npx tsc -b` must pass and `npx vitest run` must stay green.
- Save screenshots and frame strips to `C:\Users\Areeb\Pictures\alar-A18\` at 1440x900 and 390x844: Customise with Blob tilted toward the cursor and mid-item-pop; each scene transition mid-way; the Blob-into-ask-bar flight (start, middle, landed) and the board appearing; two of the new Blob moments.
- Finish with the files you changed, one line per motion, and the screenshot paths.
