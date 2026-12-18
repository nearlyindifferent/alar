# A29: One motion language for everything added this week

You are in a git worktree of Alar (React 19 + TS + Vite + Excalidraw study app). Work only here. Do not commit. Write a short result note to scratchpad/A29-result.txt.

## The ask
Many small features were added quickly. Their motion is either missing, plain fade-ins, or does not match the motion the app already has. The student who designs Alar says: "Animations are expected to match the theme, or match the current animation you can find in other features." Make every item below move like the rest of Alar, and make sure none of them glitch.

Learn the house motion first from what exists: src/anim/boardMotion.ts (Blob flies to where he writes, line-by-line ink), src/anim/workspaceMotion.ts (panel slides, openSource, changeSubject), src/anim/startMotion.ts (fold, move, still), src/anim/askMotion.ts (Blob's dock arc), src/widgets/widgetMotion.ts, src/anim/Filing.tsx (sheets fly into folders), src/anim/onboardingMotion.ts. Reuse their easings, durations and helpers (move, still, reduced) rather than inventing new ones.

## Items (all must get matching motion, open AND close where it applies)
1. The + menu in the ask bar (board and subject start page): open and close.
2. The @ menu (type @ in an ask bar; src/components/AtMenu.tsx): open, filter as you type, close.
3. Learn as a tab: when Learn opens from the + menu or @Learn it should arrive in the tab row the way a new board tab does, and the Learn unit cards should arrive like they did before (they have a stagger already in Learn in src/screens/SubjectPage.tsx).
4. The Sources panel under "Sources · N" in the subject sidebar (src/screens/SubjectPage.tsx, .src-files in src/styles/sources.css): unfold AND fold back smoothly, pushing the content below instead of jumping.
5. The ask-back card (.board-clarify in src/anim/board.css, rendered in src/screens/Draw.tsx): appears above the ask bar when Blob is unsure what it read; leaves when an option is tapped.
6. The voice call stage (.call-stage in src/anim/board.css, rendered in src/screens/Draw.tsx): Blob pops out of his seat at the top of the board (.board-top-blob) and grows into the middle; while he draws he steps back up small; when the call ends he returns to his seat. Make it feel like one continuous Blob, like his flights in boardMotion.ts.
7. Widget "wider / smaller" toggle (src/widgets/Widgets.tsx uses rearrange()): the size change should animate like reordering does.
8. The mic: the + rotates into an X when listening starts (.plus-x in src/index.css); it should rotate back when listening ends, and the voice line should grow in, not pop.
9. Onboarding: the new name + level step (.onb-levels chips) and the "Use sample subjects" link should feel like the rest of onboarding.
10. Chapter fold/unfold in the sidebar must stay smooth now that the chapter holding the open note can also fold.

## Rules
- Do not change layout, colours, copy or behaviour. Only motion (CSS animations/transitions, the anim helpers, small hooks). Two colours only: never add tints, gradients, glow, shadows or blur.
- Respect prefers-reduced-motion and html[data-calm] everywhere (no motion, instant states).
- No layout shift or flicker; nothing may move under the pointer while the student is clicking or drawing; never block input during an animation.
- Never call OpenRouter or any live AI (mock **/api/** in Playwright).
- Removed code goes to attic/snippets/, not deleted.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; for each item, 3 Playwright frames (start, middle, end) in scratchpad/ named A29-<n>-*.png; your own dev server on port 5196 (npx vite --port 5196 --strictPort --force), stopped when done. Playwright-core: C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome'). Onboarding now has a name step first: Begin, type a name, Next, Next, Next, subject name, Next, then "Skip for now" or "Use sample subjects".
