# Alar | S1 security report

17 December 2026 · Worktree `alar-S1` · Baseline `bd6d90e` · Uncommitted fixes

**Release decision: hold public paid AI and parent sharing.** The worktree closes unauthenticated hosted speech and several other high-risk paths. Two high findings remain open: the public study API has no deployment-wide spending ceiling, and the app can indicate that parent access ended while a shared snapshot is still readable. I found no Alar provider credential in the built app, reachable Git history, or sampled HTTP responses.

## Open findings

| Severity | Finding and evidence | How to verify safely | Smallest fix |
|---|---|---|---|
| **High** | **Public study requests can spend beyond the stated daily cap.** Anyone can use `POST /api/blob`. Text defaults to a paid model, the free-first chain includes paid fallback, and drawing can select Gemini. A single admitted request can try several models. The default 150 requests/IP/hour and 4,000/day are per process. Restarts and independent instances have separate allowances. The same limitation applies to Live token totals. | Inspect `overLimit`, `think` and `liveToken` in `server/brain.mjs`. In the offline test below, the public study request reaches the mock and the second request hits the configured limit. Each fresh handler module starts with empty counters. | For the hackathon, restrict anonymous study requests to an explicitly free model allowlist with no paid fallback, or disable public paid routes until an atomic, shared budget is available. Apply provider hard caps wherever supported. A request counter alone does not cap currency. |
| **High** | **Unlink can discard the only management key after a failed revocation.** `unlinkParent` clears local state after any DELETE outcome, including a network failure or 429. Background sync also clears the key on 403/404. A previously shared snapshot contains student data and may still be readable until its 30-day inactivity expiry. On the function deployment, the backing file and map are instance-local. The server also swallows save failures and can acknowledge deletion while an older file survives. | Read `unlinkParent` and `syncParentLink` in `src/lib/parentLink.ts`, `removeLink` in `src/screens/Profile.tsx`, and `PARENT_STORE`, `saveParentLinks` and the DELETE branch in the brain. Trace a failed DELETE: no server acknowledgement is required before the UI removes the link. The passing parent tests exercise a single writable store. | Retain the management key and show a retry state until the authoritative store confirms revocation. Use shared durable storage for hosted links, and propagate persistence failures. Until then, keep hosted parent sharing disabled or use one durable instance. |
| **Medium** | **Failed pitch guesses have no separate throttle.** Hosted voice rejects a missing or incorrect code before reserving a Live token or charging a speech request against the normal request quota. There is no built-in default pitch password. Its guessability depends on the operator-selected value. | Follow the 403 branches in `liveToken` and `/api/speak`. The regression test covers incorrect and missing values without calling a provider. The supplied demo fixture says nothing about the strength of a deployed code. | Generate a high-entropy demo secret, rotate it after the event, and rate-limit failed nonempty attempts across both endpoints in a shared store. |
| **Medium** | **A link can clear local study data.** Visiting the reset query immediately deletes the primary browser state. A student who opens such a link can lose locally stored notes and progress. The action grants no server privilege. | Inspect the top-level `URLSearchParams` branch in `src/App.tsx`. It runs before the app renders and redirects to the fixed path `/`. | Move reset behind a deliberate confirmation in Settings. |
| **Medium** | **Parent codes are transferable read credentials.** The six characters are cryptographically random over a 31-character alphabet (about 30 bits). Anyone holding an active code can read the snapshot. Lookup throttling and the 500-link ceiling are per instance. Mark labels and task titles can themselves contain sensitive text. | Follow `makeParentCode`, `validateParentSnapshot` and parent GET. Run the parent regression test below to inspect the public/owner boundary using synthetic records. | Use a longer random token in QR links, a short-lived exchange code for manual entry, and shared lookup throttling. |
| **Low** | **Local CLI configuration can override hosted defaults.** Quiz and ordinary Codex settings are independent, and the image CLI can also be explicitly enabled. A prompt instruction asking a local agent to avoid reading files is not a capability boundary. | Inspect `USE_CODEX`, `CODEX_QUIZ`, `IMAGE_CLI` and their spawn sites. They were disabled in both local runs. | Enforce a hosted-mode prohibition on local CLIs if public environments should never invoke them. |
| **Low** | **AI-generated SVG paint accepts broad CSS syntax.** Drawing code rebuilds selected geometry, assigns labels via `textContent`, and omits scripts, handlers and link attributes. It filters resource references in paint with a string pattern. No script execution was observed or demonstrated through this renderer. | Inspect `svgDrawing` in `src/lib/sketch.ts`, particularly the handling of `fill` and `stroke`. | Accept only the paint values the feature needs, such as palette colours, hex colours and `none`. |

