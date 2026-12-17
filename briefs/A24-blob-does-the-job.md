# A24: Blob does the job, and the app comes alive

You are Codex, Alar's animator. Alar is an AI study web app (React 19 + TypeScript + Vite, Excalidraw boards). You own motion. Work only in this git worktree. Areeb (the student who designs Alar) says the motion has become dull; this is the final motion pass before the hackathon demo.

## 1. Blob does its jobs on the board (most important)

The board is the chat. When a student asks "my maths exam is on the 28th and homework due Saturday" or "sort my notes into chapters", Blob writes a plan card on the board (`src/lib/boardJob.ts`: `jobElements`, `jobButtons`, `actOnJob`; wired in `src/screens/Draw.tsx`, search `jobs.map` and `actJob`). The card has Approve / Not now, then Done + Undo.

Make Blob the one doing it, like a little character with a job:
- **While the plan waits**, Blob (the same Blob that thinks on the board, see `src/anim/boardMotion.ts` `think`) stays beside the card, waiting and alive (blinks, small idle), until the student chooses. Not now: Blob gives a small nod and leaves.
- **Approve, calendar job**: Blob pulls out a small flat calendar (draw it: a simple page with a grid, flat, black ink lines; no shading), marks the dates (a circle or tick lands on each day, one by one), puts it away and leaves. Then the card's status appears ("Done: on your calendar..."). In the sidebar "Coming up" list (`src/screens/SubjectPage.tsx`, the due block), the new entries arrive one by one.
- **Approve, chapters job**: Blob makes small balls (one per chapter) that fly to the sidebar and turn into the chapter headers (pills); the notes then slide into their chapters. Then Blob leaves.
- **Undo**: a quick reverse (entries leave, Blob shrugs).
- Keep it about 1.5 to 3 seconds in total, never blocking: the student can keep using the board.

## 2. Ticking things off

When a task is ticked done (the checkboxes in the sidebar "Coming up" list in `src/screens/SubjectPage.tsx`, and in the calendar `src/screens/Work.tsx`): a satisfying hand-drawn strike-through across the title, the box fills, a tiny pop. Unticking reverses it.

## 3. The board names itself

A new board starts named after the question and Blob renames it once with its first answer (`updateNote(note.id, { title: reply.title ... })` in Draw.tsx). Animate the title change in the header (`.note-title`) and the tab: the old words fade out letter by letter while the new name writes in.

## Rules

- House style: flat. No shadows, no gradients, no glow. Blob is the blue glasses Blob from `src/anim/LiquidBlob.tsx`; never change its look. Black is the house colour. Panels and chrome stay neutral. No emoji. No sound (the student asked for silence).
- Fast and calm; respect `prefers-reduced-motion` and `html[data-calm]` (plain fades or nothing).
- Do not change behaviour or data: the same buttons do the same things. Put motion in `src/anim/` (new files are fine) and keep edits to `Draw.tsx`, `SubjectPage.tsx`, `Work.tsx` and `boardJob.ts` to small hooks. Do not touch `src/screens/Subjects.tsx`, `src/screens/Home.tsx` or `src/lib/` other than `boardJob.ts` (other agents are working there).
- `npx tsc -b` and `npx vitest run` must pass.
- Check in a real browser: playwright-core is at C:/Users/Areeb/animation/node_modules (`channel: 'chrome'`). Start your own dev server on port 5192 (`npx vite --port 5192 --strictPort`). To see a plan card without the AI, route `**/api/blob` and answer the calendar request (its system prompt contains "on their calendar") with `{"brain":"openrouter","text":"{\"events\":[{\"subjectId\":\"<id from the prompt: The subject they are in now is <id>.>\",\"title\":\"Maths exam\",\"kind\":\"exam\",\"date\":\"2026-12-28\",\"chapters\":[]}]}"}`. Onboarding: open `/?reset`, Begin, Next, Next, type a name in `.onb-name`, Next, Skip for now, Start studying, open the subject card, then type the request into `.subject-home .composer input` and press Enter.
- Take screenshots mid-motion. Write what you did to `scratchpad/A24-result.txt`, then commit on this branch.
