# G7: My work you understand at a glance

Read `src/screens/Work.tsx`, `src/lib/calendar.ts` and the `.cal-*` and `.work-*` rules in `src/styles/game.css` (all yours, from G3). Then look at the poster card on the Profile page (`src/anim/card.css`). That card is the visual standard now: big confident type, flat colour fields, Blob blue `#1d3fe0`, lots of air.

The student says My work is too hard to understand, does not match our theme, and "Blob's plan" does not work nicely. I looked at it at 1440x900 with the sample student, and found these problems:
- **Clipped names:** item names are cut off ("Read chapte...", "Half-yearly e...", "Forces work...").
- **Repeated exam:** the half-yearly exam is repeated as a separate purple block on four days in a row.
- **Study sessions everywhere:** Blob's planned study sessions ("Forces", "Quadratics", dashed chips) fill almost every day and bury the real deadlines.
- **Clipped plan panel:** the "Blob's plan" panel is clipped on the right; its rows run past the card edge.
- **Mixed styles:** the calendar is a generic grid with small coloured chips, not our look.

## Build
1. **Lead with what matters now.** The top of My work answers "what do I do today, and what is coming?":
   - a clear **Today** block with Blob's plan for today: an ordered list with time estimates, each row with a Start button that opens the subject or its Learn path, and a satisfying done action;
   - a short **Coming up** strip for the next deadlines, with days-left counts that read instantly ("Quadratics test, in 3 days").
   - Blob sits here as the planner, with a line like "Do these 3 and you're ready for Friday".
2. **The calendar becomes calm and readable.**
   - **Deadlines** (exam, test, half-yearly, homework, custom) are the loud items: solid, readable, never truncated to nonsense. If a day has too many, show the first one or two and "+2 more".
   - **Multi-day events** like the half-yearly are one bar spanning their days, not repeated blocks.
   - **Blob's study sessions** are quiet: a small dot or a subtle mark, not full chips. Tap a day to see them.
   - **Today** is unmistakable.
   - Tapping a day opens a clean day panel listing everything that day.
   - On phones, it becomes a week strip plus an agenda list.
3. **Adding work, with free choice.** The student wants to choose whatever type they want. When adding (tap a day, the quick add, or drag a subject onto a day):
   - pick the subject;
   - pick the type from Exam, Test, Half-yearly, Homework or Study, or type a custom name;
   - pick the chapters;
   - say whether Blob should plan revision for it.
   Keep it short, so it reads as one small sheet, not a form. Dragging a subject onto a day still works.
4. **Theme.** Match the poster card and the rest of Alar: flat colour, our fonts, big numerals for dates, Blob blue as the accent, and subject colours used sparingly. No generic calendar-library look, no heavy borders on every cell, no emoji. The motion should be confident and quick (day panel, adding, done), and must respect reduced motion.
5. **Everything that works today keeps working:** tasks, done and XP, Blob planning revision sessions before an exam, editing and deleting, and the existing tests in `src/lib/g3.test.ts`.

## Rules
- You may edit `src/screens/Work.tsx`, `src/lib/calendar.ts`, the `.work-*` and `.cal-*` rules in `src/styles/game.css`, and you may add `src/styles/work.css` if you want to move them there.
- Do NOT edit `src/screens/Profile.tsx` (I am editing it now), `src/screens/Draw.tsx`, `src/anim/`, `src/lib/blob.ts`, `src/lib/sketch.ts`, or `src/index.css`.
- No new npm dependencies. Do not commit. No AI calls.

## Done means
- `npx tsc -b` and `npx vitest run` pass.
- You have taken these screenshots of the sample student (`http://localhost:5180/?reset`, then "Use the sample student instead", then My work):
  - 1440x900;
  - 390x844;
  - the day panel open;
  - the add sheet open with a custom type.
- No console errors, and nothing is clipped.

Finish with the files you changed and the screenshot paths.
