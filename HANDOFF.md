# Handoff: where Alar stands (18 Dec 2026)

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

## Still to do (in this order)
1. Done 18 Dec: G19 built directly (Use sample subjects on the notes step of onboarding, src/lib/sampleStudent.ts; Learn starts empty with Start learning, src/lib/learnNotes.ts). Remove the unused ../alar-G19 worktree.
2. **Deploy** once (ask first), then check the live site loads and `/api/live` without the pitch code returns 403.
3. Ask Areeb to try on the live site: a plant diagram, a fraction step story, a graph, voice with the pitch code.
4. Optional: the corner Blob overlaps the bottom-right widget on 1366 and 1440 screens; offer extra right margin.
5. Later: backup video and pitch.

## Design rule added 18 Dec
Two colours only: the page colour (white, or near-black in dark mode) and the exact Blob or subject colour. No tints or color-mix shades.

## Working rules (short; memory has the reasons)
No emoji. No em dashes in UI text. Flat style (no shadows, gradients, glow). Removed code goes to attic/snippets/, never deleted. No OpenRouter image generation. No live AI calls while building. Commits as `git -c user.name=Areeb -c user.email=areeb@users.noreply.local commit`, no AI attribution. Areeb is low on usage: be brief, build the recommendation, describe it plainly.
