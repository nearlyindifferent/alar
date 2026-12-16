# Alar: the plan (first principles)

Team ARIS, GlenTech Summit I AI Hackathon, "Your Smart Study Space". Due 19 Dec 2026, 23:59 Dhaka.

## The perfect product, in one picture
A Grade 8 to 10 student opens Alar and, within a minute, knows three things: what subjects they have, what is due, and what to do right now. Everything for a subject lives in one place. Studying feels like a game. The tutor, Blob, is always one tap away and always talks about what is on the screen.

> "I put my stuff in once. Alar tells me what to do next, explains what I don't get on my own page, and makes revising feel like a game I want to win."

## Working backwards
For the picture to be true, each of these must hold. The current state comes after the arrow.

1. **Everything has one home.**
   - Needs: subjects first, with notes, files, chats and work inside each subject. Never scattered.
   - Built: My subjects, then inside a subject: Sources, Learn and Due.
2. **"What is due" is one glance.**
   - Needs: every subject's homework and tests in one list, typed in plain English, with done or not done.
   - Built: the My work screen, natural-language add, and a done list.
3. **"What do I do now" is answered for them.**
   - Needs: a plan worked out from deadlines and weak topics, with reasons.
   - Built: Blob's plan on My work. **Missing:** due work changing the Learn path, and due dates on subject cards.
4. **Notes and the tutor are the same place.**
   - Needs: a board you can write and draw on, where Blob answers on the board, reads drawings, draws diagrams, and answers about the part you select.
   - Built: the board-as-chat, AI diagrams, ask-about-a-selection, and offline Explain, Quiz and Check.
5. **Revising feels like a game.**
   - Needs: short levels per chapter, hearts, combo, XP, stars, and a rating that moves.
   - Built: Learn units, five levels per chapter, and a rating from 800. **Missing:** hard mode (harder questions, timer), and XP for finishing homework.
6. **It works without the internet and is honest about AI.**
   - Needs: offline rules that respond to real input, "can make mistakes" on every live answer, checked or AI labels on questions, and a plain "How Blob works".
   - Built: all of these.
7. **It is calm and obvious.**
   - Needs: two levels only (My subjects or My work, then inside a subject), one Blob, one ask box, tools hidden until needed, three first-minute tips.
   - Built.
8. **It remembers.**
   - Needs: everything saved in the browser, so it survives a refresh.
   - Built: localStorage.

## Delete, then combine (what we removed and merged)
- **Deleted:** subjects as tabs, the next-up strip, the old quiz screen, the old shell, Focus mode, the separate chat panel, the Explain bar, and chat-to-note. These are kept on the git branch `parked`.
- **Combined:**
  - note + chat = **board**;
  - quiz + hard mode + progress = **Learn levels**;
  - ask + explain + read my drawing = **one ask box**;
  - homework list + planner = **My work**.

## Still to build (in order)
1. **My work joins the game.** Owner: Neon (Antigravity).
   - A test changes its chapter's unit ("Test in 2 days, play this").
   - Subject cards show the next due item, in red when it is late.
   - Ticking off homework gives XP.
2. **Hard mode in Learn.** Owner: Neon.
   - A toggle on the path: hard questions first, 15 seconds each, and a timeout counts as wrong.
3. **Board motion.** Owner: Codex.
   - Blob's answer writes itself in, stroke by stroke.
   - The toolbox opens like a drop.
   - Blob moves to the selected part.
4. **Scanned PDFs.** Owner: Claude.
   - A PDF page with no text is sent to a vision model (free Gemma first, Codex as backup), so it still becomes a source.
5. **Level 2 bonus.** Owner: Claude or Neon.
   - A progress view (done tasks, level stars, rating over time).
   - A grade tracker with a prediction (`predict()` already exists).
6. **Ship.** Owner: Claude.
   - Credits (Excalidraw MIT, fonts), the one live AI and voice test, a backup demo video, and submission.

## Inspiration we take from, and what we take
- **Todoist:** type a task in plain English and the date is understood.
- **Things 3:** Today, This week and Later groups, with nothing else on screen.
- **Google Classroom To-do:** every subject's work in one list.
- **Duolingo:** units, levels, hearts, streaks and the pressable buttons.
- **NotebookLM:** a notebook per subject, with sources on the left.
- **tldraw, Excalidraw and Apple Freeform:** the board.
- **chess.com:** a rating that moves.
