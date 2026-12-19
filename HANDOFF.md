# Handoff: where Alar stands (19 Dec 2026, afternoon)

Read this first in a new Claude Code session. Project memory (loaded automatically from this folder's memory directory) holds the user's standing preferences; this file holds the current state.

## The project
Alar: AI study web app for the GlenTech Summit I AI Hackathon. Deadline Sat 19 Dec 2026, 23:59 Dhaka. Team ARIS; Areeb (Grade 8) drives UX and decides. Claude leads and builds; Codex (`codex exec -m gpt-6.3-astra`) can take tasks; Neon (agy) is out of quota until about 20 Dec.

## Running it locally
- App: `npx vite --port 5180 --strictPort` (open http://localhost:5180)
- Brain (API): `npm run brain:dev` (port 8791, reads gitignored .env.dev / .env; never print or commit keys)
- Checks: `npx tsc -b` and `npx vitest run --maxWorkers=2` (111 tests pass at commit 800c6e4)
- Screenshot scripts (Playwright, channel chrome) used during the build live in the old session scratchpad; write new ones as needed with playwright-core at C:/Users/Areeb/animation/node_modules/playwright-core. Always mock `**/api/**` so no paid AI is called.

## Public site
- https://alar-six.vercel.app (Vercel project "alar"). Last deployed before: wider My subjects layout, bigger folders, bigger corner Blob, backdrop cells, new sidebar. So it needs ONE deploy.
- Deploy: `GIT_DIR=/nonexistent-git timeout 500 vercel deploy --prod --yes`, then `vercel ls alar` shows Ready. Ask Areeb before each deploy.
- Vercel env has OPENROUTER, NVIDIA, ELEVENLABS, GEMINI keys and ALAR_PITCH_CODE. Voice and paid read-aloud on the public site need the pitch code (typed as `/pitch <code>` in the ask box).

## Done this week (all on master)
Dark mode; board fixes; mic dictation with waveform; voice call on the board with Blob drawing; delete notes with undo; chapter edit; AI chapter sorting without duplicates; At a glance widgets (charts in Blob's colour); drawing fill + step-by-step picture stories; security pass (report: briefs/S1-security-report.md); My subjects spacing (1/12 gutters, 1200px max); bigger corner Blob with hat headroom; faint backdrop cells (src/anim/SubjectsBackdrop.tsx); simplified subject sidebar (src/screens/SubjectPage.tsx, src/styles/sources.css).

## State on 19 Dec (early morning)
Everything below is on master and pushed (last: README for judges). Checks: tsc clean, 162 tests pass, prod build passes.
New since 18 Dec: notes pages (BlockNote), Board style Clean/Sketch, settings by asking Blob, browser Back steps back inside the app, living player card backgrounds (src/anim/cardMotion.tsx CardAmbient), dark-mode Learn colours, phone tab row fix, Codex motion pass A34 (notes arrive written, Send to notes flies, call Blob lands above the ask bar).
Submission folder (outside the repo): Desktop/ARIS submission: ARIS_Info_AIH.pdf (one-page write-up, answer 5 has a [teammate name] placeholder), ARIS_demo_script.md (5-minute video script).
Git history was scanned for keys on 19 Dec: clean.

## State on 19 Dec (afternoon)
All on master and pushed. Checks: tsc clean, 338+ tests pass.
New: voice mode emotions and play (src/anim/callExpressions.ts, callPlay.ts, blobEmotion.ts; dev-only ?fakecall), Blob's 13 tools (src/lib/agent.ts, ActionPills), 3D maths (mathExpr, plot3d, mathScene), pencil hand and stroke-synced pencil sound (boardPencil.ts, sound.ts, CC BY-SA clips credited), label collision fix (src/lib/sketchLabels.ts), 3D models as cards on the board (src/anim/BoardModel.tsx, Excalidraw embeddable with link alar:3d and customData.model3d), ready-made 3D templates (src/lib/templates3d/*, AI only fills numbers), pencil-drafted 3D look (src/anim/pencil3d.ts), levels and level up celebration (src/lib/level.ts, src/anim/LevelUp.tsx; tiers now come from level).
Codex hit its usage limit at 15:20 (back about 19:39). A second Claude account session can take worktree jobs via SendMessage.
PC clock says BST: that is Bangladesh time (UTC+6); deadline is 23:59 on this clock.

## State on 19 Dec (evening, 20:50)
All on master and pushed. Checks: tsc clean, 386 tests pass.
New: ask bar shows a Tab key chip beside the suggestion (tips and questions can't be taken); 3D cards are grouped with their answer and have a lock button (locked turns in place, unlocked moves with the answer by its top bar); make_notes tool so "make a note of everything we discussed" makes a notes page from the board (typed, board AI and voice call); board answers never show [1] citations; T2 templates (heart, leaf, neuron, eye, states of matter and more).
Astra's template audit (A44) runs in ../alar-A44; merge only if small and tests pass, then remove the worktree, branch and node_modules/.alar-A44.vite.config.mjs.
Submission checklist: Desktop/ARIS submission/CHECKLIST.md.

## Still to do (in this order)
1. Ask Areeb: deploy to Vercel (live site is still on 6afd1ba), then check it loads and /api/live without the pitch code returns 403.
2. Ask Areeb: make the GitHub repo public (needed for the form).
3. Fill the teammate's name in answer 5 of the write-up and re-render the PDF (scratchpad topdf.cjs pattern: playwright page.pdf, A4, 2 cm margins).
4. One live AI test on the deployed site (board drawing, handwriting check, a call with the pitch code).
5. Record the demo video from the script; submit the Google Form (forms.gle/tEHQ88nYEkAUZk8C9) before 23:59 Dhaka, 19 Dec.

Dev server note: a worktree that shares node_modules through a junction also shares Vite's dep cache, and two servers rewriting it crash the board with an invalid hook call. Run the main server with its own cache: npx vite --config node_modules/.alar-main.vite.config.mjs --port 5180 --strictPort --bypass-lock (that file sets cacheDir node_modules/.vite-main).

## Design rule added 18 Dec
Two colours only: the page colour (white, or near-black in dark mode) and the exact Blob or subject colour. No tints or color-mix shades.

## Working rules (short; memory has the reasons)
No emoji. No em dashes in UI text. Flat style (no shadows, gradients, glow). Removed code goes to attic/snippets/, never deleted. No OpenRouter image generation. No live AI calls while building. Commits as `git -c user.name=Areeb -c user.email=areeb@users.noreply.local commit`, no AI attribution. Areeb is low on usage: be brief, build the recommendation, describe it plainly.
