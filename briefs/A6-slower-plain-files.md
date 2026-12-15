# A6: Slower, and plain files that match Blob

Feedback from Areeb on A5 (committed as 3284ac8):

1. **Too fast.** Everything reads as a flicker. Slow it down so each step can be followed by eye:
   - Filing (file goes into folder): about 2 to 2.4 s total, with clear beats: the file appears, travels, drops in, the lid closes, a short hold, then move on.
   - Pop-ins (sidebar, switcher, side card, tabs, Blob into settings): roughly 1.5x to 2x the current durations (most UI in the 320 to 600 ms range). Staggers a little wider.
   - Colour circle fill: slow enough to see the circle grow (about 600 to 800 ms for the tile, the app-wide spread similar).
   - Keep ease-out curves; no bounce.

2. **The file and folder do not look like Blob.** Redraw them in Blob's visual language (brand/mascot-blob.png, src/anim/LiquidBlob.tsx): very plain, flat, no inner detail lines, no shading.
   - File: one simple rounded-rectangle sheet with a soft folded corner. Same corner roundness and black stroke weight as Blob's glasses. White fill.
   - Folder: one flat shape in the subject's accent colour, rounded like Blob's body, with a simple tab. The lid is the same flat colour.
   - Make one shared component (e.g. src/anim/FileGlyph.tsx with `kind: 'file' | 'folder'`) and use it everywhere below.

3. **The files must be the same objects across the app.** Use the same file glyph:
   - in each sidebar notes row (.sb-row inside .sb-list), small, left of the title (replace the text kind label with the glyph; keep the PDF/NOTE label only if it still reads cleanly),
   - in note tabs (.tab), small, left of the title,
   - in the onboarding filing animation.
   When a note is filed during onboarding and the student later opens the sidebar, the same file is what they see in that subject's list. If it can be done cleanly, the newest note's row in the sidebar does a short "arrive" motion the first time the list is shown.

Files you may edit: src/anim/*, src/screens/Home.tsx, src/screens/Onboarding.tsx, src/screens/BlobSettings.tsx, src/index.css. Do not change layout, copy, behaviour or state. No new dependencies. Respect prefers-reduced-motion. Check at 1440 and 390 px. Run `npx tsc -p tsconfig.app.json --noEmit` and make it pass; click through /?reset with sample notes and with a dropped file, and the sidebar; no console errors. No emoji. Do not commit. Finish with a short list of what changed.
