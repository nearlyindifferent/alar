# G8: Parent view

The brief's Level 3 asks for multiple users, for example a parent view. Build a calm, read-only page a parent can look at to see how the student is doing.

Read `src/screens/Home.tsx` (yours, from G3), `src/screens/Work.tsx` and `src/styles/work.css` (yours, from G7), and `src/lib/profile.ts`, `src/lib/calendar.ts` and `src/lib/actions.ts` (`predict`, `grade`, `gradeAdvice`). Then look at the Profile page, including the grade charts (`GradeChart` in `src/screens/Profile.tsx`). That file is read-only for you.

## How it is reached
- The Profile page gets a "Parent view" button (I am adding it). It sets `location.hash = 'parent'`.
- In `Home.tsx`, when the hash is `#parent`, show the parent view instead of the usual spaces. Listen for `hashchange`.
- Leaving sets the hash back to empty.
- There is no password or PIN: the brief says not to collect passwords. A clear banner at the top reads "Parent view - read only" (use a real dash or a middle dot, not an emoji), with a "Back to student" button.

## What a parent sees, on one page, in this order
1. **This week at a glance**, as big numbers:
   - focus minutes this week, from `s.focusLog`, entries since Monday;
   - days studied this week;
   - work done on time;
   - work late or overdue.
2. **Focus this week:** a small bar chart of focus minutes per day, Monday to Sunday, in Blob blue.
   - Today is marked, and empty days show a light baseline.
   - Hovering a bar shows a tooltip with the minutes and how many sessions.
   - Use one series and no legend.
3. **Coming up:** the next deadlines with days left. Reuse `upcomingDeadlines` from calendar.ts.
4. **Grades:** per subject, the latest mark, the predicted next mark and its grade, with a small arrow for the trend. You may copy the chart idea, but keep it compact.
5. **Blob's note:** one or two plain sentences built from the data. No AI call is needed. Example: "Physics has slipped from 71% to 64%. The Quadratics test is on Saturday, and 3 revision sessions are planned." `gradeAdvice` helps.

Nothing on this page changes data: no buttons except Back. It is the same flat, airy Alar style as My work and Profile. It must look good at 1440x900 and 390x844, and motion must respect reduced motion.

The sample student has only one focus session. Add a few more to `focusLog` in `src/lib/sample.ts`, about 5 sessions over the past week of 15 to 50 minutes in various subjects, each with `planned` and `completed`, so the chart is not empty. Keep `emptyState` empty.

## Rules
- You may edit `src/screens/Home.tsx` (only the hash routing for the parent view), `src/lib/sample.ts` (`focusLog` only), and add `src/screens/Parent.tsx` and `src/styles/parent.css`. You may also add pure helpers to `src/lib/calendar.ts`.
- Do NOT edit `src/screens/Profile.tsx`, `src/screens/Draw.tsx`, `src/index.css`, `src/lib/blob.ts`, `src/lib/actions.ts`, `src/lib/types.ts`, or `src/anim/`. Others are working there.
- No emoji. No new npm dependencies. Do not commit. No AI calls.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- A small test for any new pure helper, such as focus minutes per day.
- Screenshots at 1440x900 and 390x844 of `http://localhost:5180/?reset`, then the sample student, then `#parent`.
- No console errors.

Finish with the files you changed and the screenshot paths.
