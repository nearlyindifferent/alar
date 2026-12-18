# A35: Floating shapes on My subjects, delete a subject, and empty states that feel alive

You are in a git worktree of Alar (React 19 + TS + Vite 8 study app for school students, many with ADHD). Work only in this folder. Do not commit. Write a short result note to scratchpad/A35-result.txt: what you changed per item, files touched, anything you could not do.

The student who designs Alar said: "in our home page there'll be shapes that float around... utilize the free space... it should not feel congested. If it feels congested, I will terminate my subscription... absolutely gorgeous... reflect the colour of the subjects... triangles, squares, circles, rounded edges, clean edges... maintain our design principle." Alar's law is minimalism: calm, clean, never busy. Apple-level craft.

## Learn the house motion first
Reuse, do not invent new easings: src/anim/startMotion.ts (`move`, `still`, `fold`), src/anim/motion.ts (`reduced`, `centre`), src/anim/LiquidBlob.tsx (how Blob idles and breathes), src/anim/Filing.tsx, src/anim/workspaceMotion.ts. House spring `cubic-bezier(0.2, 1.15, 0.3, 1)`. Sounds: `cue('tap'|'pick'|'back'|'done')` from src/anim/onboardingSound.ts.

## Items
1. **Floating shapes on My subjects** (src/screens/Subjects.tsx, the page with the subject cards; the shell is in src/screens/Home.tsx `grid`). Rounded triangles, rounded squares and circles, flat, each in the colour of one of the student's subjects (`accent(sub.color)` from src/lib/theme.ts; fall back to the Blob accent). Rules:
   - Sparse: about 5 to 8 shapes on a laptop, 3 or 4 on a phone. They live only in the free space: around and below the grid, in the margins, never behind a card, text, the top bar, the jump-back pill or the corner Blob (bottom-left). Measure the real free space at runtime (ResizeObserver) and place them there.
   - Calm motion: each drifts slowly on its own small loop (a few px, 8 to 16 s, slight rotation), like Blob breathing. On page load they pop in with the house spring, staggered. Subtle depth: shapes of different sizes move at slightly different speeds with the pointer (a few px of parallax at most).
   - One delight, quiet: when a subject card is hovered, that subject's shapes lean a little toward it (spring), then settle back.
   - Choose the look that is most beautiful and least noisy: thin rounded outlines (about 2 px) or small solid fills, or a mix; no gradients, glow, shadows, blur or transparency layers stacked into tints. Consider sizes 14 to 46 px.
   - Pause when the tab is hidden. `prefers-reduced-motion` and `html[data-calm]`: shapes are still (or hidden in calm mode). Pointer events never blocked (`pointer-events: none`). No layout shift. Dark mode (`html[data-dark]`) must look right.
   - Put the code in a new file (for example src/anim/HomeShapes.tsx + src/styles/homeShapes.css). Keep edits to Subjects.tsx / Home.tsx to the mount point.
2. **Delete a subject.** Today you can make a subject but not delete one. `deleteSubject(id)` and `restoreSubject(undo)` already exist in src/lib/subjects.ts. Add a clear, minimal way on the subject card in Subjects.tsx: a small round "..." or x button that appears on hover (always visible on touch screens), which turns the card into a quiet confirm ("Delete Maths and its notes?" with Delete and Cancel), in the card itself, no modal. On Delete the card leaves with the house motion (shrink and fade, the grid closes the gap smoothly) and an Undo pill appears at the bottom for about 6 s (look at the `.sb-undo` pill in src/screens/SubjectPage.tsx and copy its style). The sample subjects can be deleted too.
3. **Empty states with a little life.** Make a small reusable component (for example `EmptyShapes`) of 3 tiny rounded shapes that float gently (same rules as item 1), for places that are empty. Use it on My subjects when there are no subjects (if that can happen after deleting all), and in the subject sidebar's empty line (`.sb-empty` in src/screens/SubjectPage.tsx: edit only that line there, another person is editing the rest of SubjectPage.tsx). Keep the copy as it is.

## Rules
- Flat style: page colour plus subject colours only; no tints, gradients, glow, shadows or blur. Rounded shapes. No emoji. No em dashes in UI text.
- Never block input; never move something under the pointer while it is being clicked.
- Other agents are editing Home.tsx (the subject workspace and the `SubjectHome` ask bar), SubjectPage.tsx, Work.tsx, Draw.tsx and BlobSettings.tsx right now. Keep your diffs to the files named above and small.
- Never call OpenRouter or any live AI: mock `**/api/**` in Playwright (`{"brain":"openrouter","text":"ok"}`).
- Removed code goes to attic/snippets/, not deleted.

## Done means
- `npx tsc -b` and `npx vitest run --maxWorkers=2` pass.
- Your own dev server: `npx vite --config node_modules/.alar-A35.vite.config.mjs --port 5196 --strictPort --bypass-lock`, stopped when you finish. Never touch ports 5180, 5181, 8787 or 8791.
- Playwright (`require('C:/Users/Areeb/animation/node_modules/playwright-core')`, `chromium.launch({ channel: 'chrome' })`): frames saved as scratchpad/A35-<n>-*.png at desktop 1440x900 and phone 390x844, light and dark (`localStorage` setting or `html[data-dark]`). For item 1 also a frame at 1280x720 with 4 subjects and with 8 subjects. Look at every frame and fix what looks crowded or wrong. If in doubt, fewer shapes.
- Onboarding path for scripts: goto `/?reset`, click `body`, click `.onb-go`, fill `.onb-name`, `.onb-go`, click `.onb-subjects button:has-text("Biology")`, `.onb-go`, then `.onb-go` three times (wait 1.4 s between), click `.onb-sample`, wait 4.5 s, `.onb-go`, wait 2.8 s. You are now on My subjects. Open a subject: `.subject-card:has-text("Biology")`.
