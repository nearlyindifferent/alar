# A33: Notes mode for boards

You are in a git worktree of Alar (React 19 + TS + Vite + Excalidraw study app). Work only here. Do not commit. Write a short result note to scratchpad/A33-result.txt.

## The ask
Every note today is a freeform whiteboard (src/screens/Draw.tsx, Excalidraw). The student wants a switch so a note can instead be a tidy notes page, like Notion or a notebook: content flows top to bottom in one readable column, you type to write, and everything else still works exactly the same (asking Blob, Blob's answers and drawings, the @ menu, the mic, voice calls, quizzes, the pen and shapes). In notes mode the endless freeform canvas is gone.

## Build
1. A switch in the note's title strip (src/screens/Home.tsx renders the note head; the Blob seat sits on the right of it, keep it there): "Board" / "Notes", remembered per note (add a field on Source in src/lib/types.ts, e.g. view?: 'board' | 'notes').
2. Notes mode, built on the same Excalidraw scene so nothing is lost when switching back:
   - a fixed-width page column centred on screen (about 760px), lined or plain paper look in the page colour, vertical scrolling only, no horizontal panning, zoom fixed at a readable 100% (zoom controls hidden), no infinite canvas edges;
   - clicking below the last block or pressing Enter at the end starts a new text line at the next line under the content, aligned to the column's left edge;
   - Blob's answers and the student's questions are placed full-width in the column, one after another (no side-by-side placement);
   - the pen, shapes and pictures still work inside the column;
   - switching back to Board shows everything where it was.
3. Keep all existing behaviour and tests passing. Respect dark mode, phone width (390), reduced motion.

## Rules
- Flat, rounded, two colours only (page colour plus Blob's exact --accent), no emoji.
- Never call OpenRouter or any live AI (mock **/api/** in Playwright). Removed code goes to attic/snippets/.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; screenshots in scratchpad/ of the same note in Board and in Notes mode, typing a few lines in Notes, a mocked Blob answer appended in Notes, light and dark, desktop and phone. Onboarding for a test student: Begin, type a name, click the .onb-go button through the steps (never click by text "Next"), type a subject name, Next, then "Skip for now", Start studying, open the subject, click the compose (Create note) button. Own dev server on port 5200 (npx vite --port 5200 --strictPort --force), stop it when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
