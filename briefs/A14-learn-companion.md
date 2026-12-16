# A14: Blob as the Learn companion

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one.

## What this is

Learn is Alar's game: a chapter is a path of 5 levels; each level is a short reading card and then 3 multiple-choice questions, with stars, XP and Hard mode. It lives in `src/screens/Journey.tsx` (motion in `src/anim/journeyMotion.ts`). To reach it: open http://localhost:5180/?reset, click Begin, Next, type a name in `.onb-name`, Next, "Use the sample student instead", wait 3 seconds, "Start studying", click the Mathematics card, click "Learn" in the left panel, then a unit.

Areeb (Grade 8, the designer) says Learn "feels very plain". Blob is small and does nothing. He wants Blob to be a big, present companion that reacts, using the empty space, with no AI at all for this part.

## Do this

1. **Bigger Blob, with room.** During the questions, Blob sits large beside the question (desktop: its own area next to the card; phone 390x844: above the question, still clearly bigger than now). Use the existing `LiquidBlob` (`src/anim/LiquidBlob.tsx`): our flat blue Blob with glasses, in the student's colour and cosmetics.
2. **Lines from a template, not AI.** Add `src/lib/learnLines.ts`: pre-written lines picked by situation, rotated so they do not repeat back to back. Short, warm, a bit cheeky, for 13 to 16 year olds. Blob shows them in a speech bubble.
   - Before a question: "This one's easy, you got this." / "Take your time." / "Ooh, I like this one."
   - Right answer: "You got it. Next!" / "Too easy for you." / "Yes! Keep going."
   - Wrong answer: "I thought you were better than that." / "Close. Read the why, then go again." / "Hmm, not quite."
   - Streak of 3 right: something proud. Hard question: something that hypes it up.
   - Level passed / failed: a line for each.
   About 5 lines per situation is enough. Keep the existing ElevenLabs cheer (`say(..., 'game')`) where it already is. Do not add more voiced lines: that service is paid per character.
3. **Reading and thinking.** On the reading card, Blob is reading (eyes following the text, or holding a small book). While the student picks an answer, Blob leans in. When the answer locks in, a short "lock-in" beat (a squash and pop, Blob's eyes on the answer), then the right or wrong reaction.
4. **Rain when it goes badly.** After 2 wrong answers in a row, or when the level is clearly failing, a small flat rain cloud forms over Blob's area only. It rains, Blob opens a little umbrella and looks sad, and says a line ("It's raining on me now..."). The next right answer makes the cloud clear and the umbrella fold away. Flat shapes, no shading, consistent with Blob.
5. **Tap Blob.** Tapping or clicking Blob makes it react (a squish or bounce and a random line: "Hey! Focus on the question." / "That tickles."). Keyboard accessible (a button with a label).
6. **Colour fix:** the level-complete confetti uses the subject colour (`accent(sub.color)`); make it Blob's colour, the CSS variable `--accent`.
7. Respect reduced motion: when `prefers-reduced-motion` matches or `document.documentElement.dataset.calm` exists (see `reduced()` in `src/anim/motion.ts`), no rain animation or bouncing. Show the cloud or umbrella still, and the lines still appear.

## Rules

- Blob must stay our flat blue Blob with glasses, the student's colour and cosmetics. No shading or gradients on Blob.
- You may edit `src/screens/Journey.tsx`, `src/anim/journeyMotion.ts`, `src/anim/LiquidBlob.tsx` (for example new moods such as 'sad'; keep every existing use working), and add new files: `src/lib/learnLines.ts`, `src/anim/learn*.ts(x)`, and `src/anim/learn.css` (import it from `Journey.tsx`). The old Learn styles are in `src/index.css`. Do NOT edit that file; override from `learn.css`.
- Another agent (Neon) is editing `src/screens/SubjectPage.tsx`, `src/screens/Home.tsx` and `src/styles/sources.css`. Do NOT touch those, or `src/screens/Draw.tsx`, `src/lib/journey.ts`, `src/lib/blob.ts`, `server/*`.
- No emoji. No new npm dependencies. Do not commit.
- `npx tsc -b` must pass and `npx vitest run` must stay green. Add a small test for `learnLines.ts` (it picks a line for each situation and does not repeat the last one).

## Check and report

Screenshot at 1440x900 and 390x844: a question with the big Blob and a line, a right-answer reaction, a wrong-answer reaction, the rain with the umbrella, and Blob tapped. Finish with the files you changed and the screenshot paths.
