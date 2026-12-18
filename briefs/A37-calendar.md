# A37: Make the calendar animations work, and preview them

You are in a git worktree of Alar (React 19 + TS + Vite 8 + Excalidraw study app). Work only in this folder. Do not commit. Write a short result note to scratchpad/A37-result.txt: what was broken and why, what you changed, files touched, anything you could not do.

The student who designs Alar said: "In the calendar one, I want you to fix the calendar animation. Make a preview of animation. That does not work." Find out what does not play, fix it, and make the calendar's motion something you can see and enjoy.

## Where the calendar motion lives
- On a board: ask Blob "my maths exam is on Monday the 22nd" or "add my homework to the calendar". Blob writes a plan card ("Blob's plan: Add to your calendar") with Approve / Not now (src/lib/boardJob.ts, src/lib/organise.ts `wantsCalendar`, `proposeCalendar`). On Approve, src/anim/jobMotion.ts flies Blob beside the card and src/anim/jobCalendar.ts draws a small calendar page that unfolds, marks each date, and tucks away; src/anim/jobSidebar.ts animates the sidebar. Check every step actually plays (Approve, Not now, Undo), on desktop and phone, at different board scroll and zoom, and with 1, 3 and 6 events across two months.
- My work (src/screens/Work.tsx): the month calendar, adding a test or homework (the quick add box with its preview line, and the add dialog with "Schedules N spaced study sessions before this day"), ticking a task (src/anim/taskInk.ts), the week/month switch. Find any animation that is missing, jumpy or does not play, and fix it.
- **Preview:** when the student is about to add a test with Blob's study sessions on, show the sessions as a live preview on the calendar before saving (ghost dots or outlined marks on those days, in the subject colour), which then pop in as real entries on save with the house spring. Keep it minimal.
- Empty states in My work (no tasks, empty day): give them a small calm touch of life if they are plain text now (a tiny floating rounded shape or a Blob glance), never busy.

## Learn the house motion first
Reuse, do not invent new easings: src/anim/startMotion.ts (`move`, `still`, `fold`, `completeRow`), src/anim/motion.ts, src/anim/Filing.tsx. House spring `cubic-bezier(0.2, 1.15, 0.3, 1)`. Sounds `cue(...)` from src/anim/onboardingSound.ts.

## Rules
- Flat style: page colour plus subject or Blob accent; no tints, gradients, glow, shadows or blur. Rounded marks, no straight rule lines. No emoji. No em dashes in UI text.
- Respect `prefers-reduced-motion` and `html[data-calm]` (instant end states). No layout shift; never block input.
- Another person is adding a third job kind (`what: 'plan'`) to `Proposal` in src/lib/organise.ts and small changes in jobMotion.ts / jobSidebar.ts for it. Keep your changes in jobMotion.ts to the calendar (`dates`) branch and shared fixes; do not restructure the file. Other agents are editing Home.tsx, Subjects.tsx, SubjectPage.tsx and Draw.tsx: do not edit those unless a calendar bug is there (then keep it to a few lines and say so in the result note).
- Never call OpenRouter or any live AI. Mock `**/api/**` in Playwright: `/api/blob` returns `{"brain":"openrouter","text":"{\"events\":[{\"subjectId\":\"<a real subject id from localStorage>\",\"title\":\"Maths exam\",\"kind\":\"exam\",\"date\":\"2026-12-22\",\"chapters\":[]}],\"note\":\"\"}"}` (read the subject id from `localStorage['alar.state.v1']`), or make the brain call fail so the offline date reader is used.
- Removed code goes to attic/snippets/, not deleted.

## Done means
- `npx tsc -b` and `npx vitest run --maxWorkers=2` pass.
- Your own dev server: `npx vite --config node_modules/.alar-A37.vite.config.mjs --port 5198 --strictPort --bypass-lock`, stopped when you finish. Never touch ports 5180, 5181, 8787 or 8791.
- Playwright (`require('C:/Users/Areeb/animation/node_modules/playwright-core')`, `chromium.launch({ channel: 'chrome' })`): frames of each motion (start, middle, end) as scratchpad/A37-*.png, desktop 1440x900 and phone 390x844. Look at them and fix what looks wrong.
- Onboarding path for scripts: goto `/?reset`, click `body`, click `.onb-go`, fill `.onb-name`, `.onb-go`, click `.onb-subjects button:has-text("Biology")`, `.onb-go`, then `.onb-go` three times (wait 1.4 s between), click `.onb-sample`, wait 4.5 s, `.onb-go`, wait 2.8 s. My work is the `My work` pill in the top bar. Open a subject: `.subject-card:has-text("Biology")`; create a board: `[aria-label="Create note"]` then `.new-menu button:has-text("Board")`; ask with the board's input and Enter.
