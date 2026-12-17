# S1: Final security check of Alar (attack it, then report)

Alar is a study web app going public at a hackathon. Frontend: React + Vite. Backend: server/brain.mjs (one Node file; on Vercel it runs as api/). It holds API keys for OpenRouter, NVIDIA, ElevenLabs and Gemini in .env / .env.dev (gitignored). Your job: act as an attacker and find anything that leaks keys, spends our money, or gives someone powers they should not have. Be thorough and forceful, but do NOT spend real money and do NOT touch production.

## Set up a safe target (required)
1. `npm run build`
2. Run the brain in hosted mode (it then also serves dist/ like production) with DUMMY keys so nothing real is called:
   `PORT=8792 OPENROUTER_API_KEY=dummy-or NVIDIA_API_KEY=dummy-nv ELEVENLABS_API_KEY=dummy-el GEMINI_API_KEY=dummy-gm ALAR_PITCH_CODE=test-pitch-123 ALAR_CODEX=0 node server/brain.mjs`
   Process env overrides .env, so these dummies win. Confirm the startup line. Attack http://127.0.0.1:8792. Stop it when done.
3. Never print, copy or write the real values from .env or .env.dev anywhere. You may check whether a real key string appears somewhere it should not (e.g. in dist/ or git history) by matching it in a script that prints only "FOUND in <file>" or "not found".
4. Do not touch ports 8787, 8791 or 5180 (other people's servers). Do not deploy, push or contact vercel.

## Try at least
- Secrets: real or dummy key strings in dist/ JS, source maps, HTML, the /api responses, error messages, response headers; .env files served over HTTP (/.env, /.env.dev, /server/brain.mjs, /api/../.env, encoded traversal); git history (`git log -p --all` for key-like strings); anything in localStorage the client should not hold.
- Admin / hidden powers: does any URL, query (?admin, ?debug, ?reset, #parent...), localStorage edit, or header give extra powers on the SERVER? Client-side-only toggles that only change the user's own browser are fine; say so. The pitch code: can it be guessed, brute-forced (rate limit?), leaked in a response, bypassed (missing header, wrong type, array, case)?
- Money: every /api route (read brain.mjs for the list). Can someone call them without limit, make huge requests (body size, very long prompts, huge images), loop, or reach the paid voice (/api/live) or TTS without the pitch code in hosted mode? Are per-IP limits real when spoofing X-Forwarded-For?
- Injection and abuse: prompt injection that makes the server leak its system prompt or keys, SSRF (any route that fetches a URL), path traversal, CORS (can another site call our API from a browser?), XSS through AI replies or note titles rendered in the UI (check dangerouslySetInnerHTML, SVG from AI in src/lib/sketch.ts), open redirects.
- Browser: open the app in Playwright (playwright-core at C:/Users/Areeb/animation/node_modules/playwright-core, channel 'chrome'), watch the console and network tab while using the app, look for keys, tokens or internal errors in responses. The Gemini voice token from /api/live is meant to be short-lived and locked: check what it allows.

## Output
- scratchpad/S1-security-report.md: each finding with severity (critical / high / medium / low / fine), exact reproduction (command or steps), and the smallest fix.
- You MAY fix critical and high findings in this worktree with small, clear changes (no new dependencies), plus a test where it fits. Do not commit. List every file you changed. Leave medium/low as recommendations.
- npx tsc -b and npx vitest run --maxWorkers=2 must pass if you changed code.
- Never run a request that would succeed against a real paid API.
