# A30: Learn lessons that ask, teach, check and explain

You are in a git worktree of Alar (React 19 + TS + Vite study app for O Level / IGCSE students). Work only here. Do not commit. Write a short result note to scratchpad/A30-result.txt.

## Context
Learn is a game: a subject's units (chapters) each have 5 levels; a level is a short reading card then 3 questions, with hearts, XP, stars and a Blob companion. Code: src/screens/Journey.tsx (the game), src/lib/journey.ts (levels, questions, rating), src/screens/SubjectPage.tsx (Learn unit list), src/anim/learnCompanion.tsx and learnMotion.ts (Blob beside the questions), styles in src/styles and src/index.css (search for "journey"). The student who designs Alar showed a study app whose lessons feel guided. Take the STRUCTURE below, never another app's look: keep Alar's light theme, flat style, rounded shapes, and its two-colour rule (page colour plus the exact Blob or subject colour, no tints or colour mixes).

## Build
1. **Before a unit starts ("Getting started")**, once per unit (remember the answers per unit in the journey state):
   - one line saying what the unit covers, then a short list of what you'll cover (the level titles or the unit's note titles),
   - "How familiar are you with this?": Brand new to me / I've seen some of it / I know it well / I could teach it,
   - "What's it for?": An exam / Homework / Just learning it / Something else,
   - big option rows, numbered 1 to 4 with keyboard 1-4 support, the chosen one filled in the subject colour.
   Use the answers: "I know it well" or "I could teach it" starts with hard questions first (journey.ts already has a hardMode); "Brand new" keeps the reading cards first and easier questions.
2. **A quick warm-up** after Getting started: 3 questions from the unit, no hearts lost, to see where the student is; then the normal levels.
3. **Fill in the blank** questions: when a question's text contains a blank (three or more underscores, or a cloze question from clozeQuiz in src/lib/blob.ts), show it as the sentence with a blank slot, and the options as word chips under it; the chosen word drops into the slot; correct turns the slot the subject colour, wrong shows the right word in the slot.
4. **After an answer**: a feedback bar. Correct: a short cheer. Wrong: "Not this one", "The answer: <right answer>", the why (one line), a "Explain on a board" link, and Continue. The link calls `window.dispatchEvent(new CustomEvent('alar:ask', { detail: { q: 'Explain why the answer to "<question>" is "<answer>"' } }))` (the app opens a board with Blob's explanation; that listener is built separately, just dispatch the event).
5. **Reading cards**: key words in bold (the words that later appear in the questions), and two buttons: "Listen" (read the card aloud with say() from src/lib/voice.ts; it is already used elsewhere) and "Ask Blob" (dispatch the same 'alar:ask' event with "Explain this simply: <card text>").
6. Keep everything that works: hearts, XP, stars, rating, companion Blob, sounds, quitting mid-level, Back to subject, reduced motion and calm mode, dark mode.

## Rules
- Flat, no shadows, gradients, glow; rounded shapes, never straight divider rules; no emoji; British English; no em dashes in UI text.
- Never call OpenRouter or any live AI (mock **/api/** in Playwright).
- Removed code goes to attic/snippets/, not deleted.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass (add tests for the fill-in-the-blank detection and the familiarity to hardMode mapping); screenshots in scratchpad/ of Getting started, the warm-up, a reading card with Listen/Ask Blob, a fill-in-the-blank question before and after answering, a wrong-answer feedback bar, light and dark, desktop 1440x900 and phone 390x844. Use the sample subjects: onboarding is Begin, type a name, Next, Next, Next, type a subject name, Next, then "Use sample subjects", then Start studying; open Biology; open Learn from the + menu in the ask bar (or type @Learn). Own dev server on port 5197 (npx vite --port 5197 --strictPort --force), stop it when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
