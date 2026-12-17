# G15: the sample notes as real PDF documents

You are working in a git worktree of Alar (an AI study web app; React + TypeScript + Vite). Only create the files named below. Do not edit anything under src/.

## What to make

The 24 sample notes in `src/lib/library.ts` (`LIBRARY`) must become nicely typeset PDF documents, so a student opens a sample note and sees a proper handout, like a page from a good revision guide.

1. `scripts/library-pdfs.mjs`: a Node script (Node 24 can import the .ts file directly: `import { LIBRARY, libraryPdf } from '../src/lib/library.ts'`). For every note it builds an HTML page and prints it to PDF with Chrome, using
   `const { chromium } = require('C:/Users/Areeb/animation/node_modules/playwright-core')` (use `createRequire`), launched with `{ channel: 'chrome' }`, then `page.setContent(html)` and `page.pdf({ path, format: 'A4', printBackground: true, margin: ... })`.
   Output path: `public` + `libraryPdf(note)`, e.g. `public/library/quadratic-equations.pdf`. Create the folder.
2. Run it once so all 24 PDFs exist in `public/library/`.

## How the text is laid out (read a few notes first)

- The first paragraph is an intro.
- Section headings are lines on their own with no `- ` at the start (e.g. "Key ideas and definitions", "Formulas and units", "Worked example", "Practice questions", "Answers").
- `- ` lines are bullets. `1. ` lines are numbered items. Keep every word of the text; do not rewrite, add or drop content.
- Maths is already written with real symbols (x², √, ≠, ÷, Δ). Keep them; use a font that has these glyphs.

## Look

- A4, generous margins, black ink on white. Flat: no shadows, no gradients, no colour fills, no emoji, no icons.
- Top of page 1: small caps line "Alar sample notes · <subject>", then the note title large and bold.
- Headings bold, clear spacing between sections; bullets and numbered lists properly indented.
- "Practice questions" and "Answers": the Answers section starts on a new page.
- Footer on each page: the title on the left, "page X of Y" on the right (use Chrome's header/footer template: `displayHeaderFooter`, `footerTemplate` with `pageNumber`/`totalPages` classes).
- Fonts: 'Space Grotesk' is the app font but it is not installed on this machine, so use a clean installed font, e.g. 'Segoe UI' for body and headings, and 'Cambria Math' as a fallback in the font stack for maths signs.

## Done when

- 24 PDFs in `public/library/`, each opening fine, every note's full text present (check with a quick text comparison if you can, e.g. by extracting with `pdfjs-dist` from node_modules).
- Look at 2 of them as images (print a page to PNG via Chrome) and fix anything ugly (overflow, orphan headings at a page bottom, broken symbols).
- Write a short report to `scratchpad/G15-result.txt`: what you made, file sizes, anything you could not do.
