# G13: A better parent view, and linking a parent with a QR code or a code

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite + Vitest; small Node server in `server/brain.mjs`). The dev server is already running on http://localhost:5180 (it proxies `/api` to the brain on 127.0.0.1:8791). Do not start another dev server. To reach the app as a student: open `/?reset`, click Begin, Next, type any name in `.onb-name`, Next, "Use the sample student instead", wait about 3 seconds, then "Start studying". The parent view is at `/#parent` (also Profile, then Parent view, Open).

Read `BRAND.md` first. Design philosophy: calm like Apple Notes, lots of white, black is the house colour for chrome and active states, Blob is the only thing in the accent colour, flat (no gradients or shadows on Blob), no emoji, short plain copy. Simple beats clever.

## Part 1: the parent view (`src/screens/Parent.tsx`, `src/styles/parent.css`)

Areeb (Grade 8, the designer) says the parent view is mediocre and over-built. Make it **simple**. His words: "Make the entire interface white... make it simple. We don't need to do that much. Parents do not care."

- **All white.** One plain white page, like the rest of Alar. No tinted panels, no grey or blue card backgrounds, no boxes inside boxes. Separate sections with space and a thin line at most.
- **Blob is live and interactive**, the same Blob as everywhere else. Use `LiquidBlob` (`src/anim/LiquidBlob.tsx`) at a good size with `followPointer`, so he looks at the cursor and moves when he talks (mood `thinking` while waiting, `talking` or `happy` when an answer arrives). **No white box, card or circle behind him.** Nothing around Blob at all.
- **Keep:**
  - the Ask Blob chat (`askAboutStudent` in `src/lib/blob.ts`), plain: Blob, his messages as plain text, the idea chips and one input;
  - the line "Blob answers from what is in Alar. AI can make mistakes.";
  - hours studied;
  - the sample-data notice.
- **Add, small and simple:**
  - the alar logo (`AnimatedLogo`) with the word alar at the top left;
  - plain number dates, `14/12/2026 – 20/12/2026`, everywhere on the page;
  - a compact read-only month calendar with deadlines and study sessions (reuse `src/lib/calendar.ts`);
  - an Improvements line or two per subject: first mark, latest mark, and the change, for example `Physics 71% to 64% (down 7)`, plus focus hours this week against last week.
- **Cut** everything else: extra stat cards, big charts, decorative panels. Fewer words.
- **Order:** logo bar; student name and dates; Blob and the chat; This week (hours studied, work on time); Improvements; Calendar.

## Part 2: link a parent with a QR code or a short code

Today the parent view only works on the student's own device. Make it work on the parent's phone.

**How it should work**
- At the end of the Profile (`src/screens/Profile.tsx`, near "Parent view"), add **Link a parent**. It shows:
  - a QR code to scan with a phone camera;
  - a short code that is easy to read out, for example `K7M-4QX`;
  - the address to type it at.
- **On the parent's side:**
  - scanning opens Alar straight on that student's parent view;
  - opening Alar and choosing "I'm a parent" (a small link on the first onboarding screen) lets them type the code instead.
- **What is shared:** a snapshot of what the parent view needs (student name, subjects, marks, deadlines, focus sessions, quiz topic scores, Blob's name and colour). Never note text, sources or boards.
- The student's app keeps the snapshot up to date: re-upload a few seconds after state changes while linked.
- **Unlink:** the student can unlink, which deletes the snapshot on the server.

**Server (`server/brain.mjs`)**
- Add the endpoints:
  - `POST /api/parent` (body: snapshot), which returns `{ code, key }`;
  - `PUT /api/parent/:code` (needs the `key`), which updates the snapshot;
  - `DELETE /api/parent/:code` (needs the `key`);
  - `GET /api/parent/:code`, which returns the snapshot.
- **Code format:** 6 characters from an unambiguous alphabet (no 0/O, 1/I/L), shown as `XXX-XXX`, made with `crypto.randomInt`. The key is a 32-byte random hex string. Compare keys with `crypto.timingSafeEqual`.
- **Storage:** in memory, plus a JSON file in `server/data/parent-links.json` so a restart keeps links. Add `server/data/` to `.gitignore`.
- **Limits:**
  - snapshot at most 200 KB;
  - at most 500 links in total;
  - links expire after 30 days without an update.
- **Abuse:** GET by code is rate limited per IP (reuse the existing `overLimit`, or a stricter limiter, so codes cannot be guessed by brute force). Validate everything; never trust the body's shape.

**Parent chat on the parent's phone:** `askAboutStudent` takes an `AppState`. Build the snapshot so it can stand in for the `AppState` parts that `parentFacts`, `parentWeekSummary` and the parent view read. The parent's phone then runs the same code against the snapshot. Do not change what the student sees.

**QR code:** generate it in the browser. A tiny, well-known, zero-dependency library such as `qrcode-generator` (MIT) is allowed; add nothing else. Render it as SVG in black on white.

**Tests:** add Vitest tests for the snapshot builder (it never contains note text), the code format and alphabet, and the date formatting. Add one Node test or script for the server endpoints (create, get, update with the wrong key fails, delete) that runs against a server on a spare port, not 8791.

## Rules

- You may edit: `src/screens/Parent.tsx`, `src/styles/parent.css`, `src/screens/Profile.tsx` (only the Link a parent block near Parent view, and its styles), `src/screens/Onboarding.tsx` (only the small "I'm a parent" link), `src/lib/parent*.ts` (new files are fine), `src/lib/blob.ts` (only if `askAboutStudent` needs a small change to accept the snapshot), `src/App.tsx` or wherever `#parent` is routed (only the routing for `#parent=CODE`), `server/brain.mjs`, `.gitignore`, `package.json` and the lockfile (only for the QR library).
- **Do not touch** these; Codex will be editing them:
  - `src/screens/Home.tsx`, `src/screens/BlobSettings.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Draw.tsx`;
  - `src/index.css`;
  - any other file in `src/styles/`;
  - anything in `src/anim/`.

  If `#parent` routing lives in `src/screens/Home.tsx`, add your route in `src/App.tsx` (or the top-level component) instead, and report it.
- **Also do not touch:** `src/audit/` and `attic/`. Claude is fixing bugs in `src/lib/calendar.ts`, `planner.ts`, `actions.ts`, `journey.ts`, `check.ts`, `store.ts`, `theme.ts`, `voice.ts`, `sample.ts`, `profile.ts` and `src/screens/Work.tsx` right now: read them, never edit them.
- Do not call paid APIs (OpenRouter, ElevenLabs, gemini-api). Do not read or print `.env`. Do not restart the brain on 8791; Claude will. Run your own copy on another port to test the endpoints, for example `PORT=8799`. Note that `PORT` also turns on hosted mode, so check what that changes.
- No emoji. Do not commit.
- `npx tsc -b`, `npx vitest run` and `npx vite build` must pass.

## Report

Save screenshots to `C:\Users\Areeb\Pictures\alar-G13\` at 1440x900 and 390x844:
- the new parent view, top to bottom;
- the Link a parent block with the QR code;
- the parent view opened from a code on a phone-sized window.

Finish with the files you changed, the endpoints, the security choices in one line each, and the screenshot paths.
