# A39: Blob writes with his pencil hand again

You are in a git worktree of Alar (React 19 + TS + Vite 8 + Excalidraw study app). Work only in this folder. Do not commit. Write a short result note to scratchpad/A39-result.txt: what you built, files touched, anything you could not do.

The student who designs Alar called this "the biggest change": "There should be an option, paper-like board... resemble paper... minimal but understandable that it's a page... the background should look pencil and we should have like a print of that... and there will be the animation that he writes with the pencil that we had previously, which looks fucking good. I want that again."

## Already done (keep it working)
The paper board itself is finished: `settings.boardStyle = 'paper'` (Profile tile "Paper", or typing "use the paper board"), the lined page with grain (`.board-paper` in src/anim/board.css, glued to scroll and zoom by `placePaper` in src/screens/Draw.tsx), pencil grain on the ink (a mask on the static canvas and on `.board-ink-page svg`), and cover divs in src/anim/boardMotion.ts `write()` that show the same page (`.board-paper-cover`). Blob's ink is pencil grey in paper mode (src/anim/boardConvert.ts).

## The job: Blob's pencil hand is back
The Codex A13 animation (commit 6313137, see `git show 6313137 -- src/anim/boardHand.ts src/anim/boardMotion.ts src/anim/boardPen.ts src/anim/board.css`): a droplet stretches off Blob, becomes a hand holding a yellow pencil (#ffd052, eraser #ff8580) while the drawing appears, then the pencil vanishes in a quick spell of sparks and the hand flows back. The student said it "looks fucking good. I want that again." It was removed later (commit 25623c7). Bring it back in a new module and make it better:
- The pencil tip follows the strokes as `writeInk` (src/anim/boardPen.ts) reveals them: for text, along each line's box with a small handwriting wobble; for outlines, `getPointAtLength` on the path being drawn at that moment. It must look like the pencil is really writing what appears, in sync, line by line.
- Counter-scaled so the hand and pencil stay the same size at any board zoom; it follows the board when it scrolls.
- In every board style (clean, sketch, paper). On the paper board it should feel like pencil on paper (the pencil can tilt more, tiny graphite specks are fine).
- Keep the pace of writing the same as now. Never block input; clicking or drawing on the board ends it at once (like the current `skip`).
- Respect `prefers-reduced-motion` and `html[data-calm]` (no hand, ink appears directly).

## Learn the house motion first
src/anim/boardMotion.ts (Blob flies to where he writes; ink written line by line), src/anim/boardPen.ts (`writeInk`), src/anim/startMotion.ts (`move`, `still`), src/anim/motion.ts. House spring `cubic-bezier(0.2, 1.15, 0.3, 1)`.

## Rules
- Flat style: no glow, gradients, shadows or blur on the UI. No emoji. No em dashes in UI text.
- Performance: no per-frame layout thrash; the grain is static; the board must stay smooth when scrolling and drawing.
- Another agent is adding a 3D viewer (new files plus a few lines in Draw.tsx near FlashCards and the `.board-chips` row) and another is editing jobMotion.ts, jobCalendar.ts and Work.tsx. Avoid Draw.tsx unless needed. Put the hand in a new file.
- Never call OpenRouter or any live AI: mock `**/api/**` in Playwright; `/api/blob` returns `{"brain":"openrouter","text":"{\"text\":\"A plant cell has a wall, a membrane and a nucleus.\",\"svg\":\"<svg viewBox=\\\"0 0 100 100\\\"><g fill=\\\"none\\\" stroke-width=\\\"0.6\\\" font-size=\\\"4\\\"><ellipse cx=\\\"50\\\" cy=\\\"50\\\" rx=\\\"26\\\" ry=\\\"20\\\" stroke=\\\"#2f9e44\\\"/><circle cx=\\\"50\\\" cy=\\\"50\\\" r=\\\"7\\\" stroke=\\\"#1d3fe0\\\" fill=\\\"#1d3fe0\\\"/><line x1=\\\"57\\\" y1=\\\"50\\\" x2=\\\"78\\\" y2=\\\"50\\\" stroke=\\\"#1e1e1e\\\"/><text x=\\\"79\\\" y=\\\"51\\\">Nucleus</text></g></svg>\"}"}` (or simpler; any board answer with text and a drawing).
- Removed code goes to attic/snippets/, not deleted.

## Done means
- `npx tsc -b` and `npx vitest run --maxWorkers=2` pass.
- Your own dev server: `npx vite --config node_modules/.alar-A39.vite.config.mjs --port 5200 --strictPort --bypass-lock`, stopped when you finish. Never touch ports 5180, 5181, 8787 or 8791.
- Playwright (`require('C:/Users/Areeb/animation/node_modules/playwright-core')`, `chromium.launch({ channel: 'chrome' })`): set paper mode with `localStorage` (`alar.state.v1` -> `settings.boardStyle = 'paper'`) or the Profile tile. Frames: Blob writing an answer with the pencil hand, 6 frames through the motion, in paper style and in clean style, plus zoomed in (150%) and dark mode. Desktop 1440x900 and phone 390x844, saved as scratchpad/A39-*.png. Look at every frame and fix what looks wrong.
- Onboarding path for scripts: goto `/?reset`, click `body`, click `.onb-go`, fill `.onb-name`, `.onb-go`, click `.onb-subjects button:has-text("Biology")`, `.onb-go`, then `.onb-go` three times (wait 1.4 s between), click `.onb-sample`, wait 4.5 s, `.onb-go`, wait 2.8 s, click `.subject-card:has-text("Biology")`. Ask from `.subject-home input` + Enter (opens a board, Blob answers there). Create an empty board: `[aria-label="Create note"]` then `.new-menu button:has-text("Board")`. Profile: `.corner-blob`.
