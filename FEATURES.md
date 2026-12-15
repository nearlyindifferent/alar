# Alar: every feature

Status key: **Built** = works in the app now. **Lab** = built in the motion lab, not wired into the app yet. **Planned** = agreed, not built yet. **Later** = only if time allows.

## Core idea
- **"What should I study next?"**: a plan made by simple rules. It looks at how soon things are due (tests count extra) and your weakest quiz topics, then fits the time you have today. Every step shows its reason in plain words. **Built**
- **The plan re-sorts itself** when you finish or skip something. **Built**
- **"I don't know how to study" → instant plan + quick session.** A 10-minute "appetizer" starts right away while Alar prepares the "main course" (full notes, quiz, flashcards) in the background. **Planned**

## Blob, the AI Helper (one character: chat + voice + pointer)
- Named by the student at first launch ("Blob" by default). **Planned** (the name already shows everywhere)
- Lives at the top centre as a black capsule and opens into a panel. Ctrl K opens it, Esc closes it. **Built**
- Answers from **your own notes**, with clickable **[1] references** that open the note and highlight the sentence. **Built**
- **Answer styles:** Socratic (question first, then hints, full working on "Show me"), Concise, Friendly, Critique. **Built**
- **Writes maths out line by line** in handwriting on lined paper, with proper formulas. **Built**
- **Check maths:** re-checks an answer with a real calculator, not the AI. **Built**
- **Honest AI label:** every answer shows which brain answered (Live AI / Codex / Offline mode), plus "Blob can make mistakes". **Built**
- **Works without internet or credit:** offline mode still reacts to what you type (plan, hints, quadratic solver, search of your notes). **Built**
- **Voice out:** Blob reads answers aloud (browser voice now, Gemini TTS later). **Built (basic)**
- **Voice in + "call Blob":** talk to Blob while you work on the page, with a mute button. **Planned**
- **Liquid Blob:** moods (idle, listening, thinking, talking, happy), droplets that split and merge, and a thinking orbit while background work runs. **Lab**
- **3D-feel Blob:** light and shadow, head turns toward your pointer, squash and stretch, blinks. **In progress (Codex)**
- **Clicky-style pointing:** Blob flies to the thing it's talking about and points at it. **Later**
- **Blob reads your handwriting** from the Freeform page. **Later**

## Today (home)
- Greeting, ask bar, plan with Start/Focus, time chips (30 min to 2 h), and a "Coming up" list with T-MINUS countdowns. **Built** (two designs to compare; simplifying next)

## My Subjects
- Subject cards with your own colour, next deadline, last quiz score and number of sources. Add, rename and archive subjects. **Planned**
- **Each subject is a notebook (NotebookLM style):** add sources by pasting text or uploading a PDF; YouTube links later. **Planned**
- **Two page modes:** Notes (clean lined page) or Freeform (move things around, draw with a pen). **Planned** (Freeform later)
- **One-click "make a quiz / flashcards / summary" from a source**, run in the background with Blob's thinking animation. **Built (logic), screen Planned**

## My Work
- Homework and tests in one list, sorted by due date, with a subject filter. **Planned**
- **Add in plain English:** "Physics worksheet due Friday" understands the subject, date and type automatically. **Built (logic), screen Planned**
- Tick done / undo, T-MINUS countdowns, overdue in red. **Built on Today**

## My Learning
- **Quick quiz:** 5 multiple-choice questions, instant feedback, and Blob explains wrong answers. **Planned**
- **Hard Mode:** harder questions and a shorter timer (named in the brief). **Planned**
- **Flashcards:** flip, then "Knew it" / "Didn't", with missed cards coming back more often. **Planned**
- **Checked question bank** for the 4 sample subjects (17 questions, checked by us) plus AI-made questions labelled "AI-made". **Built (data)**

## My Progress (Level 2 bonus)
- Tasks done, quiz scores per subject, focus minutes. **Planned**
- **Grade Tracker:** enter marks and see current grade and predicted grade from the trend (O Level bands). **Built (logic), screen Planned**

## Focus mode (named in the brief)
- Like iPad Guided Access: a black screen with only your task, a timer and Blob. Hold 3 seconds to exit; minutes are logged. **Built (basic)**

## Personal touches
- 8 theme colours (pink, green and so on; the whole palette shifts and stays balanced). **Built (logic), picker Planned**
- Subject colours. **Built (data)**
- Archive instead of delete, kept 30 days, with Undo. **Built (logic)**

## Data and trust
- Everything saved in your browser and still there after a refresh. No login. **Built**
- Opens on a sample student; "Reset sample data" button. **Built**
- First-minute guide: name your Blob, then a 3-step intro with a skip button. **Planned**
- Credits list for every library and inspiration (the brief requires it). **Planned**

## Later / stretch
- Teacher or parent view (needs a shared database such as Supabase).
- Charts of study habits.
- Large-text and high-contrast options.
- Animated logo in the app (**Lab** has it).
