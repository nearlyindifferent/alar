# G16: widgets on My subjects

You are working in a git worktree of Alar (an AI study web app; React 19 + TypeScript + Vite). Build one feature. Only touch the files named here.

## The feature

The "My subjects" page (`src/screens/Subjects.tsx`, styles in `src/index.css` under `.subjects`) is a grid of subject cards with a lot of empty space. Add **widgets**: small, minimal cards the student chooses and arranges, so the page shows what matters at a glance.

- Under the subject grid, a widget area. A small "Add widget" button opens a picker; the student adds or removes widgets.
- Widgets can be dragged to reorder (pointer drag, works with mouse and touch; no new libraries).
- Saved in app state: add `widgets?: string[]` (widget ids in order) to `AppState` in `src/lib/types.ts`, and keep it on load in `src/lib/store.ts` (like `understanding` there). Default for a new student: `['upcoming', 'week']`.
- Widgets (read real data; look at `src/lib/calendar.ts` `upcomingDeadlines`, `src/lib/planner.ts` `topicScores`, `AppState.focusLog`, `AppState.understanding` from `src/lib/understanding.ts`):
  1. **Upcoming exams**: the next tests and exams with how many days are left.
  2. **This week**: what is due in the next 7 days, ticked or not.
  3. **Study time**: minutes studied today and this week (focusLog).
  4. **Weak spots**: the ideas Blob marked shaky (`understanding`, state 'shaky'), with the note of what went wrong.
  5. **Marks**: the latest marks (`AppState.marks`) as a tiny flat sparkline (no chart library).
- Each widget is useful when empty too ("Nothing due this week").

## Look

- Minimal and calm, matching the app: the app font (`var(--font)`, Space Grotesk), `--ink`, `--ink-2`, `--paper-2`, `--line`. Flat: no shadows, no gradients. Neutral: no Blob colour in widgets. No emoji. Short plain words, no em dashes.
- Widgets sit in a neat grid (2 to 3 across on a laptop, 1 on a phone).
- Put widget code in new files: `src/widgets/Widgets.tsx` (the area, picker and drag) and `src/widgets/widgets.css`. Keep the edit to `Subjects.tsx` to one line that renders `<Widgets />`.

## Do not touch

`src/screens/Draw.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Work.tsx`, `src/screens/Home.tsx`, `src/anim/`, `src/lib/boardJob.ts`, `server/`. Other agents are working there.

## Done when

- `npx tsc -b` and `npx vitest run` pass. Add one small test for any logic you write (e.g. reordering, the week filter).
- You looked at it in a real browser (playwright-core is at C:/Users/Areeb/animation/node_modules, `channel: 'chrome'`; start your own dev server on port 5193 with `npx vite --port 5193 --strictPort`). Onboarding: `/?reset`, Begin, Next, Next, name in `.onb-name`, Next, Skip for now, Start studying.
- A short report in `scratchpad/G16-result.txt`, then commit on this branch.
