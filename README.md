# Alar

An AI study space for O Level and IGCSE students, built by team ARIS for the GlenTech Summit I AI Hackathon.

Live: https://alar-six.vercel.app

## The student and the problem

Our student is 13 to 16 and studies Maths, Physics, Chemistry and Biology. Their notes are spread across PDFs, photos and exercise books. When they sit down to study they do not know what to do next, long blocks of text lose them, and they only find out which ideas they misunderstood when the exam shows them.

## What Alar does

Alar is one space built around subjects, with Blob, an AI study buddy, inside every part of it.

- **Subjects as notebooks.** Each subject holds its files (PDF, photos, text), its boards and its notes pages, sorted into chapters. Blob sorts new files into chapters.
- **Boards.** A board is a whiteboard and a chat at once. The student writes, draws or talks, and Blob answers by writing and drawing on the same board: step by step working, labelled diagrams, picture stories for new ideas, exact graphs for functions, and quizzes it marks on the board. Blob reads the student's handwriting when the question is about their work.
- **Voice.** Dictate into the ask bar, or call Blob and talk while it draws. On a call Blob shows real emotions picked from what is being said, its body moves with its own voice, and the student can drag, poke and play with it.
- **Blob does things, not just answers.** In a call or on a board Blob can add homework and exams, tick work off, make a study plan, start a focus timer, open any subject or note, search the notes and change settings, and shows each action as a small pill the student can undo.
- **3D on the board.** Ask for something in 3D and a model lands on the board as a card the student can turn, zoom and open full screen; it is saved with the board. Common IGCSE models are ready-made and exact (about 25 molecules, giant structures, electron shells, atoms, solids with their volume and surface area, the angle between a line and a plane, magnetic fields, waves, plant, animal and bacterial cells, DNA). The AI only picks the model and its numbers; our code builds it and works out the facts, and refuses anything it does not know instead of guessing. Models are drawn like a pencil sketch to match the board. Each card is grouped with its answer: locked, it turns in place; unlocked, it moves with the answer.
- **Pencil feel.** Blob writes with a pencil held by a small hand, with a real pencil sound that follows each stroke.
- **Levels.** Every bit of work earns XP. XP fills levels, levels move the student up through Bronze, Silver, Gold and Special, and each level up plays a short full screen celebration, sometimes with a booster.
- **Notes pages.** A typed, Notion-like page type. Blob writes into a page, a board turns into notes in one click, and a selection on a board can be sent to notes.
- **Learn.** The student's own notes become a short path of lessons and quizzes (fill in the blank, put in order, flashcards, multiple choice), with a quick warm-up first and Blob reacting to every answer. Right and wrong answers change a rating shown on Blob's player card.
- **My work.** Homework and exams typed in plain words ("Physics worksheet due Friday"). Blob plans short study sessions before each exam; they show up as Coming up inside the subject.
- **Connected.** Weak spots found on boards and in quizzes show on the home screen and open the right Learn unit. Exams set the plan. Everything Blob learns about the student is used the next time it answers.
- **Parent view.** A read-only summary a parent can open with a code or QR, with a small chat that only reads that summary.
- **Settings by asking.** "Make the text bigger", "dark mode", "sketch style" and similar requests typed to Blob change the settings directly.
- **Accessibility.** Dark mode, large and small text, high contrast, reduced motion, and every animation respects the system's reduced motion setting.

## How the AI decides

When the student asks on a board, Alar sends Blob the question, what is on the board (and a picture of it only when the question is about the student's own work or something is selected), the subject's notes and chapter, and what Alar knows about the student: which ideas are solid or shaky. Blob then picks the form of the answer: a short explanation, a picture story, a labelled diagram, a graph, or a quiz. By default it gives a hint first and the full worked answer when the student asks or is stuck. If it cannot read a symbol in the handwriting, it asks instead of guessing. Graphs are drawn from the real function, and sums can be re-checked with a calculator (math.js), not the model.

Models, in order of use (server/brain.mjs):

| Job | Model |
|---|---|
| Answers, plans, chapter sorting | DeepSeek V4.1 Flash through OpenRouter, then Google Gemma, then free NVIDIA models (GLM, Qwen) |
| Drawings and reading handwriting | Google Gemini 3.5 Flash Lite and Gemini 3.5 Flash |
| Scanned pages | Baidu Qianfan OCR, then the vision models above |
| Calls with Blob | Google Gemini 3.1 Flash Live |
| Hard Learn quizzes (laptop only) | OpenAI Codex CLI, then DeepSeek |
| Voice | Fish Audio S3 and Kokoro (board answers), ElevenLabs (short Learn cheers) |

With no key or no internet, Blob falls back to simple rules that still react to what the student types (plan, hints, a quadratic solver, search of their notes).

## Limits: when Blob can be wrong

- It is a language model: it can state a wrong fact, slip in a calculation, or put a diagram label in the wrong place.
- It can misread messy handwriting, especially powers and fractions.
- Its picture of the student is only as good as the answers it has seen.
- Some Learn questions are made by rules from the notes, so they can be too easy or awkward when the notes are short.
- Labels on Blob's drawings are kept off the lines they name by code, and ready-made 3D models are checked against fixed data tables, but free-form drawings and models are still AI-made.
- Every answer shows "AI can make mistakes. Check important answers.", stays editable, and AI-made content is labelled.

## AI disclosure and teamwork

- AI coding tools (Claude Code, OpenAI Codex and Google Antigravity) wrote and checked most of the code and ran the automated tests.
- The team chose the problem, designed the product and every screen, decided how Blob should teach, tested with first-time users and fixed what they found, and made the demo and pitch.
- Team ARIS: Areeb (Grade 8) led the product, design and testing; SK Ashraful Al Jameo (Grade 9) led the pitch and the demo video.
- The full list of AI and libraries used is also inside the app: Profile, Settings, Credits and how we used AI.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run brain:dev   # the API on port 8791; reads keys from .env.dev or .env
npx vite            # the app on http://localhost:5173 (it forwards /api to the brain)
```

Keys go in a `.env.dev` file that is never committed: `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `NVIDIA_API_KEY`, `ELEVENLABS_API_KEY`. Every key is optional; without them the app runs in offline rules mode.

Checks: `npx tsc -b` and `npx vitest run`.

## Where things are

- `src/screens`: the screens (Home, Draw for boards, NotePage, Journey for Learn, Work, Profile, Parent, Onboarding)
- `src/lib`: data, the store (saved in the browser), Blob's prompts and the client for the API
- `src/anim`: Blob, motion and sound
- `server/brain.mjs`: the API (also deployed as `api/brain.mjs` on Vercel), with rate limits and the model chains
- `attic/`: code taken out of the app, kept for reference

## Credits

Excalidraw (MIT) for the board, BlockNote (MPL 2.0) for notes pages, React, Vite, PDF.js, KaTeX, math.js and chrono-node. Fonts: Space Grotesk, Caveat, Nunito and Excalifont (SIL Open Font License). three.js (MIT) for 3D. Sounds: Kenney Interface Sounds (CC0) and "Writing Scribbles" by Wandering Door Games (CC BY-SA 4.0, OpenGameArt) for the pencil. The student in the app is sample data.
