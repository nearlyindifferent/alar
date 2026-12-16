# G11: My work, so anyone understands it in five seconds

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. To reach it: open http://localhost:5180/?reset, click Begin, Next, type a name in `.onb-name`, Next, "Use the sample student instead", wait 3 seconds, "Start studying", then "My work".

You built My work in G7 (`src/screens/Work.tsx`, `src/styles/work.css`, `src/lib/calendar.ts`). Areeb (Grade 8, the designer) now says it is too complex: "Whenever I start looking at My work, I get confused. Today 70 minutes. 70 minutes of what? Is it 10 minutes or 20 minutes in total?" His rule: understanding comes first. Combine things that are the same, cut words the picture already says, and explain the rest in plain words. Work as the best UX designer in the world would. No Blob on this page.

## What confuses people today, and what to do

1. **Two ways to add.** A "Quick add" field with its own Add button, and a separate big "+ Add work" button. Make it one control: the quick-add field ("Add work, e.g. Physics worksheet due Friday") with one Add button, and a small "More options" text button beside it that opens the existing add sheet.
2. **"Today" + a "70 min" pill.** Nobody knows what 70 min means. Replace the pill with a plain line under "Today": "3 things to do, about 1 hour 10 minutes in total." Each row shows its own time as "20 min" (never "20m"), so the total adds up visibly.
3. **"Do these 3 and you're ready for Saturday."** Saturday is the Quadratics test, but it doesn't say so. Name the reason: "These get you ready for the Quadratics test on Saturday." Only show this when there is a test or exam soon; otherwise no sentence.
4. **Row meta.** Make each row's second line say why, in words: Blob's revision sessions: "Revision for the Quadratics test (Saturday)"; homework: "Physics homework, due Friday". Subject colour dot stays.
5. **Coming up.** "4 next" means nothing: remove it. Each row shows "2d" AND "in 2 days": say it once. Use a date block (weekday and day number, e.g. "FRI / 18") on the left, then title, then "Physics, in 2 days", then the type pill. Coming up lists deadlines only, not Blob's study sessions.
6. **The calendar.** It sits under everything and repeats the same items; its "Drag onto a day" row with subject chips is unclear. Put the month calendar behind a clear section header, "Month view", folded by default with Show/Hide (remember the choice). Remove the "Drag onto a day" row. Keep tapping a day to see or add things. Make the legend plain: "Deadline" and "Blob's study session".
7. **Words and numbers everywhere on the page:** every number has a unit; no abbreviations ("m", "d", "Q"); no badge whose meaning you have to guess. Remove any text that only repeats what is already visible.
8. **Space:** Today is the most important block, so it is the biggest and first; Coming up is clearly second; Month view third. Even spacing (multiples of 8px). Works on a phone (390x844): Today, then Coming up, then Month view, stacked.

Keep all the behaviour: ticking done, XP, Blob's plan, the add sheet with Exam/Test/Half-yearly/Homework/Study or a custom type, editing and deleting, the parent view's use of `calendar.ts` helpers.

## Rules

- You may edit only `src/screens/Work.tsx`, `src/styles/work.css` and `src/lib/calendar.ts` (and its tests). Do NOT touch `src/index.css`; override from `work.css`.
- Another Neon run is editing `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx` and `src/styles/sources.css` / `shell.css`. Codex is editing `src/screens/Journey.tsx` and `src/anim/*`. Do NOT touch those, or anything in `server/`, `src/lib/` other than `calendar.ts`.
- No emoji. No new npm dependencies. Do not commit.
- `npx tsc -b` must pass and `npx vitest run` must stay green (update tests you change on purpose).

## Check and report

Screenshots at 1440x900 and 390x844 of My work with the sample student, with Month view folded and open. Then list, in plain words, every piece of text or element you removed, merged or renamed, and why. Finish with the files you changed and the screenshot paths.
