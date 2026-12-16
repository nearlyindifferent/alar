# G12: Find bugs, slop and dead code, and prove every finding

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite + Vitest; server in `server/brain.mjs`). The dev server is already running on http://localhost:5180. Do not start another one.

## The job

Audit the whole codebase and find three kinds of problems:

1. **Bugs:** code that gives a wrong result, crashes, leaks (timers, listeners, animation frames, object URLs), races, or breaks on edge cases (empty lists, no network, time zones and dates, very long text, a deleted subject, localStorage full or corrupt).
2. **Slop:** duplicated logic, two helpers doing the same thing, over-built abstractions, leftover comments that lie, CSS rules that can never match, styles overridden everywhere they apply.
3. **Dead code:** exports nobody imports, files nothing reaches, branches that can never run, CSS classes no component uses, unused dependencies in `package.json`.

Use a swarm if you can: split the codebase into areas (for example `src/lib`, `src/screens`, `src/anim`, `src/styles` plus `src/index.css`, `server/`) and audit them in parallel. Then merge, dedupe, and check each other's findings.

## Proof is required (the important part)

Areeb wants mathematical-grade evidence. A finding without proof is not a finding: drop it. Every finding needs one of these.

- **Bug:** a runnable reproduction that fails today. Write it as a Vitest test in `src/audit/` named `<topic>.audit.test.ts` (that folder is yours). It must fail on the current code and clearly show the wrong output against the right one. Where the bug depends on inputs (dates, sizes, orderings), run a simulation or property check over many generated inputs (hundreds or thousands, seeded so it repeats). Report how many inputs failed out of how many, plus one minimal failing input.
- **Dead code:** (a) a search showing zero references, counting dynamic imports, string-built class names and JSX use; and (b) a deletion trial. Make a separate copy with `git worktree add C:/Users/Areeb/alar-audit HEAD`, link `node_modules` into it (for example `cmd /c mklink /J C:\Users\Areeb\alar-audit\node_modules "C:\Users\Areeb\alar project\node_modules"`), delete the code there, and show that `npx tsc -b`, `npx vitest run` and `npx vite build` all still pass. Report the bundle size before and after where it changes.
- **Slop:** show both copies side by side with file and line numbers. Prove the simpler version behaves the same: in the worktree, swap it in and run the same tests, or add a test that runs both versions over generated inputs and shows equal outputs.

## Hard rules

- **Do not edit anything in `src/` except new files in `src/audit/`.** Do not touch `server/`, `package.json`, styles or briefs in the real project. All deletion trials happen in `C:/Users/Areeb/alar-audit`. I (Claude) will apply the fixes after reviewing your proof.
- Codex is editing `src/anim/learnCompanion.tsx`, `src/anim/learn.css`, `src/anim/learnMotion.ts` and `src/anim/LiquidBlob.tsx` right now. You may read them, but expect them to change under you. Do not report findings in those four files.
- Do not call any paid API (OpenRouter, ElevenLabs, gemini-api). Do not print or read `.env`.
- No emoji. Do not commit. When done, remove the worktree with `git worktree remove --force C:/Users/Areeb/alar-audit`.

## Report

Write `src/audit/REPORT.md` with one section per finding, most serious first:

- Kind (bug, slop or dead), file and line.
- One sentence on what is wrong, and why it matters to a student using Alar.
- The proof: the test file and its failing output, the simulation numbers, or the deletion trial results.
- The exact fix you propose, as a small diff.

End with a table: finding, kind, proof type, lines removed or changed. Finish your reply with the report path and the count of findings by kind.
