# A42b: 3D lives on the board, as a mini app

Areeb: the 3D viewer must not be an overlay on top of the board. Once you close an overlay it is gone and hard to get back. Make every 3D model or 3D graph a small app that sits ON the board, like Blob's drawings: placed where Blob writes his answer, saved with the board, still there after a reload, moving and zooming with the board, and turnable right there.

Keep working in this worktree on top of your A42 work. Same rules as A42. Do not commit.

- Use Excalidraw's own way to put live content on the canvas (an `embeddable` element with `renderEmbeddable` and `validateEmbeddable` in Excalidraw 0.18, or the closest thing that works) so the model is a real board element: it can be selected, moved, resized and deleted like anything else, and undo works.
- Store the cleaned model JSON with the element (for example in its `customData` or link), so the board scene alone can rebuild it after reload, on any device.
- Inside the card: drag to turn, scroll or pinch to zoom only when the card is focused (so scrolling the board still scrolls the board), double tap to reset, and one small button to open it full screen (the existing viewer can be the full-screen view), which closes back to the card on the board.
- The card uses the board's handwriting and inks from A42 part 4, a rounded outline like Blob's other cards, no shadow.
- Three.js stays lazy: load it only when a 3D card is on screen. Pause rendering for cards that are off screen. Many cards on one board must not slow it down.
- Remove the old "reopen the last model" chip if the card makes it pointless (move the code to attic/snippets).

Check in Chrome at 1440x900 and 390x844 with a mocked answer and the offline examples: the card appears where Blob writes, turns inside the card, the board pans and zooms with it, reload keeps it, full screen opens and closes back, delete and undo. Frames in `scratchpad/A42b-*.png`. Run `npx tsc -b` and `npx vitest run --maxWorkers=2`. Add an A42b section to `scratchpad/A42-result.txt`. Stop the dev server.