## High findings fixed in this worktree

The baseline source is available with `git show bd6d90e:server/brain.mjs`. The verification steps below use benign fixtures, a blocked provider, or a mock. They do not require a production endpoint.

| Finding | Fix | Verification |
|---|---|---|
| **High · Hosted TTS had no pitch gate.** Board speech could reach OpenRouter’s paid fallback, and game speech could reach ElevenLabs. Live also coerced non-string JSON codes before comparison. | Both hosted TTS paths require an exact string before provider work. The tab sends the existing pitch credential; ordinary users retain the existing browser-speech fallback. Live uses the same comparison. Only Live has the separate explicit `ALAR_LIVE_PUBLIC=1` opt-in. | Run the hosted-voices regression. Missing, null, object, array and wrong-case credentials return 403. A correct string reaches the local audio mock. A no-code hosted game speech request also returned 403 over HTTP. |
| **High · Direct hosted requests could supply their own rate-limit identity.** Study/voice and parent limits consumed the first caller-supplied forwarding value. | The standalone server uses the socket peer. The function branch accepts a single valid IP from the platform-specific header and otherwise uses the socket peer. Behind an ordinary reverse proxy, users sharing the proxy can share a bucket. | Run the identity regression with the one-call budget. The second request returns 429 despite a different ordinary forwarding header. Platform header sanitation and traffic distribution remain unverified in production. |
| **High · Overlapping Live mints could exceed one instance’s quota.** The old code incremented only after awaiting a successful provider response. | The server reserves both counters synchronously before minting. An upstream failure consumes that reservation because issuance after a timeout is ambiguous. Token responses use `Cache-Control: no-store`. | The Live grant regression holds two mock mints pending at the configured pitch ceiling. The third receives 429 before either completes. |
| **High · Browser requests with simple media types could initiate paid work.** The server parsed JSON regardless of its declared media type. Withholding CORS response headers alone does not prevent a browser from sending a simple POST. | API POST and PUT require `application/json`. The server sends no cross-origin permission. This protects browser-origin use; directly callable public routes still require budgets. | The media-type regression asserts 415 and zero upstream calls. An OPTIONS request had no allow-origin header. [Browser CORS rules](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) |
| **High · Upstream diagnostics crossed the trust boundary.** The original chat fallback joined provider messages into the public error and logged them. Speech also logged upstream response bodies. A provider could echo sensitive input or credential fragments. No actual Alar key leak was observed. | Chat returns a fixed error plus its quota flag. Chat and speech discard provider error bodies from the affected diagnostic paths. The image input also requires a string before forwarding it as a data URI. | The mock returns a private diagnostic and a 429. The public result is a generic 503 with `limit: true`. The response scanner found no credential or dummy marker. |
| **High · “View original” gave imported active documents the app’s origin.** The old viewer navigated to an object URL using the stored file’s original media type. A student opening an untrusted active document could expose app-origin storage, including a parent management key. | PDF and allowlisted raster images retain their viewers. Text and SVG open as plain text, and other types use a binary download MIME type. Original-file tabs have no opener. This applies to existing IndexedDB records too. | In Chrome, import a harmless HTML file containing a paragraph as a study note and select **View original**. The fixed preview reported `text/plain`, showed the literal paragraph markup and had no opener. |

## Route coverage

