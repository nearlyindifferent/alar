# A16: Blob grows into the Profile, and a motion pass over the new start page

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. To reach the app as a student: open `/?reset`, click Begin, Next, type any name in `.onb-name`, Next, "Use the sample student instead", wait about 3 seconds, then "Start studying".

## What this is

The start page now has a slim top bar (logo left, a two-option pill: My subjects / My work) and a big Blob in the bottom-right corner (`.corner-blob` in `src/screens/Home.tsx`, styles in `src/styles/shell.css`, Blob drawn by `LiquidBlob` from `src/anim/LiquidBlob.tsx` at size 148). Clicking Blob opens the Profile (`src/screens/Profile.tsx`, card styles in `src/anim/card.css`). Today that opening is a plain clip-path circle growing from the corner (`sheet.animate(...)` in Home.tsx around lines 80 to 190).

Areeb (Grade 8, the designer) wants: "when you click it, it will smoothly open the profile... the animation itself should open like this, like the blob getting big." He also wants a lot more motion across the app, done with taste.

## Do this

1. **Blob grows into the Profile (the main job).** Clicking the corner Blob should feel like Blob himself swelling up and becoming the Profile:
   - Blob squashes a little (anticipation), then swells; his body grows from the corner and floods the screen in his colour (`--accent`), liquid at the edge, not a perfect circle.
   - As the flood settles, it recedes to reveal the Profile page, and the big Blob on the Profile card arrives as if it is the same Blob that just grew (a shared-element feel: same colour, same glasses, landing in place on the card).
   - Closing (the corner button says Back) plays it in reverse: the card's Blob shrinks back into the corner.
   - About 700 to 1000 ms each way. It must never block clicks for longer than the animation, and a fast double-click must not break it.
2. **Top pill tabs.** The filled black indicator slides between My subjects and My work (it does not jump), and the page below changes with a short, calm slide plus fade in the direction of travel.
3. **Subject panel** (`src/screens/SubjectPage.tsx`, `src/styles/sources.css`):
   - Chapters fold and unfold with a smooth height change, and the chevron turns.
   - Hide panel and Show panel slide the panel out and in, with the board widening smoothly.
4. **My work** (`src/screens/Work.tsx`, `src/styles/work.css`):
   - Ticking a Today item draws the tick and fades and collapses the row.
   - The "3 things to do, about 1 hour 10 minutes" line updates with a small number roll.
   - Month view opens and closes with a smooth height change.
5. **Corner Blob life.** While idle he sometimes blinks or glances. When XP lands (`.xp-hit`), he does a happy bounce. Keep his flat look.

## Look rules (strict)

- Blob is always the flat blue-by-default Blob with black glasses, in the student's chosen colour (`--accent`). No shading, gradients, glows or shadows on Blob. 3D only from motion.
- Calm, not bouncy-cartoon. Ease-out for arrivals, short springs only where something is alive (Blob).
- Reduced motion (`reduced()` in `src/anim/motion.ts`, which also honours `html[data-calm]`): no flood and no slides. Profile simply appears, tabs switch instantly, folds open instantly.
- Keep it cheap: animate transform, opacity and clip-path only; no layout thrash in loops; nothing runs when the tab is hidden.
- No new npm dependencies. No emoji in code, copy or comments.

## Files

You may edit: `src/screens/Home.tsx`, `src/styles/shell.css`, `src/screens/Profile.tsx`, `src/anim/card.css`, `src/screens/SubjectPage.tsx`, `src/styles/sources.css`, `src/screens/Work.tsx`, `src/styles/work.css`, and any file in `src/anim/` (new files there are fine). Do not touch anything else. No other agent is running right now.

Do not change behaviour, copy or data: only motion. Keep every existing button, label and `aria-*` working. Do not commit.

## Check and report

- `npx tsc -b` must pass and `npx vitest run` must stay green (63 tests).
- Save screenshots at 1440x900 and 390x844 to `C:\Users\Areeb\Pictures\alar-A16\`: the Blob-grows sequence (start, flood, reveal, settled Profile), the reverse, the tab slide mid-way, a chapter mid-fold, and My work mid-tick.
- Finish with the files you changed, what each motion does in one line, and the screenshot paths.
