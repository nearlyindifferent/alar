# A31: Animated diagrams in Alar's own style

You are in a git worktree of Alar (React 19 + TS + Vite study app for O Level / IGCSE). Work only here. Do not commit. Write a short result note to scratchpad/A31-result.txt.

## The ask
Learn's reading cards are text only. The student who designs Alar wants a picture on them, like a good study app has, but drawn and animated in ALAR'S style: flat shapes, soft round "liquid" forms like Blob (see src/anim/LiquidBlob.tsx, src/anim/Gooey.tsx, src/anim/liquidGeometry.ts), Blob's colour (CSS var --accent) plus white and near-black only (two-colour rule: page colour plus the exact accent; you may use the six board inks from src/lib/sketch.ts INKS for parts that need meaning, e.g. green chloroplasts, red blood), no gradients, shadows, glow or blur, rounded shapes. Each diagram animates gently in a sequence: parts appear one by one, labels draw in, then a slow idle loop (a cell's cytoplasm drifting, blood flowing round the heart, water moving round the cycle). Respect prefers-reduced-motion and html[data-calm] (show the finished still picture).

## Build
1. A small library: src/anim/illustrations/ with one component per topic, all SVG, each with labelled parts (labels in the app font, short lines to the part): plant cell, animal cell, the heart, the water cycle, photosynthesis (leaf + sun + CO2/O2 arrows), an atom (nucleus + shells), a simple circuit (cell, bulb, switch), forces on an object (arrows), states of matter (particles), a right-angled triangle (Pythagoras), a fraction pizza, a number line, the digestive system (simple), the eye (simple). At least 10 of these, all looking like one family.
2. A matcher: `illustrationFor(text: string): Topic | null` that picks a topic from keywords (e.g. "chloroplast", "cell wall", "vacuole" -> plant cell; "ventricle", "atrium" -> heart; "evaporation", "condensation" -> water cycle). Unit test it.
3. Use it in Learn: a reading card (src/screens/JourneyLesson.tsx / Journey.tsx, look for the reading card) shows the matching illustration above or beside the text when there is one, at a calm size, and still fits on a phone (390 wide). Do not change anything else in Learn (another agent is polishing the questions and XP at the same time: keep your edits in those files minimal: one import and one element).
4. A gallery page for checking, only in development: http://localhost:<port>/?illustrations shows all of them (add the switch in src/App.tsx with a tiny early return, or a separate component), light and dark.

## Rules
- Original art only. No emoji. Never call OpenRouter or any live AI (mock **/api/** in Playwright).
- Removed code goes to attic/snippets/.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; screenshots in scratchpad/ of the gallery (light and dark), 3 frames of 3 diagrams animating, and a Learn reading card with a diagram (desktop and phone). Onboarding for a test student: Begin, type a name, click the .onb-go button through the steps (do NOT click by text "Next": a heading contains the word next), type a subject name, then "Use sample subjects", Start studying, open Biology, type @Learn in the ask bar and pick it. Own dev server on port 5198 (npx vite --port 5198 --strictPort --force), stop it when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
