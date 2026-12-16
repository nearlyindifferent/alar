# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One O Level student (sample persona: Mathematics, Physics, Chemistry and Biology) juggling homework, tests and revision across several subjects. They usually work on a laptop at a desk in the evening, sometimes on a phone. Their real job: "tell me what to study next, and help me actually learn it." The secondary audience is the GlenTech hackathon judges, who see the app in a 2–3 minute demo and must understand it in under a minute.

## Product Purpose
Alar is an AI-native study space, not a planner with a chatbot attached. It brings subjects, work, learning and AI help together in one connected place. Success means a student opens Alar not knowing where to start, and within seconds has a reasoned plan and is already studying.

## Positioning
NotebookLM-style answers grounded in the student's own notes, with clickable references to the source, but without the friction. One character, **Blob**, is the chat, the voice and (later) the on-screen pointer. Rules decide the study plan, so it's free, reliable and explainable. The AI explains and tutors Socratically: questions first, hints next, full working only on request.

## Operating Context
- Two levels, like NotebookLM. The top level is My subjects or My work. Inside a subject: Sources and Due on the left, and in the middle Blob, the Learn levels (My Learning) or a board. A board is a note and a chat at once, and Blob answers on it. My Progress is Level 2. Plan and reasoning: `PLAN.md`.
- Hero flow: drop in notes and subjects, then say "I don't know how to study". A plan appears instantly and a 10-minute quick session (the "appetizer") starts while longer jobs run in the background (the "main course").
- Focus mode works like iPad Guided Access: it locks to one task and logs the minutes.
- The demo may be live on Areeb's laptop or a recorded video. The format is not announced yet.

## Capabilities and Constraints
- React + TypeScript + Vite. Data lives in the browser (no accounts). There's a sample student on first open.
- AI order: OpenRouter (DeepSeek V4.1 Flash) → local Codex CLI → rule-based mode. A label always shows which one answered.
- Brief rules: sample data only; credit reused code and assets; AI-made study content must be checked and labelled; live answers carry "can make mistakes".
- Every screen must work with the AI offline.
- Undecided: the Freeform canvas engine, voice-call engine details, the teacher view.

## Brand Commitments
- Name "alar", lowercase, in Space Grotesk. The mark is the black five-armed node (`brand/logo-mark.png`).
- Colours: white paper, black ink, electric blue `#1737E0` as the only accent. Blue scheme for hero moments; black scheme for Focus mode.
- Mascot Blob (`brand/mascot-blob.png`): a blue liquid body with dot arms, black glasses and ^ ^ eyes. The student names it.
- The motion language is liquid: droplets merge and separate.
- Mood: Apple Notes calm. "42 / DON'T PANIC" and mission-control nods, used quietly.
- Students pick a theme hue (8 presets that keep the same lightness) and subject colours.
- No emoji anywhere.

## Evidence on Hand
- The brief is in `brand/BRIEF.txt`. Brand boards are in `brand/`. 16 curated design references are in `brand/references/` (taste education, not templates).
- The sample notes and the 17 quiz questions were checked by the team. There are no real users, testimonials or metrics: don't invent any.

## Product Principles
1. One next action, always obvious. The app's job is to remove "where do I start".
2. Fewer clicks than NotebookLM. Talk or drop, and the result appears where you are.
3. Honest AI: show sources, show which brain answered, label AI-made content, check maths with a calculator.
4. Works offline. Every screen keeps its value without the live AI.
5. Calm surface, game underneath. Revising is Duolingo-style (levels, hearts, XP, rating), but the screens stay quiet and tools stay hidden until needed.

## Accessibility & Inclusion
Laptop first, but phones must not break. WCAG AA contrast. Keyboard reachable (Ctrl K opens Blob). Respect reduced motion. Large-text option is a Level 3 bonus.
