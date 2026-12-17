# A23: motion for combining two boards

You are Codex, Alar's animator. Alar is an AI study web app (React 19 + TypeScript + Vite). You own motion. Work only in this git worktree.

## The feature (already built, works, needs motion)

In the board tabs (`src/screens/Home.tsx`, the `.tabs` row), a student drags one tab onto another. A small menu (`.combine-menu`, at the drop point) offers:
- **Side by side**: `setPair([a, b])` renders `.note-split` with two `.note-split-pane`s; "Single view" (`.note-split-close`) goes back.
- **Merge into one board**: `mergeNotes` (src/lib/combine.ts) makes a new note "A + B" holding both boards stacked, and opens it.
Styles: `src/index.css` (`.tab`, `.note-split*`, `.combine-*`).

## What to add

1. **Drag**: the dragged tab visibly lifts. The tab under it shows it is a drop target (a calm highlight, maybe a slight scale) and resets when the drag leaves or ends.
2. **Menu**: opens from the drop point (scale and fade from that corner, quick). Closes the same way, a bit faster.
3. **Side by side**: the current board slides or shrinks to the left half while the second board comes in from the right; the divider draws in. "Single view" reverses it.
4. **Merge**: the two tabs fly together into one tab, and the new board opens with its second part settling in under the first (like two sheets being stacked). Keep it short and satisfying, not slow.

## Rules

- House style: flat. No shadows, no gradients, no glow. Black is the house colour; panels stay neutral (no Blob colour in chrome). No emoji.
- Fast: about 180 to 320 ms per move; nothing blocks the student (they can click straight away).
- Respect `prefers-reduced-motion` (fall back to a plain fade or nothing).
- Do not change behaviour or data: same buttons, same results. Put motion code in `src/anim/` (e.g. `src/anim/combineMotion.ts`, CSS in `src/anim/combine.css`) and keep the edits to Home.tsx and index.css small hooks.
- Do not touch `src/lib/`, the board drawing code (`src/screens/Draw.tsx`, `src/anim/board*`), or anything else.
- `npx tsc -b` and `npx vitest run` must pass.
- Check it in a real browser (playwright-core is at C:/Users/Areeb/animation/node_modules, use `channel: 'chrome'`; the dev server is already running on http://localhost:5180 from the main folder, so for your worktree start your own on port 5191 with `npx vite --port 5191 --strictPort`). Drag with `page.dragAndDrop` or mouse events; take a few screenshots mid-motion.
- Write what you did to `scratchpad/A23-result.txt`, then commit on this branch.
