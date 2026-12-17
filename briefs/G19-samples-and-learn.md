# G19: Sample subjects at start, and "Generate with AI" in Learn

You are in a git worktree of Alar (React 19 + TS + Vite study app). Work only here. Do not commit. Write a short result note to scratchpad/G19-result.txt.

## 1. Samples at the start (src/screens/Onboarding.tsx)
When a new student first enters, onboarding asks them to name a subject. Add a clear secondary option there, e.g. "Try with sample subjects": one click creates the four sample subjects (Mathematics, Physics, Chemistry, Biology, each in its usual colour) filled with their sample notes from src/lib/library.ts (LIBRARY / libraryFor, opened as their PDFs like the old sidebar "Sample notes" list did: see how asSample and libraryPdf work, and how SubjectPage.tsx currently adds a library note to a subject). Then onboarding continues/finishes as normal. Existing users are unaffected. The sidebar's own "Sample notes" link is being removed by another agent; do not edit SubjectPage.tsx or sources.css.

## 2. Learn: "Generate with AI" (src/screens/Journey.tsx, src/lib/journey.ts)
Learn builds units from a subject's chapters and notes. When a subject has no notes (or nothing to learn from), Learn currently shows a bare "Unit 1 All notes" card and nothing useful. Instead show one clear card: "Generate with AI" with a short line ("Blob makes a study path for <subject> from the syllabus"). One click: a loading state with a calm animation (use Blob, e.g. LiquidBlob mood="thinking", flat), then the generated content appears as normal Learn units/levels. Use the existing AI helper the app already uses for Learn questions (look in src/lib/journey.ts and src/lib/blob.ts for how journey questions are requested: reuse that request path, do not add new server routes). The generated topics should be saved so it does not regenerate every visit. On failure: a plain retry message.

## Rules
- Never call OpenRouter or any live AI while building or testing: mock **/api/** in Playwright and in unit tests.
- Flat style (no shadows, gradients, glow), no emoji, light and dark mode (html[data-dark], src/styles/dark.css) and phone width must look right.
- Do not edit src/screens/SubjectPage.tsx, src/styles/sources.css or src/screens/Home.tsx (another agent owns them).
- Removed code goes to attic/snippets/.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass, new tests for the sample-subject creation and the generated-path saving; screenshots in scratchpad/ of the onboarding sample option, the result after choosing it, the Learn empty state, loading, and generated units (mocked reply). Own dev server on port 5194 (npx vite --port 5194 --strictPort), stop it when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
