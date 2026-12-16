# A7: Journey motion and particles

Alar has a new gamified chapter journey: `src/screens/Journey.tsx`, `src/lib/journey.ts`, and CSS under `/* ===== Journey ===== */` in `src/index.css`. Another agent built it with minimal motion. Your job is to make it feel rewarding, like Duolingo, in Alar's own look: flat, no shading, depth from motion only, the `--accent` colour, our Blob (`src/anim/LiquidBlob.tsx`).

Read `src/anim/motion.ts` and `src/anim/blobMotion.ts` first and reuse their helpers (`reduced`, `play`). Keep the pace calm. The student said earlier motion was too fast, so beats are slow and soft, never frantic.

## Moments to animate
1. **Correct answer:** the chosen option pops, a small burst of flat accent-coloured particles comes from it, and "+XP" floats up and fades.
2. **Combo:** the combo counter bumps, growing a little more at 3 and 5 in a row.
3. **Wrong answer:** the option shakes gently, and the heart that is lost breaks and drops away.
4. **Progress bar:** the fill eases forward with a small shine.
5. **Level done:** stars fill in one by one with a pop and particles. Blob does a happy hop.
6. **Path screen:** when a level unlocks, its node opens up, Blob travels along the path to the new current level, and the lock falls away.
7. **Level 5 destination:** a bigger celebration, with flat confetti in the subject's colour that settles down. The rating number counts up to its new value, and the "+N" change pops.

## Rules
- Particles: plain DOM or one small canvas, written by you. No new npm dependencies.
- Respect `prefers-reduced-motion` via `reduced()`: show end states with no movement.
- No emoji. No shadows or gradients for depth.
- You may edit `src/screens/Journey.tsx`, the Journey CSS block, and add files under `src/anim/`. Do not change game logic in `src/lib/journey.ts`, and do not touch other screens, `server/` or `.env`.
- No live AI or network calls. Do not commit. The dev server is already on port 5180.

## Done means
`npx tsc -b` and `npx vitest run` pass. Playing Level 1 on the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead", Physics, Play) shows every moment above with no console errors.

Finish with the files you changed.
