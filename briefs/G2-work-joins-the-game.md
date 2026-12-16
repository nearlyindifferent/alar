# G2: My work joins the game, and hard mode

Read `PLAN.md` and `PRODUCT.md` first. Then read `src/screens/Work.tsx`, `src/screens/Subjects.tsx`, `src/screens/SubjectPage.tsx` (its `Learn` export), `src/screens/Journey.tsx`, `src/lib/journey.ts`, `src/lib/actions.ts`, `src/lib/planner.ts`, `src/lib/types.ts` and `src/lib/sample.ts`.

You built the Learn levels (brief G1). Now connect them to homework and tests, so the app feels like one connected space. That is 20 points in the judging.

## Build
1. **Tests point at chapters.**
   - A test (a `Task` with kind 'test') can belong to a chapter. When it is added from text like "Indices test Friday", match the chapter by name, the same way `parseTask` matches subjects.
   - In the sample data, link "Quadratics test" to "Chapter 1: Quadratics".
2. **The Learn unit shows it.**
   - When a chapter has a test due within 7 days, its unit card (the `Learn` export) shows a line like "Test in 3 days. Play this first."
   - Those units move to the top of the list.
3. **Subject cards show what is due.**
   - On My subjects, each card shows its next due item with "In 2 days", "Today" or "Overdue".
   - Overdue items use `var(--danger)`.
4. **Finishing work gives XP.**
   - Ticking a task done adds XP (homework 20, test 40) to the same XP total the Learn levels use.
   - Unticking takes it back. Make the add-and-remove logic one small pure function, with a vitest test.
   - Show "+20 XP" next to the row for a moment on My work.
5. **Hard mode in Learn.**
   - The path screen in `Journey.tsx` gets a "Hard mode" toggle.
   - When it is on: hard questions come first, each question has a 15-second timer shown as a shrinking bar, a timeout counts as wrong (it costs a heart), and the level gives 1.5 times the XP.
   - Record `hard: true` on the `QuizAttempt`.
   - Write the timer and XP rule as small pure functions with tests.

## Rules
- Files you may edit: `src/screens/Work.tsx`, `src/screens/Subjects.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Journey.tsx`, `src/lib/journey.ts`, `src/lib/actions.ts`, `src/lib/planner.ts`, `src/lib/types.ts`, `src/lib/sample.ts`, `src/lib/store.ts`, and new test files.
- Put new CSS in a NEW file, `src/styles/game.css`, imported from `Work.tsx`. Do NOT edit `src/index.css`, `src/screens/Home.tsx`, `src/screens/Draw.tsx`, anything in `src/anim/`, `server/` or `.env`. Another agent is editing some of those right now.
- Old saved data must still load. Give new fields safe defaults.
- Match the current look: flat, white, `--accent`, the existing class patterns. No emoji. No new npm dependencies.
- No live AI or network calls. Do not commit. The dev server is already on port 5180. Do not start another.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead"):
  - the Mathematics card shows "Quadratics test, In 3 days";
  - My work ticks give "+20 XP";
  - Mathematics, Learn shows "Test in 3 days" on Chapter 1;
  - hard mode shows the timer, and a timeout costs a heart.

Finish with the files you changed and anything you could not do.
