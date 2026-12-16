# G3: My work becomes a calendar, and a Profile with Blob's card

Read `PLAN.md` and `PRODUCT.md` first. Then read `src/screens/Home.tsx` (the top level only: the `grid` part), `src/screens/Work.tsx`, `src/screens/Progress.tsx`, `src/lib/actions.ts`, `src/lib/planner.ts`, `src/lib/journey.ts`, `src/lib/types.ts`, `src/lib/sample.ts`, `src/lib/subjects.ts` and `src/styles/game.css`.

You built the Learn levels and "My work joins the game". The student, Areeb (Grade 8), tried My work and says it is too hard to understand. He wants:
- My work to be a big, beautiful calendar;
- Progress folded away into a Profile, with a FIFA-style card of Blob.

## 1. Spaces on the left (top level only)
- Replace the "My subjects / My work / Progress" pills in the header with a slim left rail. It holds: our logo at the top, **My subjects**, **My work**, and, pinned at the bottom, a small **Profile** button showing a tiny Blob and the overall rating (see 3).
- On a phone the rail becomes a bottom bar.
- Only the top level changes. Inside a subject (the workspace), nothing changes; someone else is editing that next.
- The Progress page goes away. Its grade tracker moves into Profile.

## 2. My work is a calendar (rewrite `Work.tsx`)
**The calendar:**
- A big month calendar fills the page, in our theme: flat, white, generous, `--accent`.
- Today is marked. Each day shows its items as small pills in the subject's colour, with a type mark.
- Months slide when you change month. Items pop in.

**Adding work by dragging:**
- A strip of the student's subjects (their existing subjects, as chips) sits beside the calendar (on a phone, above it).
- Drag a subject onto a day, or tap a day and then pick a subject. A small sheet opens for that day. In the sheet you pick:
  - **What:** the subject's chapters and sources (multi-select chips). Use `chaptersOf` and the subject's sources.
  - **Type:** Exam, Test, Half-yearly, Homework, Study session, or Custom (type a name).
  - **Title:** filled in for you, for example "Mathematics test: Quadratics". The student can edit it.
- You can also select a range of days (drag across them) for things like "Half-yearly week".
- Keep the quick type-to-add box ("Physics worksheet due Friday") as a small secondary input in the sheet or above the calendar. It already works.

**Blob is assigned to it:**
- Every exam, test or half-yearly gets "Blob is on it", on by default.
- When on, Blob plans the revision. It adds lighter "study session" items on the days before, spaced out, for example 5, 3 and 1 days before for a test, and more for an exam. Each session is linked to the chapters, and opening one starts that chapter's Learn unit.
- This is plain rules, not AI calls: put it in a pure function with a test.
- The student can turn Blob off for an item, which removes its sessions.

**Today:**
- A short "Today" panel shows today's items and Blob's plan (the existing `makePlan`).

**Done:**
- Replace the tick box with a round done button. Tapping it fills the ring with a quick spring, the item glides into the done state, and the "+20 XP" floats toward the Profile button in the rail. Keep the XP rules you made.

**Data:**
- Extend `Task` safely. Add a wider `kind` (`'homework' | 'test' | 'exam' | 'halfyearly' | 'study' | 'custom'`), `chapters?: string[]`, `sourceIds?: string[]`, `endDue?` for ranges, `blob?: boolean`, and `fromTask?` for Blob's study sessions.
- Old saves must still load. Map old kinds as they are.
- Update the sample student so the calendar looks alive this month: a test, an exam week, homework, and Blob's sessions.

## 3. Profile (new `Profile.tsx`)
**The card:**
- At the top, a FIFA-style player card. Blob (the `LiquidBlob` component, imported only, `mood="happy"`) is the player.
- The card shows an overall rating from 1 to 99, worked out from the existing chess-style `rating` (800 start). Make the mapping a pure, tested function. Start around 50, and make reaching 90+ take real work.
- It also shows the student's name and Blob's name.
- Six short stats from the student's real data, for example one per subject (MAT 74, PHY 61) from Learn ratings, marks and work done, or STR (streak) and WRK (work done).
- Card tiers change with the overall rating: bronze below 65, silver 65 to 74, gold 75 to 84, special 85 and up. Each tier has its own flat colour treatment. A tier-up should feel like an event (a short shine).

**Below the card:**
- XP, the rating number with its last change, stars, and work done this week.
- The grade tracker from `Progress.tsx`: move it here as it is, with "Mock 72" entry, the predicted next mark and Blob's advice.

**Customise:**
- A **Customise Blob** button that opens the existing `BlobSettings` component. Import only; do not edit it.

## Rules
- You may edit `src/screens/Home.tsx` (top level only, never the workspace part), `src/screens/Work.tsx`, `src/screens/Progress.tsx` (delete it when moved), `src/lib/actions.ts`, `src/lib/planner.ts`, `src/lib/journey.ts`, `src/lib/types.ts`, `src/lib/sample.ts`, `src/styles/game.css`, new files under `src/screens/` and `src/lib/`, and tests.
- Put new CSS in `src/styles/game.css` or a new file under `src/styles/`. Do NOT edit `src/index.css`, `src/screens/Draw.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/BlobSettings.tsx`, `src/anim/`, `src/lib/blobLook.ts`, `src/lib/blob.ts` or `server/`. Other agents are editing those right now.
- No emoji. No new npm dependencies. Calendar code is ours: no calendar library.
- The AI brain is live and costs money. Do not trigger AI calls (no board questions). Do not commit. The dev server is already on port 5180, so do not start another.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- On the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead"):
  - the rail shows on desktop, and the bottom bar on a 390px phone;
  - My work shows the month with items;
  - dragging Mathematics onto a day, picking Chapter 1 and "Test", adds the test, and Blob's sessions appear before it;
  - the done button gives XP;
  - Profile shows the card with tier, overall and stats, plus the grade tracker.
- No console errors.

Finish with the files you changed and anything you could not do.
