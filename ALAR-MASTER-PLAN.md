# Alar: master plan (single source of truth)

**Event:** GlenTech Summit I AI Hackathon. Theme: "Your Smart Study Space". Brief: `brand/BRIEF.txt`.
**Deadline:** Sat 19 Dec 2026, 23:59 Dhaka, submitted online. Format not announced yet.
**Team ARIS:** Areeb (Grade 8, Glenrich) builds. A teammate (Grade 9, Mastermind) pitches. Stack to disclose: React + TypeScript + Vite, Node bridge, OpenRouter / Codex CLI, browser storage.

## The one problem we solve
"Nothing helps them know what to study next." (the brief's own words). The user is an O Level student with Maths, Physics, Chemistry and Biology.

**Hero flow:** drop in notes (text, PDF, YouTube) and subjects, then say "I don't know how to study". A plan appears instantly and a 10-minute quick session (the "appetizer") starts, while Alar builds the full notes, quiz and flashcards in the background (the "main course").

## Load-bearing part and acceptance check
The **planner and Blob loop** must work end to end on sample data: open the app → Today shows a ranked plan → start the quick session → answer → mark the task done → the plan re-ranks and the progress count goes up. Refreshing keeps everything. `npm test` covers the planner rules.

## Screens (exact names from the brief)
- **Today (home):** the plan, a T-MINUS list of what's due soonest, and the "What should I do now?" button.
- **My Subjects:** cards for each subject (the student picks a colour). Each subject page has Notes mode or Freeform mode (Excalidraw restyled, with pen). Sources are cards with clickable [1] references.
- **My Work:** homework and tests in one list, added in plain English ("Physics worksheet due Friday").
- **My Learning:** a 5-question quiz with Hard Mode (harder questions, shorter timer) and flashcards with "Knew it" / "Didn't".
- **My Progress (Level 2):** tasks done, quiz scores, focus minutes, and the Grade Tracker (marks in, predicted grade out).
- **AI Helper = Blob:** a top-centre pill that grows into a panel. Answer styles are Concise, Socratic, Friendly and Critique. A "Check maths" button uses mathjs. Every live answer carries the line "Blob can make mistakes."
- **Focus mode:** black scheme, current task and timer only, hold 3 seconds to exit, minutes logged.
- **Onboarding:** under a minute. The student names their Blob, then gets a 3-step intro.
- **Archive:** deleted items stay for 30 days.

## The brain (where AI answers come from)
1. **OpenRouter** (fast) if `OPENROUTER_API_KEY` is set in `.env`. Used for chat and voice, with a hard cap on answer length.
2. **Codex CLI** on Areeb's laptop (slow, about 15 s). Used for background "main course" jobs and as the chat fallback. Gemini CLI no longer works for personal accounts (checked 16 Dec). Antigravity's `agy` takes about 26 s per reply, which is too slow.
3. **Rules mode** always works: the planner, the question bank and hints. It reacts to what the student types, which the brief allows.

A label shows which brain answered. The plan is always made by rules; the AI only explains it.

## Data
Everything is saved in the browser (localStorage), with sample data on first open and "Start my own" to reset. There are no accounts. Supabase only comes in if the teacher view gets built.

## Priority order (no calendar; build top-down at full speed)
1. Foundation: data model, store, planner rules with a test, and the brain bridge.
2. Screens working end to end with the brand tokens.
3. Blob: pill, panel, Socratic chat, written-out working, the AI warning, sources and references.
4. Hero flow: drop files → plan → quick session → background jobs.
5. Focus mode, Hard Mode, Grade Tracker, themes, Archive.
6. Freeform (Excalidraw), voice (speech recognition plus TTS), and the "call Blob" voice session.
7. Clicky-style pointing, YouTube sources, Blob reading handwriting, teacher view.

## Credits to list in the submission
Vite, React, KaTeX, chrono-node, mathjs, pdf.js, Excalidraw, Space Grotesk and Caveat (Google Fonts), OpenRouter, Codex CLI. Inspirations: NotebookLM, Apple Notes and Freeform, Clicky, GrokBot.
