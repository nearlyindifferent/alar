# G1: Chapter journey (gamified levels)

You are building one feature in Alar, a study web app (React 19 + TypeScript + Vite). Read the code first: `src/screens/SubjectPage.tsx`, `src/screens/Quiz.tsx`, `src/screens/Home.tsx`, `src/lib/blob.ts`, `src/lib/subjects.ts`, `src/lib/types.ts`, `src/lib/store.ts`, `src/lib/actions.ts`, `src/index.css`.

## The idea
A chapter should feel like a game, not endless study. A student picks a chapter, and Blob (the app's tutor) turns it into a short path of five levels, Level 1 to Level 5. Level 5 is the destination. Finishing the path gives the student a rating, like chess.com.

## What to build
1. **Start a journey.** On the subject page, every chapter group gets a "Play" button. It opens the journey for that chapter in the same tab, the way Quiz opens now. Home's `quiz` map is the pattern to follow.
   The sample student has no chapters yet, so notes without a chapter count as one group called "All notes", and it gets a Play button too.
2. **Make the levels.** Split the chapter's notes (the `Source` items with that `chapter`) into five levels. Each level has a short reading card (2 to 4 sentences from the notes) and 3 questions.
   - Questions: use existing `s.questions` for that subject or topic first. Otherwise use `clozeQuiz` from `src/lib/blob.ts`.
   - Must work with no AI at all. AI is optional: if you use the brain (`/api/blob`), fall back to the rules version on any error.
3. **The path screen.** Five level nodes on one path:
   - each node is locked, open or done, with 0 to 3 stars;
   - Blob (`LiquidBlob` from `src/anim/LiquidBlob.tsx`; use it, do not edit it) sits on the current level;
   - Level 5 is drawn as the destination.
4. **Playing a level** works like Duolingo:
   - a progress bar across the top;
   - one question at a time, with instant right/wrong feedback and the "why" line;
   - a combo counter for correct answers in a row;
   - XP gained per answer;
   - 3 hearts per level: losing all 3 ends the level and the student retries it.
   - Passing is 2 of 3 correct. Stars: 3 = all right first try, 2 = one miss, 1 = passed.
   - Short sounds made with the Web Audio API (correct, wrong, level done). No audio files. Respect `s.settings.voice === false` as mute.
5. **Rating.**
   - Every student has a rating that starts at 800.
   - Each level finished moves it up or down: more for stars and combo, less for misses. Keep the formula simple and write it in one pure function with a vitest test.
   - The end of Level 5 shows a destination screen: stars total, XP, the new rating and the change (for example "+46"), and a "Play again" button.
   - Show the rating small on the My subjects page next-up strip.
6. **Save progress** in the app state (`src/lib/types.ts` + store; give old saved states sensible defaults so nothing crashes). Store journeys keyed by subject id + chapter, plus XP and rating on settings or state.
7. **Record each level** as a `QuizAttempt` too, so the existing planner and progress logic still learns from it.

## Look and rules
- Copy the current look: flat, white, the `--accent` colour, the existing fonts and CSS patterns in `src/index.css`. Add CSS at the end of `src/index.css` under a `/* ===== Journey ===== */` heading.
- No emoji anywhere. No new npm dependencies.
- Keep motion minimal: simple CSS transitions only. Another agent (Codex) adds the animation later, so give elements clear class names.
- Do NOT edit: anything in `src/anim/`, `server/`, `.env`, `package.json`, onboarding, or the notes and Excalidraw code (`src/screens/Draw.tsx`).
- Do not make any live AI or network calls while testing.
- Do not run git commit or push. Leave changes in the working tree.
- Put new screen code in `src/screens/Journey.tsx` and logic in `src/lib/journey.ts` (with `src/lib/journey.test.ts`).

## Done means
- `npx tsc -b` passes.
- `npx vitest run` passes, including your new rating test.
- On the sample student (open `http://localhost:5180/?reset`, then "Use the sample student instead"), a student can open a subject, press Play on a chapter, finish Level 1, see stars, XP and the rating change, and the next level unlocks.
- The dev server is already running on port 5180. Do not start another one.

Finish with a short list of files changed and anything you could not do.