| Route | Hosted behavior verified or reviewed |
|---|---|
| `POST /api/blob` | Public. Body cap 4,000,000 bytes, system cap 60,000 characters, last 12 valid messages at 20,000 characters each. Output ceilings are 900 ordinary, 4,000 OCR and 8,000 JSON tokens. The full HTTP-body and system limits returned 413. A remote image URL returned 400. An inline PNG/JPEG/WebP URI shares the body cap. The prefix check does not independently bound decoded pixels. |
| `POST /api/speak` | 8,000-byte body, maximum 1,200 characters for board speech and 200 for ElevenLabs game speech. Shares the study counter. Over-limit body returned 413. No pitch returned 403. |
| `POST /api/live` | 12,000-byte body, 4,000-character context. Over-limit body returned 413. Ordinary hosted use returned 403. Public Live, when explicitly enabled, defaults to three grants/IP/day and 30 total per instance. Pitch grants skip the per-IP daily cap and share a ceiling of 60 at the defaults. |
| `POST /api/image` | Hosted defaults disable the image CLI. The dummy server returned 503 before reading the prompt. If explicitly enabled, the route has a 4,000-byte body limit, a 600-character prompt and a process-local 20-picture daily target. The picture count is checked before reading the body and incremented afterwards; reserve it atomically before enabling this route. |
| `POST /api/parent` | Creates a shareable read code and an owner write/delete key. Default 120 writes/IP/hour, 200 KiB snapshot limit, 500 active entries per instance. An over-limit body returned 413. Unauthenticated creation can exhaust available slots and deny new shares. |
| `GET /api/parent/:code` | Default 30 lookups/IP/15 minutes. Returns an allowlisted snapshot with `no-store`. The normal test confirms that notes and the owner key are absent. |
| `PUT, DELETE /api/parent/:code` | Require the separate 32-byte random owner key. Tests cover wrong and correct keys, a successful single-store deletion and an update across a restart. PUT accepts at most 200 KiB plus 256 bytes, DELETE 4,096 bytes. See the revocation finding above. |

## Secrets, privileges and browser evidence

