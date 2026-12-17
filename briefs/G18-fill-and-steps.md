# G18: Blob's drawings get colour fill, more detail, and step-by-step scenes

You are working in a git worktree of Alar (React 19 + TypeScript + Vite + Excalidraw study app). Work only in this worktree. Do not commit; leave changes for review. Write a short result note to scratchpad/G18-result.txt at the end.

## The problem (from the student who drives the design)
Asked "draw a diagram of a plant", Blob drew a stick figure: a circle on a stick, two outline leaves, two root lines. Nothing is coloured in. Asked to explain fractions to a 10-year-old, it drew a pizza with the slices NOT filled in, so you cannot see the fraction. He wants:
1. **Fill**: Blob can colour regions in. The AI only says "fill this part"; our code turns it into Excalidraw's hand-drawn scribble fill (fillStyle "hachure", the diagonal scribble lines), in the part's ink colour.
2. **A bit more detail**: a flower has petals around a centre, leaves with a few vein lines, a stem, branching roots; parts are labelled. Not a masterpiece, just clearly the real thing.
3. **Step-by-step scenes** (the big one): like a kids' explainer video. Blob draws scene 1, then an arrow, then scene 2, then an arrow, scene 3, each with a short caption under it. E.g. "a seed in soil -> a shoot -> a small plant -> a flowering plant", or "a whole pizza -> cut into 4 -> 1 slice shaded = 1/4". Each scene is drawn one after another with the existing writing animation, so it plays like a lesson.

## Where things live
- `src/lib/sketch.ts`: `SketchPart` / `Drawing` types, `cleanDrawing` (validates AI output; keep it strict), `drawingSkeleton(d, x, y, size)` (turns a drawing into Excalidraw element skeletons), `svgDrawing(source)` (turns AI SVG into a Drawing; it currently ignores `fill`).
- `src/lib/blob.ts` around lines 282-292: the board prompt. `drawing:` rules (line ~287-291) and `svg:` rules (line ~292). Tell the AI about fill, detail and steps here. Keep the prompt tight; do not bloat it.
- `src/screens/Draw.tsx`: `answerElements(...)` places the reply on the board and the writing animation plays it (src/anim/boardMotion.ts). The voice call's draw_on_board tool goes through the same `ask()`, so steps work in calls too.
- Tests: `src/lib/sketch.test.ts`.

## What to build
1. `fill?: boolean` on closed shapes (circle, rect, closed line/curve). In `drawingSkeleton`, a filled part gets `backgroundColor` = its ink and `fillStyle: 'hachure'`. In `svgDrawing`, a shape whose `fill` is one of the six ink colours becomes `fill: true` with that colour (text stays text). `cleanDrawing` keeps `fill` only on closed shapes.
2. Prompt: say when to fill (the shaded part of a fraction, petals, leaves, a filled point, the region under a graph if asked), and ask for real detail on living things and objects (petals around a centre, leaf veins, branching roots, labels). The SVG rule currently forces `fill="none"` on the group; change it so a shape may set its own fill colour. Raise the part limits modestly (e.g. drawing 30 -> 45 parts, svg 35 -> 50 shapes, MAX_PARTS to match).
3. Steps: `Drawing` gets optional `steps?: { caption: string; parts: SketchPart[] }[]` (2 to 6 steps, each in its own 0-100 box). `cleanDrawing` validates it (caption trimmed, max ~60 chars; parts cleaned the same way; total parts capped). `drawingSkeleton` lays the steps out left to right (wrap to a second row after 3), each scene at the same size, an arrow between consecutive scenes, the caption as text under each. Keep the existing single-drawing path unchanged. The prompt tells the AI to use steps when the student asks how something happens, grows, changes, or to "explain step by step", and when a young learner needs a picture story (fractions, life cycles, processes). Each scene should be simple and filled where it helps.
4. The writing animation must play the scenes in order (scene 1, arrow, scene 2...). Check how the animation orders elements and make sure steps come out in reading order.

## Rules
- NEVER call OpenRouter or any live AI while building or testing. Mock `/api/board` replies in tests and screenshots (Playwright can `page.route('**/api/board', ...)`).
- Flat style. No emoji in code, UI or docs. No em dashes in UI text.
- If you remove code, move it to `attic/snippets/` instead of deleting.
- Keep diffs small; reuse existing helpers.
- Done means: `npx tsc -b` passes, `npx vitest run --maxWorkers=2` passes, new tests in sketch.test.ts cover fill (drawing and svg), steps validation and steps layout (scene order and arrows), and screenshots in scratchpad/ of: a filled flower drawing, a 4-step pizza fraction story, and a seed-to-plant step story, each from a mocked reply, on the dev server you start yourself on port 5190 (`npx vite --port 5190 --strictPort`). Stop that server when done.
