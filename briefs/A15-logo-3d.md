# A15: The alar logo, alive in 3D now and then

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one.

## What this is

`src/anim/AnimatedLogo.tsx` is the alar mark: a hub with five liquid drops on arms. It already has an intro, a loop, a still mode, a pointer parallax, and each arm has a `depth`. It shows at the top left of the start page (size 30, `play="intro"`) and small above "What shall we study in X?" inside a subject (size 22, `play="still"`). `src/anim/lab.tsx` (open http://localhost:5180/lab.html) shows it big for testing.

Areeb (Grade 8, the designer) says: "our logo should sometimes also have those 3D properties", like the Blob card on the Profile, which tilts in 3D under the pointer and has parts that escape the card.

## Do this

- **Now and then, a 3D moment.** While idle, every so often (roughly every 8 to 14 seconds, a bit random), the mark turns in 3D: the arms swing around the hub as if the whole mark rotates on a tilted axis, nearer drops growing a little and passing in front, farther ones shrinking and passing behind, then it settles back to its normal pose. Use the arms' `depth` and a real projection, so it reads as a solid 3D object, not a 2D wobble. About 1.2 to 1.8 seconds, smooth and liquid.
- **On hover,** the mark tilts toward the pointer in 3D (stronger than today's parallax), and springs back when the pointer leaves.
- **Flat look:** 3D comes from motion only. No shading, gradients, shadows or highlights; same single colour (the `color` prop).
- The small `play="still"` logo inside a subject may do the 3D moment too, but more rarely and smaller. The intro stays as it is.
- Reduced motion (`reduced()` in `src/anim/motion.ts`, which also honours `html[data-calm]`): no idle turns and no tilt; the still pose only.
- Keep it cheap: one animation loop, no work when off screen or the tab is hidden.

## Rules

- You may edit only `src/anim/AnimatedLogo.tsx` and `src/anim/lab.tsx` (to add a button that triggers the 3D moment for testing). Do not change the component's props in a breaking way.
- Two Neon runs are editing `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Work.tsx`, `src/styles/*` and `src/lib/calendar.ts`. Do NOT touch those or anything else.
- No emoji. No new npm dependencies. Do not commit.
- `npx tsc -b` must pass and `npx vitest run` must stay green.

## Check and report

Save frames of the 3D moment (start, middle, end) and of a hover tilt from lab.html at a large size, plus one of the start page's top-left logo. Finish with the files you changed and the screenshot paths.
