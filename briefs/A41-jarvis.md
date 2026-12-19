# A41: Blob becomes Jarvis (he can do everything in Alar, by voice or by typing)

Areeb wants Blob to be "fully like Jarvis": the student says what they want and Blob does it inside Alar, then says what he did. Today the voice call (Gemini Live; token and setup in `server/brain.mjs` `liveToken`, browser side in `src/lib/live.ts`, used by `src/components/BoardCall.tsx` from `src/screens/Draw.tsx`) has one tool, `draw_on_board`. The typed ask bar has a few special cases (`settingsCommand`, `wantsPlan`, `wantsCalendar`, `wantsChapters`, `wants3d`). Give Blob a real set of tools, shared by voice and typing. Deadline is today: finish in about an hour and a half, then stop and report rather than polish.

## Rules
No live AI calls while building (mock `fetch` and the Live WebSocket in tests). Never print or commit keys. Do not commit. Dev server on port 5202 with its own cache (`node_modules/.alar-A41.vite.config.mjs` exists). No emoji, no em dashes in UI text. Removed code goes to `attic/snippets/A41-*.txt`. Another agent (A40) is working on Blob's emotions and drag-and-play in the call: do not touch `src/anim/LiquidBlob.tsx`, `src/anim/callMotion.ts`, the call stage markup in `Draw.tsx`, or the audio `play()` part of `live.ts`; keep your `live.ts` change to the `msg.toolCall` handling.

## Build
1. **One executor**, `src/lib/agent.ts`: `runTool(name, args, ctx)` returns a short plain sentence for Blob to say ("Added Physics homework, due Friday."), never throws, and never deletes anything. Tools (use what already exists in `src/lib/actions.ts`, `calendar.ts`, `plan.ts`, `subjects.ts`, `settingsCommand.ts`, `store.ts`; read them first):
   - `open` a place: My subjects, My work, Profile, a subject by name, Learn for a subject or chapter, the Plan panel, a note or page by title. Navigation goes through window events that `src/screens/Home.tsx` listens for (`alar:open`, `alar:learn`, `alar:plan`, `alar:ask` exist already; add `alar:go` if needed).
   - `add_work`: homework, test, exam or study session with subject, title and a natural due date ("next Friday").
   - `tick_work`: mark a task done by its name.
   - `whats_due` and `how_am_i_doing`: return facts for Blob to speak (what is due in the next 7 days, plan progress, XP, recent marks).
   - `make_plan`: a study plan for a goal (`planByRules` offline, or `proposePlan`), saved with `setPlan`, Plan panel opened.
   - `tick_plan_step`.
   - `start_focus` (minutes) and `stop_focus`, using the focus timer (`src/components/FocusTimer.tsx`; add an event it listens for).
   - `change_setting`: passes the words to `settingsCommand` (dark mode, bigger text, board style, Blob's voice...).
   - `find_in_notes`: searches the student's own notes (`sourcesFor`, `excerpt` in `src/lib/blob.ts`) and returns the best lines.
   - `end_call`.
   - `draw_on_board` stays as it is.
2. **Voice.** Declare these as Gemini Live function declarations next to `DRAW_TOOL` in `brain.mjs` (clear descriptions so the model picks well), update Blob's call instructions in one or two sentences ("you can do things in Alar for the student: use your tools, then say in a few words what you did"), and in `live.ts` route every `functionCalls` entry to `runTool` (keep `draw_on_board` going to `onDraw`). Calls can happen on any board, so tools must work while the board stays open (navigation that leaves the board ends the call politely first).
3. **Typing.** When the student types an action ("add maths homework for Friday", "open my work", "start a 25 minute focus", "what's due this week?") on the board or in the home ask bar, the same tools run. Use the board answer JSON: add an optional `"actions": [{ "name": ..., "args": {...} }]` field explained in ONE short new paragraph of the board prompt in `src/lib/blob.ts` (do not reflow other paragraphs), executed with `runTool`. Also a fast offline path: a small `agentCommand(text)` rule matcher for the commonest phrasings so they work instantly and without AI.
4. **Visible.** Every action Blob takes shows a small pill near the ask bar ("Added Physics homework, Fri" with Undo where undo is possible: added work, ticks, plan). Flat, our colours, house spring `cubic-bezier(0.2, 1.15, 0.3, 1)`.
5. **Safe.** No tool deletes subjects, notes or work. Arguments are validated; unknown tools get "I can't do that yet." Rate-limit nothing new on the server; it only declares tools.

## Check
Unit tests in `src/lib/agent.test.ts` for every tool (fake state), for `agentCommand`, and for the tool-call routing in `live.ts` with a fake WebSocket. Chrome via Playwright at 1440x900 and 390x844 with the brain mocked: typed actions on the board and on the home ask bar, the pills, Undo. Run `npx tsc -b` and `npx vitest run --maxWorkers=2`. Write what you built, what you checked and what you could not do to `scratchpad/A41-result.txt`. Stop the dev server.
