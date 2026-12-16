# G9: The subject's left panel, NotebookLM-clear

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one.

## What this is

Inside a subject (for example Mathematics), the left panel lists the student's sources: notes and uploaded files, grouped by chapter, plus what is due. It is the `Sources` component in `src/screens/SubjectPage.tsx`, rendered from `src/screens/Home.tsx`. To reach it: open http://localhost:5180/?reset, click Begin, Next, type a name in `.onb-name`, Next, "Use the sample student instead", wait 3 seconds, "Start studying", then click the Mathematics card.

Areeb (the student designer, Grade 8) finds it hard to read:
- People do not know how to add a PDF. Adding a file only works by dropping it on the subject home or using a hidden picker.
- "+ Chapter" and "+ Note" are tiny text buttons; it is not clear what a source is.
- The chapters run together. "Chapter 1: Quadratics", its notes, "Chapter 2", its notes and the Due list are all one plain list, hard to tell apart.
- The Due part is hard to understand.

His reference is NotebookLM's Sources panel (screenshot: `C:\Users\Areeb\.claude\uploads\f513d6cc-74af-4a2d-983e-e02f78135035\39858171-image.jpg`). Take only the clarity from it, not its look: two clear buttons at the top, "+ Add sources" and "+ Create note", then the list. Alar's look stays: light, flat, Space Grotesk, rounded, the student's accent colour.

## Do this

1. **Top of the panel:** two clear, equal buttons side by side, like the reference:
   - **+ Add sources** opens a file picker for PDF, photos and text (`accept=".pdf,.txt,.md,image/*"`). A picked file goes through the existing `takeFile` in `Home.tsx` (pass it to `Sources` as a prop, for example `onAddFile` and `reading`). While a file is being read, the button says it is reading. That flow already reads PDFs and photos and then writes a quiz in the background.
   - **+ Create note** makes a new note (the existing `addNote(subjectId)` plus `onOpen`).
   - Keep a way to add a chapter, but make it secondary (for example a small "New chapter" at the end of the chapter list).
2. **Chapters as separate groups:** each chapter is its own soft block (a light tinted background or card behind the chapter name and its notes), with clear space between chapters. The chapter name reads as a heading; the "+" to add a note into that chapter stays. Notes without a chapter go in their own group at the end ("Other notes").
3. **Due, made clear:** its own block under a plain heading, such as "Coming up in Mathematics". Each item shows what it is (test, homework, Blob's study session), the title, and when in plain words ("Today", "In 2 days", "Overdue"). Keep the existing tick-to-mark-done behaviour.
4. **Learn colour follows Blob, not the subject.** The Learn row at the top of the panel and the unit cards in the `Learn` component (same file) must use Blob's colour, which is the student's theme: the CSS variable `--accent` (set by `applyTheme`). Today the unit cards use `accent(sub.color)`, the subject's colour. Change both to Blob's colour. The subject name at the top may keep the subject colour.
5. Keep search, keep the existing open/highlight behaviour for the open note, and keep the panel working on a phone (390x844) where it covers the screen.

## Rules

- You may edit only `src/screens/SubjectPage.tsx`, and `src/screens/Home.tsx` only where `<Sources ... />` is rendered (to pass the new props). Put all new styles in a new file `src/styles/sources.css`, imported from `SubjectPage.tsx`. The old styles live in `src/index.css`. Do NOT edit `index.css`; override from `sources.css` instead.
- Another agent (Codex) is editing `src/screens/Journey.tsx`, `src/anim/*` and a new `src/anim/learn.css`. Do NOT touch those, or `src/screens/Draw.tsx`, `src/lib/*`, `server/*`.
- No emoji. No new npm dependencies. Plain, short labels a 13-year-old understands. Do not commit.
- `npx tsc -b` must pass and `npx vitest run` must stay green.

## Check and report

Screenshot the panel at 1440x900 and 390x844 with the sample student in Mathematics. Also screenshot after changing Blob's colour in Customise, to show the Learn row and unit cards following it. Finish with the files you changed and the screenshot paths.