- **Fine · Credentials.** The filename-only scanner compared all four providers’ configured values from the two designated files, plus a configured pitch code if present. The final 266-file build, the sampled local HTTP bodies/headers, and all 174 reachable Git commits passed exact matching. History scanning covered diffs and underlying reachable objects, including binary contents. Git ignores the env files. The build contained zero external source-map files and zero inline map directives in JS/MJS/CSS.
- **Fine · Dependency signature.** The broader signature scan flagged `dist/assets/prod-CaNotwOT.js`. The installed Excalidraw production chunk has the corresponding Google-format marker alongside Firebase configuration fields. It did not match an Alar secret. The dependency project’s permissions were not tested. [Firebase’s explanation of client API keys](https://firebase.google.com/docs/projects/api-keys)
- **Fine · Static serving.** Direct GETs for `/.env`, `/.env.dev` and `/server/brain.mjs` returned HTTP 200 with bytes identical to `dist/index.html`. A missing asset map returned 404. `serveApp` decodes and normalizes the path before joining it to the build directory; API-prefixed requests go through the API dispatcher. The build had no symlinks or junctions. Dot-segment and encoded traversal handling was reviewed in source; a live traversal campaign was not run.
- **Fine · Admin and local state.** The admin and debug queries returned the same app HTML. `GET /api/admin` returned 404. The server exposes no route that grants admin from a tier preference, local storage, hash, or admin header. The parent fragment selects a client view; its code grants snapshot read access by design. The student browser stores its own data and, once linked, the owner credential. Editing storage cannot manufacture a valid owner key. The demo secret is tab-scoped in session storage. The ordinary onboarding session held only `alar.state.v1` in local storage.
- **Fine · Prompt boundaries and SSRF.** The browser supplies the study system prompt, and Live appends caller context to its coaching instructions. Neither prompt is a secret. Instructions may influence the answer or a board drawing. Hosted provider keys go into server-side HTTP headers, and the hosted model has no filesystem or environment-reading tool. The upstream HTTP destinations are fixed; input image URLs must be inline. Server-side arbitrary URL fetching or an input-controlled redirect was not identified. No external model was queried to test compliance with malicious prompts.
- **Fine · Rendered notes and AI output.** Titles and ordinary reply text use React text rendering. The raw HTML sink in `Rich.tsx` uses KaTeX output without enabling trusted commands. Calendar markup interpolates derived dates and numbers. SVG reconstruction is covered above. The original-file viewer was the separate active-document issue.
- **Fine · Gemini Live token scope.** The local mint request specifies one use, a 60-second window to start a session, and message expiry 20 seconds after the nominal session duration (140 seconds for ordinary mode or 920 for pitch). It fixes the model, audio response, voice, system instructions and transcription settings. Only board mode declares `draw_on_board`; that callback runs in the browser and can cause another metered study request. The returned token is a bearer credential for the constrained Live socket. Someone holding it before use could take that session. Google documents that eligible session resumption can reconnect within expiry. No real token was minted, redeemed or replayed. [Google’s ephemeral-token guide](https://ai.google.dev/gemini-api/docs/ephemeral-tokens)
- **Fine · Chrome.** Playwright used the requested `playwright-core` installation and Chrome channel. It completed onboarding, imported a note, opened Physics and its original-file preview, navigated the tips page, and checked denied Live access. The final run inspected 36 local responses and their headers, with zero unread bodies, zero uncaught page errors and no dummy secret in responses, console or storage. Three external Google Fonts stylesheet requests were blocked. Those blocks and the expected 403 accounted for the four console errors.

## Repeat the checks offline

Run from this worktree. These tests replace provider fetches in memory. The parent tests use temporary stores and ephemeral ports.

```powershell
rtk npm run build
rtk npx tsc -b
rtk npx vitest run --maxWorkers=2
rtk npx vitest run server/brain.security.test.mjs src/lib/parentServer.test.ts --maxWorkers=2
rtk proxy python scratchpad/S1-check-secrets.py dist
rtk proxy python scratchpad/S1-check-secrets.py dist --signatures
rtk proxy python scratchpad/S1-check-secrets.py history --signatures
```

The following PowerShell block starts the dummy server with the repository’s outbound fetch interceptor. The listener override keeps the hosted test on loopback. Stop that foreground process with Ctrl+C after checking it.

```powershell
@'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
Object.assign(process.env, {
  PORT: '8792', VERCEL: '', OPENROUTER_API_KEY: 'dummy-or', NVIDIA_API_KEY: 'dummy-nv',
  ELEVENLABS_API_KEY: 'dummy-el', GEMINI_API_KEY: 'dummy-gm', ALAR_PITCH_CODE: 'test-pitch-123',
  ALAR_OPENROUTER: '1', ALAR_NVIDIA: '1', ALAR_ELEVEN: '1', ALAR_GEMINI: '1',
  ALAR_CODEX: '0', ALAR_CODEX_QUIZ: '0', ALAR_IMAGE_CLI: '0', ALAR_LIVE_PUBLIC: '0',
  AUDIT_FETCH_MODE: 'block', ALAR_PARENT_STORE: path.join(os.tmpdir(), 'alar-s1-' + process.pid + '.json')
})
const listen = http.Server.prototype.listen
http.Server.prototype.listen = function(port, host, ready) {
  if (port !== 8792 || host !== '0.0.0.0') throw new Error('unexpected bind')
  return listen.call(this, port, '127.0.0.1', ready)
}
await import('./src/audit/_mock-fetch.mjs')
await import('./server/brain.mjs')
'@ | rtk proxy node --input-type=module -
```

Observed startup on both runs:

```text
Alar brain on :8792 (openrouter=true, nvidia=true, gemini=true, codex=false, hosted=true)
```

In a second terminal, run `rtk proxy python scratchpad/S1-check-secrets.py http`. The scanner reads only loopback pages and malformed API requests and prints only match locations or `not found`. Use a fresh Chrome profile for the benign original-file preview check. No real keys are needed to start the app; only the comparison script reads the designated env files.

**Final verification.** Build and TypeScript passed. Vitest passed **107 tests across 25 files**, including all three new security regressions. Port 8792 had **zero listeners** after shutdown. No provider transaction, deployment, push, commit or Vercel request was made. Production proxy behavior, actual provider balances and limits, and live Google token enforcement remain unverified.

**Worktree files changed (7):** `server/brain.mjs`, `server/brain.security.test.mjs`, `src/lib/live.ts`, `src/lib/voice.ts`, `src/lib/files.ts`, `scratchpad/S1-check-secrets.py`, `scratchpad/S1-security-report.md`. The build regenerated ignored `dist/` output. The two pre-existing scratchpad text files were left alone.
