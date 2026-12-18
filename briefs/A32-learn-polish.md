# A32: Learn polish: XP bar, put-in-order questions, motion

You are in a git worktree of Alar (React 19 + TS + Vite study app). Work only here. Do not commit. Write a short result note to scratchpad/A32-result.txt.

Learn lessons live in src/screens/Journey.tsx and src/screens/JourneyLesson.tsx (game logic in src/lib/journey.ts, styles in src/styles/lesson.css and src/anim/learn.css). Another agent is adding a diagram to the reading card at the same time: do not restructure the reading card.

## Build
1. **XP bar at the top of a lesson**, replacing the plain "Path" bar: shows the XP earned in this level filling a bar, with the number; it only grows when an answer is right (never on a mistake), with a small satisfying fill animation; hearts stay on the right.
2. **Put in order** question type: 4 items to drag (and also move with tap or arrow keys, for phones and keyboards) into the right sequence, then Check; right ones lock in Blob's colour, wrong ones show the correct order. Generate them from the notes where there is a sequence (numbered steps, "first, then, finally", processes like the water cycle or digestion) and include at least one in a level when possible; unit test the generator and the checker.
3. **Motion**: the student says the Learn animation "sucks". Make the lesson feel alive and consistent with Alar's motion (look at src/anim/boardMotion.ts, src/anim/askPopup.ts, src/anim/journeyMotion.ts, src/anim/learnMotion.ts): cards slide in from the right and out to the left between steps, options rise in with a small stagger, a right answer pops and the XP flies to the bar, a wrong answer gives a short shake and the feedback bar rises. Respect prefers-reduced-motion and html[data-calm].
4. **Flashcards**: check that flashcards work end to end (ask a board for "flashcards on cells" with a mocked reply that returns a flashcards card; flip, Again, Got it, finish). Fix anything broken.

## Rules
- Two colours only (page colour plus Blob's exact colour --accent; no tints or colour mixes), flat, rounded, no emoji, no em dashes in UI text.
- Never call OpenRouter or any live AI (mock **/api/** in Playwright). Removed code goes to attic/snippets/.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; screenshots/frames in scratchpad/ of the XP bar filling, a put-in-order question before and after checking (desktop and phone), the slide between steps, and flashcards. Onboarding for a test student: Begin, type a name, click the .onb-go button through the steps (never click by text "Next"), type a subject name, then "Use sample subjects", Start studying, open Biology, type @Learn in the ask bar and pick it. Own dev server on port 5199 (npx vite --port 5199 --strictPort --force), stop it when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
