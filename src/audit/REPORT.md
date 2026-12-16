# G12 Codebase Audit Report

Audited `c:\Users\Areeb\alar project` across `server/brain.mjs`, `src/lib/*`, `src/screens/*`, `src/components/*`, `src/anim/*` (excluding the Codex-active files `src/anim/learnCompanion.tsx`, `src/anim/learn.css`, `src/anim/learnMotion.ts`, `src/anim/LiquidBlob.tsx`, `src/anim/learnScene.tsx`, `src/anim/learnWeather.tsx`), `src/index.css`, `src/styles/*`, and `package.json`.

Every finding below is backed by runnable proof:
- **Bugs (32):** 41 failing Vitest reproductions across 6 files in `src/audit/` (`npx vitest run src/audit/server.audit.test.ts src/audit/dates-planner.audit.test.ts src/audit/journey-quiz.audit.test.ts src/audit/maths-parsing.audit.test.ts src/audit/state-leaks-anim.audit.test.ts src/audit/css-ui.audit.test.ts`). Zero paid APIs were called.
- **Slop (7):** Side-by-side comparisons plus 4 passing 1,000-input equivalence tests in `src/audit/slop-equivalence.audit.test.ts` and a worktree swap trial in `C:/Users/Areeb/alar-audit` passing `node --check server/brain.mjs`, `npx tsc -b`, `npx vitest run` (13 files, 63/63 tests), and `npx vite build`.
- **Dead code (5):** Exhaustive zero-reference searches across `src/`, `server/`, `index.html`, and `lab.html`, `npx tsc -p tsconfig.app.json --traceResolution`, and a deletion trial in `C:/Users/Areeb/alar-audit` removing 599 lines and shrinking the CSS bundle from `173.74 kB` to `154.47 kB` (`-19.27 kB`, `-11.1%`; gzip `35.63 kB` -> `32.16 kB`) while `npx tsc -b`, `npx vitest run` (63/63), and `npx vite build` all pass.

---

## Findings (most serious first)

### 1. BUG-01: `/api/blob` crashes the Node server on JSON `null` body or `[null]` message
- **Kind:** bug
- **Location:** `server/brain.mjs:256-261`
- **Issue:** Valid JSON `null` or `{"system":"hi","messages":[null]}` passes `JSON.parse` and immediately throws an uncaught `TypeError` inside the async HTTP handler, crashing the shared brain server and knocking all connected students offline.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-01`, `BUG-01b`) spawned `server/brain.mjs` on an ephemeral port and sent both payloads:
  - `POST /api/blob` with `null` exited with code `1`: `TypeError: Cannot read properties of null (reading 'system') at server/brain.mjs:257:19`.
  - `POST /api/blob` with `{"system":"hi","messages":[null]}` exited with code `1`: `TypeError: Cannot read properties of null (reading 'role') at server/brain.mjs:261:23`.
- **Proposed fix:**
```diff
-  if (typeof body.system !== 'string' || !Array.isArray(body.messages)) return send(res, 400, { error: 'need system + messages' })
+  if (!body || typeof body !== 'object' || typeof body.system !== 'string' || !Array.isArray(body.messages)) return send(res, 400, { error: 'need system + messages' })
   if (body.system.length > 60_000) return send(res, 413, { error: 'too large' })
   if (body.image != null && !/^data:image\/(png|jpeg|webp);base64,/.test(body.image)) return send(res, 400, { error: 'bad image' })
   body.messages = body.messages
-    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
+    .filter((m) => m && typeof m === 'object' && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
```

---

### 2. BUG-02: `/api/speak` throws `ERR_HTTP_HEADERS_SENT` if upstream audio fails mid-stream
- **Kind:** bug
- **Location:** `server/brain.mjs:216-218` and `server/brain.mjs:231-233`
- **Issue:** `res.writeHead(200)` runs before `await r.arrayBuffer()`, so a mid-stream network error jumps to the `catch` block and calls `send(res, 503, ...)` on already-sent headers, crashing the server instead of letting the student fall back to browser speech.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-02`) stubbed `fetch` to reject `arrayBuffer()` on `/api/speak`; stderr contained `ERR_HTTP_HEADERS_SENT` and the process crashed.
- **Proposed fix:**
```diff
-          res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
-          return res.end(Buffer.from(await r.arrayBuffer()))
+          const audio = Buffer.from(await r.arrayBuffer())
+          res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
+          return res.end(audio)
```
(Apply the same 3-line ordering at lines 231-232 for the ElevenLabs branch.)

---

### 3. BUG-06: `serveApp` crashes on malformed `%` URLs and caches missing `/assets/*` as 1-year `immutable` HTML
- **Kind:** bug
- **Location:** `server/brain.mjs:186-191`
- **Issue:** `decodeURIComponent` is unguarded (crashing the server on malformed `%` sequences) and missing `/assets/*.js` files fall back to `index.html` while keeping `Cache-Control: public, max-age=31536000, immutable`, poisoning a student's browser cache with HTML at a script URL for a year after a deploy.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-06a`, `BUG-06b`):
  - `GET /assets/does-not-exist-audit.js` returned `200`, `Content-Type: text/html`, `Cache-Control: public, max-age=31536000, immutable`.
  - `GET /%E0%A4%A` crashed `server/brain.mjs` with exit code `1`: `URIError: URI malformed at serveApp (server/brain.mjs:186:15)`.
- **Proposed fix:**
```diff
 function serveApp(req, res) {
-  const url = decodeURIComponent(req.url.split('?')[0])
+  let url
+  try { url = decodeURIComponent(req.url.split('?')[0]) } catch { return send(res, 400, { error: 'bad url' }) }
   let file = path.join(DIST, path.normalize(url).replace(/^([/\\]|\.\.)+/, ''))
-  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
+  const missing = !file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()
+  if (missing && url.startsWith('/assets/')) return send(res, 404, { error: 'not found' })
+  if (missing) file = path.join(DIST, 'index.html')
   const type = TYPES[path.extname(file)] || 'application/octet-stream'
   const gzip = /^(text|application\/(json|wasm))|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')
-  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(gzip ? { 'Content-Encoding': 'gzip' } : {}) })
+  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': !missing && url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(gzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}) })
```

---

### 4. BUG-03: Server request-body reader corrupts split multi-byte UTF-8 maths symbols
- **Kind:** bug
- **Location:** `server/brain.mjs:201-202, 241-242, 253-254`
- **Issue:** Concatenating raw TCP `Buffer` chunks with `raw += c` decodes each chunk independently as UTF-8, corrupting maths operators (`×`, `÷`, `−`, `²`, `√`, `π`) split across packet boundaries into `\uFFFD\uFFFD`.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-03`) ran a seeded simulation over 100 multi-byte maths payloads split mid-character against `server/brain.mjs`: **100/100 failed**; minimal failing input: `"15 ² 2"` echoed as `"15 \uFFFD\uFFFD 2"`.
- **Proposed fix:**
```diff
+async function readJson(req, res, maxBytes) {
+  const chunks = []
+  let bytes = 0
+  try {
+    for await (const c of req) {
+      const buf = Buffer.isBuffer(c) ? c : Buffer.from(c)
+      bytes += buf.length
+      if (bytes > maxBytes) { send(res, 413, { error: 'too large' }); return undefined }
+      chunks.push(buf)
+    }
+    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
+  } catch {
+    send(res, 400, { error: 'bad json' })
+    return undefined
+  }
+}
```

---

### 5. BUG-05: Failed `/api/speak` (`503 voice off`) burns student hourly quota and locks out `/api/blob`
- **Kind:** bug
- **Location:** `server/brain.mjs:198, 200-220`
- **Issue:** `overLimit(req)` counts every `POST` before route dispatch, so failed `/api/speak` retries when voice is disabled consume the hourly question budget and return `429` on genuine `/api/blob` study questions.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-05`) started `server/brain.mjs` with `ALAR_CALLS_PER_HOUR=3` and voice disabled, sent 3 `POST /api/speak` calls (all `503`), and observed the very first `POST /api/blob` rejected with HTTP `429`.
- **Proposed fix:**
```diff
-  if (req.method === 'POST' && overLimit(req)) return send(res, 429, { error: 'Blob is resting: too many questions for now', limit: true })
```
Call `if (overLimit(req)) return send(res, 429, ...)` only after route validation passes and a live provider key/CLI is actually configured to run.

---

### 6. BUG-04: `viaOpenRouter` loses HTTP 429 `limit: true` on non-JSON gateway pages and crashes on empty `choices`/`messages`
- **Kind:** bug
- **Location:** `server/brain.mjs:71-74, 88-93`
- **Issue:** `await r.json()` executes before checking `r.ok`, throwing `SyntaxError` on HTML 429/502 error pages so `limit: true` is lost, while `choices: []` or `image` with `messages: []` throws `TypeError`.
- **Proof:** `src/audit/server.audit.test.ts` (`BUG-04`) returned `429 text/html` from the mocked upstream; `/api/blob` replied `{"error":"Unexpected token '<'...","limit":false}` instead of `limit: true`.
- **Proposed fix:**
```diff
-  if (image) {
+  if (image && messages.length) {
     const last = messages[messages.length - 1]
     messages = [...messages.slice(0, -1), { role: 'user', content: [{ type: 'text', text: last.content }, { type: 'image_url', image_url: { url: image } }] }]
   }
...
-  const j = await r.json()
-  if (!r.ok || !j.choices) {
+  let j = null
+  try { j = await r.json() } catch { /* non-JSON gateway error */ }
+  if (!r.ok || !Array.isArray(j?.choices) || !j.choices.length) {
     const msg = j?.error?.message || `HTTP ${r.status}`
     throw Object.assign(new Error(msg), { limit: r.status === 402 || r.status === 429 })
   }
```

---

### 7. BUG-31: `Work.tsx` `SheetDialog` never attaches its `close` listener, wedging Add/Edit Work after Escape or backdrop dismiss
- **Kind:** bug
- **Location:** `src/screens/Work.tsx:136-195`
- **Issue:** `SheetDialog` returns `null` when `!open` (and mounts closed at both call sites, lines 1232 and 1447), so `useEffect(..., [])` always exits early with `ref.current === null` and never attaches its `close` or Safari backdrop listeners; pressing Escape closes the native `<dialog>` without clearing React state, preventing the sheet from reopening.
- **Proof:** `src/audit/css-ui.audit.test.ts` (`BUG-31`) verified `SheetDialog` combines `if (!open) return null` with `dialog.addEventListener('close', handleClose)` inside a `[]`-dependency `useEffect` (also making `else if (!open && dialog.open)` at line 141 unreachable).
- **Proposed fix:**
```diff
     return () => {
       dialog.removeEventListener('close', handleClose)
     }
-  }, [])
+  }, [open])
```

---

### 8. BUG-23: `store.ts` `load()` accepts partial `{"version":1}` JSON and `accent()` crashes on unknown `ThemeName`
- **Kind:** bug
- **Location:** `src/lib/store.ts:12-22` and `src/lib/theme.ts:15-16`
- **Issue:** A partial or schema-drifted `alar.state.v1` object such as `{"version":1}` passes `load()` with `settings`, `subjects`, `sources`, and `tasks` left `undefined` (crashing app startup), and any unknown theme name crashes `accent()` with `TypeError`.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-23`) seeded `localStorage['alar.state.v1'] = '{"version":1}'` and reloaded `store.ts`: `getState().subjects` was `undefined` (expected array). `accent('unknown-theme' as ThemeName)` threw `TypeError: Cannot read properties of undefined (reading 'chroma')`.
- **Proposed fix:**
```diff
-      if (s.version === 1) {
+      if (s && s.version === 1 && s.settings && Array.isArray(s.subjects) && Array.isArray(s.sources) && Array.isArray(s.tasks)) {
         const cutoff = Date.now() - ARCHIVE_DAYS * 86_400_000
         return {
           ...(s as AppState),
+          questions: Array.isArray(s.questions) ? s.questions : [],
+          attempts: Array.isArray(s.attempts) ? s.attempts : [],
+          marks: Array.isArray(s.marks) ? s.marks : [],
+          focusLog: Array.isArray(s.focusLog) ? s.focusLog : [],
```
```diff
-export const accent = (t: ThemeName, l = 0.48) => `oklch(${l} ${THEMES[t].chroma} ${THEMES[t].hue})`
-export const accentSoft = (t: ThemeName) => `oklch(0.96 ${Math.min(0.04, THEMES[t].chroma)} ${THEMES[t].hue})`
+const pickTheme = (t: ThemeName) => THEMES[t] ?? THEMES.blue
+export const accent = (t: ThemeName, l = 0.48) => `oklch(${l} ${pickTheme(t).chroma} ${pickTheme(t).hue})`
+export const accentSoft = (t: ThemeName) => `oklch(0.96 ${Math.min(0.04, pickTheme(t).chroma)} ${pickTheme(t).hue})`
```

---

### 9. BUG-14: Hard mode repeats the exact same `hardPool[0..2]` questions on every level (1 to 5)
- **Kind:** bug
- **Location:** `src/lib/journey.ts:305-313`
- **Issue:** The hard-mode loop always iterates `hardPool` from index `0` without applying `levelIdx` or `offset`, forcing a student in Hard Mode to answer the exact same three questions on Levels 1, 2, 3, 4, and 5.
- **Proof:** `src/audit/journey-quiz.audit.test.ts` (`BUG-14`) simulated 500 seeded chapters with 4-9 hard questions: **500/500 failed**; minimal failing input: `hardCount: 7, normalCount: 8` produced `level1Ids: ["h-0","h-1","h-2"]` and `level2Ids: ["h-0","h-1","h-2"]`.
- **Proposed fix:**
```diff
       if ((hardMode || levelIdx === LEVEL_COUNT - 1) && hardPool.length > 0) {
-        for (const hq of hardPool) {
+        const hardOffset = (levelIdx * QUESTIONS_PER_LEVEL) % hardPool.length
+        for (let step = 0; step < hardPool.length; step++) {
+          const hq = hardPool[(hardOffset + step) % hardPool.length]
           if (questions.length >= want) break
           if (!usedInLevel.has(hq.id)) {
             questions.push(hq)
```

---

### 10. BUG-15: `chapterSources(..., undefined)` ("All notes") returns empty for subjects whose notes have chapters
- **Kind:** bug
- **Location:** `src/lib/journey.ts:185-187`
- **Issue:** Passing `chapter = undefined` filters `!x.chapter` instead of matching all subject notes, so opening Learn for "All notes" (or clicking Start on a chapterless study session) shows empty placeholder reading cards for every chaptered subject.
- **Proof:** `src/audit/journey-quiz.audit.test.ts` (`BUG-15`): `chapterSources(sampleState(Date.now()), 'phy', undefined)` returned `0` sources out of `1`.
- **Proposed fix:**
```diff
 export function chapterSources(s: AppState, subjectId: string, chapter?: string): Source[] {
-  return s.sources.filter((x) => x.subjectId === subjectId && (chapter ? x.chapter === chapter : !x.chapter))
+  return s.sources.filter((x) => x.subjectId === subjectId && (!chapter || x.chapter === chapter))
 }
```

---

### 11. BUG-16: Brief-note chapters get 0 playable questions across all 5 Learn levels
- **Kind:** bug
- **Location:** `src/lib/journey.ts:252-253`
- **Issue:** `buildQuestionPool` assumes any non-empty source produces 3 cloze questions (`ownCount += QUESTIONS_PER_LEVEL`), suppressing fallback to other subject questions even when `clozeQuiz` returns `[]` for short notes.
- **Proof:** `src/audit/journey-quiz.audit.test.ts` (`BUG-16`): adding a Physics chapter `"Chapter 9: Brief"` with note `"Speed = distance / time."` produced `0` total questions across all 5 levels.
- **Proposed fix:**
```diff
+  const combinedText = sources.map((x) => x.text).join('\n')
+  const clozeTitle = chapter ?? sources[0]?.title ?? ALL_NOTES_LABEL
+  const clozeFromAll = combinedText.trim() ? clozeQuiz(combinedText, subjectId, clozeTitle) : []
+  const clozeFromEach =
+    sources.length > 1
+      ? sources.flatMap((src) => (src.text.trim() ? clozeQuiz(src.text, subjectId, src.title) : []))
+      : []
-  const ownCount = matched.length + (sources.some((x) => x.text.trim()) ? QUESTIONS_PER_LEVEL : 0)
+  const ownCount = matched.length + clozeFromAll.length + clozeFromEach.length
   const orderedExisting = [...sortDifficulty(matched), ...(chapter && ownCount >= QUESTIONS_PER_LEVEL ? [] : sortDifficulty(rest))]
```

---

### 12. BUG-17: Offline board quiz `"answer"` reveals the wrong option letter ~75% of the time, and `clozeQuiz` leaks the answer
- **Kind:** bug
- **Location:** `src/lib/blob.ts:154-157, 229-236`
- **Issue:** `boardRules` calls `clozeQuiz` (which shuffles options via `Math.random()`) again when the student types `"answer"`, announcing a mismatched A/B/C/D letter 3 out of 4 times; additionally `clozeQuiz` uses `new RegExp(key, 'i')` without `\b` or `g`, leaking repeated answers in the prompt and blanking inside longer words.
- **Proof:** `src/audit/journey-quiz.audit.test.ts` (`BUG-17a`, `BUG-17b`):
  - Seeded simulation over 1,000 quiz+reveal pairs: **723/1,000 failed**; minimal failing case printed `C) photosynthesis` in the quiz and revealed `"The answer is A) photosynthesis"` (where `A)` was `"during"`).
  - `clozeQuiz` on `"Photosynthesis happens when plants perform photosynthesis..."` produced `"Fill the gap: _____ happens when plants perform photosynthesis..."`, leaking `"photosynthesis"`.
- **Proposed fix:**
```diff
-    out.push({ id: uid(), subjectId, topic, q: 'Fill the gap: ' + sent.replace(new RegExp(key, 'i'), '_____'), options, answer: options.indexOf(key), why: sent, origin: 'notes' })
+    const blank = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')
+    out.push({ id: uid(), subjectId, topic, q: 'Fill the gap: ' + sent.replace(blank, '_____'), options, answer: options.indexOf(key), why: sent, origin: 'notes' })
```
And in `boardRules` (`blob.ts:234-236`), parse the displayed letter for `quiz.options[quiz.answer]` from the last `Quick question:` block on `board` instead of re-shuffling.

---

### 13. BUG-18: `checkMaths` falsely marks fractional answers wrong, skips `\frac`/negatives/powers, and fails on numbered questions
- **Kind:** bug
- **Location:** `src/lib/check.ts:9, 22-24, 35-36`
- **Issue:** The `x =` regex stops before `/` (testing `x = 1/8` as `x = 1`), the arithmetic filter rejects `)` before `/` or `^` and `-` inside `(...)`, and the equation regex swallows leading numbers/letters (`Q1.`, `max = 5`), causing "Check my working" to falsely fail correct answers or silently miss wrong calculations.
- **Proof:** `src/audit/maths-parsing.audit.test.ts` (`BUG-18a`, `BUG-18b`, `BUG-18c`):
  - Fractional linear equations (`qx - p = 0`, `x = p/q`): **419/419 failed**; minimal failing input: `Solve 8x - 1 = 0`, `x = 1/8` -> `["x = 1: does NOT work (gives 7, not 0)"]`.
  - Wrong `\frac`, negative-operand, and bracketed-power sums: **500/500 missed**; minimal failing input: `"$\\frac{30}{6} = 10$"` -> `[]`.
  - Numbered question `checkMaths('Q1. 2x + 4 = 10', 'x = 3')` -> `[]`; `checkMaths('Solve 2x = 4', 'max = 5 and x = 2')` tested `x = 5` from `"max"`.
- **Proposed fix:**
```diff
-  const eq = question.match(/([-+*/^()\d\sx²−.]+)=([-+*/^()\d\sx²−.]+)/)
-  const xs = [...answer.matchAll(/x\s*=\s*(-?\d+(?:\.\d+)?)/g)].map((m) => +m[1])
+  const eq = question.match(/(?<![A-Za-z0-9.])([-+*/^()\d\sx²−.]+)=([-+*/^()\d\sx²−.]+)/)
+  const xs = [...answer.matchAll(/\bx\s*=\s*(-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?)/g)].map((m) => evaluate(m[1]))
...
-    if (!m || !/\d\s*[-+*/^]\s*\(*\d/.test(norm(m[1])) || /[a-wyz]/i.test(m[1].replace(/\\(times|div|frac|sqrt)/g, ''))) continue
+    const lhs = norm(m[1])
+    if (!m || !/[\d)]\s*[-+*/^]\s*\(*-?\d/.test(lhs) || /[a-wyz]/i.test(m[1].replace(/\\(times|div|d?frac|sqrt)/g, ''))) continue
```

---

### 14. BUG-07: `makePlan` uses raw millisecond `daysLeft`, marking today's 09:00 tasks "overdue" after 9 AM
- **Kind:** bug
- **Location:** `src/lib/planner.ts:18-20, 118-122, 135-138`
- **Issue:** Because default task due time is `09:00`, comparing `(due - now) / DAY <= 0` marks every task due today as `"overdue"` after 9:00 AM and tasks due tomorrow as `"due today"`, directly contradicting `dueLabel()` and `isOverdue()`.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-07`) simulated 1,000 seeded times of day: **618/1,000 failed**; minimal failing input: `now = 2026-12-23T08:52:00.000Z`, `due = 2026-12-23T03:00:00.000Z` (`isOverdue: false`, `dueLabel: "Today"`, `makePlanReason: "Mathematics homework overdue."`).
- **Proposed fix:**
```diff
 function taskScore(t: Task, now: number) {
-  const d = daysLeft(t.due, now)
+  const d = calendarDaysLeft(t.due, now)
   const urgency = d < 0 ? 200 : 100 / (1 + d)
   return urgency * (isAssessmentKind(normalizeTaskKind(t.kind)) ? 1.5 : 1)
 }
...
-    const d = daysLeft(t.due, now)
+    const d = calendarDaysLeft(t.due, now)
     if (d > 14) continue
     const kind = normalizeTaskKind(t.kind)
-    const when = d <= 0 ? 'overdue' : d < 1 ? 'due today' : `due in ${Math.ceil(d)} day${Math.ceil(d) === 1 ? '' : 's'}`
+    const when = d < 0 ? 'overdue' : d === 0 ? 'due today' : `due in ${d} day${d === 1 ? '' : 's'}`
```

---

### 15. BUG-08: Ongoing multi-day tasks are falsely marked `LATE` and "overdue" on Day 2+
- **Kind:** bug
- **Location:** `src/lib/calendar.ts:429-430, 465-466, 540`
- **Issue:** `buildTodayPlan`, `upcomingDeadlines`, and `describeTaskContext` test `task.due` instead of `task.endDue` for overdue status, so multi-day events like `"Half-yearly exam week"` turn red and show `"4 days overdue"` while the student is still in the middle of them.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-08`) simulated 500 seeded multi-day tasks evaluated on interior days: **500/500 failed**; minimal failing input: 5-day exam on day 5 (`parentWeekSummary.workLateOrOverdue: 0`, `todayPlanLate: true`, `todayPlanContext: "Physics half-yearly exam, 4 days overdue"`, `upcomingBadge: "LATE"`).
- **Proposed fix:**
```diff
+const taskEndDay = (t: Task) => {
+  const s = startOfLocalDay(t.due)
+  return t.endDue ? Math.max(s, startOfLocalDay(t.endDue)) : s
+}
```
Use `taskEndDay(t) < todayMs` for `overdue` / `late` in `buildTodayPlan` (`lines 524, 529, 540`), `upcomingDeadlines` (`line 465`), and `describeTaskContext` (`line 429`).

---

### 16. BUG-09: `dayKeyToMs("")` silently returns January 1, 1900 instead of `NaN`
- **Kind:** bug
- **Location:** `src/lib/calendar.ts:45-48`
- **Issue:** Splitting `""` yields `y = 0`, which `new Date(0, 0, 1, 9)` silently maps to `1900-01-01`, so clearing a date input saves a task 126 years overdue instead of failing validation.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-09`): `dayKeyToMs("")` returned `-2208977600000` (`1900-01-01T03:06:40.000Z`) instead of `NaN`.
- **Proposed fix:**
```diff
 export function dayKeyToMs(key: string, hour = 9): number {
+  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return Number.NaN
   const [y, m, d] = key.split('-').map(Number)
-  return new Date(y, (m || 1) - 1, d || 1, hour, 0, 0, 0).getTime()
+  return new Date(y, m - 1, d, hour, 0, 0, 0).getTime()
 }
```

---

### 17. BUG-19: `parseMark` misreads dates containing `/` as fractional grades
- **Kind:** bug
- **Location:** `src/lib/actions.ts:222-231`
- **Issue:** `frac` runs before `pct` and matches any `a/b` anywhere in the string, so dated test entries like `"09/02 Mock 50%"` or `"05/12 Mock 85%"` either get rejected (`450%`) or record the date (`5/12 = 42%`) as the student's grade.
- **Proof:** `src/audit/maths-parsing.audit.test.ts` (`BUG-19`) simulated 500 seeded dated mark inputs (`"DD/MM Mock PP%"`): **498/500 failed**; minimal failing input: `"09/02 Mock 50%"` -> `null` (and `"05/12 Mock 85%"` -> `{ label: "Mock 85%", percent: 42 }`).
- **Proposed fix:**
```diff
 export function parseMark(text: string): { label: string; percent: number } | null {
-  const frac = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
-  const pct = text.match(/(\d+(?:\.\d+)?)\s*%?\s*$/)
-  const m = frac ?? pct
+  const frac = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/)
+  const pct = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*%?\s*$/)
+  const m = frac ?? pct
```

---

### 18. BUG-20: `parseTask` matches subjects inside unrelated words and backdates `"today"` after 9 AM
- **Kind:** bug
- **Location:** `src/lib/actions.ts:84-89`
- **Issue:** `low.includes(x.name.toLowerCase().slice(0, 4))` matches `"comp"` inside `"Compare"` (filing chemistry under Computer Science) and `"art"` inside `"Heart"`, while forcing `due.setHours(9, 0, 0, 0)` puts `"today"` tasks entered in the afternoon into the past.
- **Proof:** `src/audit/maths-parsing.audit.test.ts` (`BUG-20`): `"Compare ionic bonds due Friday"` returned `subjectId: "cs"`, `"Heart diagram due Monday"` returned `subjectId: "art"`, and `"Maths homework today"` at 16:00 returned 09:00 (7 hours earlier).
- **Proposed fix:**
```diff
   const subj =
     (subjectId ? s.subjects.find((x) => x.id === subjectId) : undefined) ??
     s.subjects.find((x) => low.includes(x.name.toLowerCase())) ??
-    s.subjects.find((x) => low.includes(x.name.toLowerCase().slice(0, 4)))
+    s.subjects.find((x) => x.name.length >= 4 && new RegExp(`\\b${escapeRegExp(x.name.toLowerCase().slice(0, 4))}`).test(low))
   let due = parsed?.start.date() ?? new Date(now.getTime() + 7 * 86_400_000)
-  if (!parsed?.start.isCertain('hour')) due.setHours(9, 0, 0, 0)
+  if (!parsed?.start.isCertain('hour')) {
+    due.setHours(9, 0, 0, 0)
+    if (due.getTime() < now.getTime() && due.toDateString() === now.toDateString()) due.setHours(23, 59, 0, 0)
+  }
```

---

### 19. BUG-24: `voice.ts` leaks `URL.createObjectURL` blobs and allows overlapping simultaneous speech
- **Kind:** bug
- **Location:** `src/lib/voice.ts:43-58`
- **Issue:** `say()` never calls `URL.revokeObjectURL` and never stops a prior `Audio` instance, so repeated clicks play multiple voices over each other while permanently leaking Blob URLs in memory.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-24`) called `say()` 5 times and finished playback: `5` `Audio` elements played simultaneously (expected `<= 1`) and `0/5` Blob URLs were revoked.
- **Proposed fix:**
```diff
+let activeStop: (() => void) | null = null
 export function say(...) {
+  activeStop?.()
...
-      const audio = new Audio(URL.createObjectURL(b))
+      const url = URL.createObjectURL(b)
+      const audio = new Audio(url)
+      const cleanup = () => URL.revokeObjectURL(url)
-      audio.onended = () => onEnd()
-      stop = () => { stopped = true; audio.pause() }
+      audio.onended = () => { cleanup(); onEnd() }
+      audio.onerror = () => { cleanup(); !stopped && browser() }
+      stop = () => { stopped = true; audio.pause(); cleanup() }
+      activeStop = stop
```

---

### 20. BUG-25: `sketch.ts` crashes on `null` parts / prototype keys, and `Draw.tsx` `answerElements` emits `NaN` on self-loop edges
- **Kind:** bug
- **Location:** `src/lib/sketch.ts:28-30, 52` and `src/screens/Draw.tsx:134-144`
- **Issue:** `cleanDrawing({ parts: [null] })` throws `TypeError` and `INKS[p.color]` matches `Object.prototype` keys like `'toString'`; meanwhile `answerElements` computes `0 * Infinity = NaN` for any self-loop diagram edge (`from === to`, permitted by `cleanDiagram`), injecting `NaN` geometry into Excalidraw.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-25a`, `BUG-25b`): `cleanDrawing({ parts: [null, ...] })` threw `TypeError: Cannot read properties of null (reading 'color')`, and `answerElements` with `{ from: 'a', to: 'a' }` returned an arrow with `x: NaN`.
- **Proposed fix:**
```diff
   for (const raw of parts.slice(0, MAX_PARTS)) {
+    if (!raw || typeof raw !== 'object') continue
     const p = raw as Record<string, unknown>
-    const color = typeof p.color === 'string' && INKS[p.color] ? p.color : undefined
+    const color = typeof p.color === 'string' && Object.hasOwn(INKS, p.color) ? p.color : undefined
```
```diff
-  const edges = (Array.isArray(x.edges) ? x.edges : []).filter((e) => e && ids.has(e.from) && ids.has(e.to)).slice(0, 12)
+  const edges = (Array.isArray(x.edges) ? x.edges : []).filter((e) => e && e.from !== e.to && ids.has(e.from) && ids.has(e.to)).slice(0, 12)
```

---

### 21. BUG-29: Duplicate `@keyframes ink-in` overwrites the board canvas ink-reveal animation
- **Kind:** bug
- **Location:** `src/index.css:680-684` vs `src/index.css:809-811`
- **Issue:** Two `@keyframes ink-in` blocks exist in `src/index.css`, so the later horizontal slide (`transform: translateX(8px)` for `.ink`) globally replaces the earlier vertical `clip-path` ink reveal intended for `.excalidraw__canvas.static`.
- **Proof:** `src/audit/css-ui.audit.test.ts` (`BUG-29`) parsed `src/index.css` and found `2` conflicting `@keyframes ink-in` declarations (`expected 2 to be 1`).
- **Proposed fix:**
```diff
-.ink { ... animation: ink-in 0.22s ease-out; }
-@keyframes ink-in { from { opacity: 0; transform: translateX(8px); } }
+.ink { ... animation: ink-panel-in 0.22s ease-out; }
+@keyframes ink-panel-in { from { opacity: 0; transform: translateX(8px); } }
```

---

### 22. BUG-30: Global `prefers-reduced-motion` `animation: none !important` prevents `.xp-fly` cleanup and leaks DOM nodes
- **Kind:** bug
- **Location:** `src/index.css:158` vs `src/styles/work.css:2289-2292` (with `src/screens/Work.tsx:1675`)
- **Issue:** `Work.tsx` removes `.xp-fly` badges solely in `onAnimationEnd`, but `src/index.css:158` forces `animation: none !important` under OS Reduced Motion, overriding `work.css:2290`'s `animation-duration: 0.01ms` so `animationend` never fires and DOM nodes accumulate forever.
- **Proof:** `src/audit/css-ui.audit.test.ts` (`BUG-30`) verified `Work.tsx` depends on `onAnimationEnd`, `src/index.css:158` sets `animation: none !important`, and `work.css` lacks `!important` or a fallback cleanup.
- **Proposed fix:**
```diff
-@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
+@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; } }
```

---

### 23. BUG-32: `BlobSettings` "Voice" toggle does not control board speech, and `Home.tsx` never clears `firstAsk`
- **Kind:** bug
- **Location:** `src/screens/BlobSettings.tsx:128-131` vs `src/screens/Draw.tsx:231, 323`; `src/screens/Home.tsx:57, 237, 294-301`
- **Issue:** Turning "Voice — Reads answers out loud" on/off in `BlobSettings` only updates `settings.voice` (which `Draw.tsx` never reads because it uses an isolated `localStorage['alar.voice']` key), and `Home.tsx` never resets `firstAsk` to `null` so switching away from a newly asked board and back re-posts and duplicates the answer.
- **Proof:** `src/audit/css-ui.audit.test.ts` (`BUG-32a`, `BUG-32b`) confirmed `Draw.tsx` has zero reads of `settings.voice` and `Home.tsx` calls `setFirstAsk` only with `{ id, q, spoken, focus }` and never `null`.
- **Proposed fix:** Read/write `settings.voice` via `useAlar`/`setState` in `Draw.tsx`, and pass an `onFirstAskDone={() => setFirstAsk(null)}` callback from `Home.tsx` to `Draw.tsx`.

---

### 24. BUG-21: `parseQuiz`, `askBoard`, `makePicture`, and `rulesReply` fail on whitespace fences, `null`, raw newlines, non-JSON 200, and `0x^2`
- **Kind:** bug
- **Location:** `src/lib/blob.ts:89, 121-123, 200-210, 248-252`
- **Issue:** Stripping markdown fences before `.trim()` drops whitespace-padded AI JSON, `parseQuiz('null')` throws `TypeError`, raw newlines inside `askBoard` JSON throw out of the inner `catch` into offline fallback, `makePicture` rejects on HTML `200` responses, and `0x^2 + 2x + 4 = 0` outputs `NaN`/`-Infinity`.
- **Proof:** `src/audit/maths-parsing.audit.test.ts` (`BUG-21`): `parseQuiz('\n```json\n...\n```\n', ...)` returned `[]` (expected 1 question).
- **Proposed fix:**
```diff
-const stripFences = (s: string) => s.replace(/^```(?:json)?|```$/g, '').trim()
+const stripFences = (s: string) => s.trim().replace(/^```(?:json)?\s*|\s*```$/g, '').trim()
```
Guard `if (!j || typeof j !== 'object') return []` in `parseQuiz`, wrap line 209's `JSON.parse` in `try/catch`, guard `if (a === 0)` in `rulesReply`, and `.catch(() => null)` on `r.json()` in `makePicture`.

---

### 25. BUG-22: `toggleTask` returns wrong `xpDelta`, `logFocus` accepts `NaN`, and `gradeAdvice` checks oldest mark instead of recent trend
- **Kind:** bug
- **Location:** `src/lib/actions.ts:194-196, 241-245, 255-261`
- **Issue:** Unticking a task at 0 XP reports `xpDelta: -20` despite clamping XP at `0`, `logFocus('math', NaN, 25)` permanently corrupts `state.xp` to `NaN`, and `gradeAdvice` compares `last < first`, blaming a recovering subject (`[80, 50, 78]`) while ignoring a crashing one (`[40, 80, 45]`).
- **Proof:** `src/audit/maths-parsing.audit.test.ts` (`BUG-22`): `toggleTask('t5')` at `xp: 0` kept `xp === 0` while returning `xpDelta: -20`.
- **Proposed fix:**
```diff
-    change = { done: nextDone, xpDelta: nextDone ? taskXp(target.kind) : -taskXp(target.kind) }
+    change = { done: nextDone, xpDelta: xp - prevXp }
...
 export function logFocus(subjectId: string, minutes: number, planned: number) {
-  if (minutes < 1) return
+  if (!Number.isFinite(minutes) || minutes < 1 || !Number.isFinite(planned) || planned <= 0) return
```
And in `gradeAdvice`, compare `last` against `ms[ms.length - 2]` (or `predict(ms) < last`).

---

### 26. BUG-10: `formatDueDayLabel` does not normalize `todayMs`, mislabeling today as `"1 day overdue"` after noon
- **Kind:** bug
- **Location:** `src/lib/calendar.ts:400-403`
- **Issue:** Subtracting unnormalized `todayMs` from midnight `dueDay` rounds `-0.5..-0.99` days to `-1`, so afternoon/evening calls label today's tasks as `"1 day overdue"`.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-10`) simulated 1,000 seeded same-day timestamps: **524/1,000 failed**; minimal failing input: `now = Tue Jun 23 2026 21:20:00`, `dueToday = 09:00` -> `"1 day overdue"`.
- **Proposed fix:**
```diff
 export function formatDueDayLabel(dueMs: number, todayMs: number): string {
   const dueDay = startOfLocalDay(dueMs)
-  const days = Math.round((dueDay - todayMs) / DAY_MS)
+  const days = Math.round((dueDay - startOfLocalDay(todayMs)) / DAY_MS)
```

---

### 27. BUG-11: `parentNote` caps overdue count at 5 and `parentFacts` reports all-time completed tasks as `"this week"`
- **Kind:** bug
- **Location:** `src/lib/calendar.ts:811, 823-827` and `src/lib/blob.ts:274`
- **Issue:** `parentNote` slices `upcomingDeadlines` to 5 before counting overdue tasks (showing `"5 items are overdue"` when 7 are overdue), and `parentFacts` labels `parentWeekSummary.workOnTime` (an all-time count) as `"done on time this week"`.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-11a`, `BUG-11b`): with 7 overdue tasks `parentNote` said `"5 items are overdue"` while `parentWeekSummary.workLateOrOverdue === 7`; a task completed 60 days ago appeared as `"1 done on time this week"`.
- **Proposed fix:** Count overdue across all open non-study tasks in `parentNote` (not the 5-item slice), and either filter `workOnTime` by `weekKeys` in `parentWeekSummary` or drop `"this week"` in `parentFacts:274`.

---

### 28. BUG-12: `topicScores` divides by `a.total === 0`, leaking `NaN%` into `makePlan` and `parentFacts`
- **Kind:** bug
- **Location:** `src/lib/planner.ts:113`
- **Issue:** An attempt with `total: 0` produces `pct: NaN`, corrupting `makePlan`'s sort order and showing `"You scored NaN% on Forces"` to students and parents.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-12`): `{ score: 0, total: 0 }` emitted `pct: NaN` in `topicScores`.
- **Proposed fix:**
```diff
   for (const a of s.attempts) {
+    if (!(a.total > 0)) continue
     const k = a.subjectId + '|' + a.topic
```

---

### 29. BUG-13: `buildTodayPlan` routes weak-topic `"Quick quiz"` items to `'subject'` instead of `'learn'`
- **Kind:** bug
- **Location:** `src/lib/calendar.ts:599`
- **Issue:** Weak-topic quiz plan blocks (`b.kind === 'quiz'`) receive `action: 'subject'`, so clicking Start opens the subject notes page instead of the Learn quiz screen.
- **Proof:** `src/audit/dates-planner.audit.test.ts` (`BUG-13`): `buildTodayPlan` returned `action: "subject"` for `{ kind: "quiz", title: "Quick quiz: Forces" }`.
- **Proposed fix:**
```diff
-      action: b.kind === 'revise' && chapter ? 'learn' : 'subject',
+      action: b.kind === 'quiz' || (b.kind === 'revise' && chapter) ? 'learn' : 'subject',
```

---

### 30. BUG-26: `openCitation(1)` opens the wrong source when a subject has empty boards
- **Kind:** bug
- **Location:** `src/components/Rich.tsx:19-23` vs `src/lib/blob.ts:21`
- **Issue:** `systemPrompt` filters out sources with `<= 20` characters before numbering `[1]`, `[2]`, ..., whereas `openCitation` indexes the unfiltered `sourcesFor()` array, so clicking `[1]` opens a blank board instead of the cited note.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-26`): `systemPrompt` labeled `"real-notes"` as `[1]`, while `openCitation(1, 'phy')` dispatched `alar:open` for `"empty-board"`.
- **Proposed fix:**
```diff
 export function openCitation(n: number, subjectId: string | undefined) {
-  const src = sourcesFor(getState(), subjectId)[n - 1]
+  const src = sourcesFor(getState(), subjectId).filter((x) => x.text.trim().length > 20)[n - 1]
```

---

### 31. BUG-27: `emptyState` retains 25 orphaned sample questions, and `profileStats` clamps 100% accuracy to 99% and crashes on missing `levels`
- **Kind:** bug
- **Location:** `src/lib/sample.ts:162-165` and `src/lib/profile.ts:114, 168, 172-180, 210`
- **Issue:** New students created from `emptyState` carry 25 orphaned sample questions for nonexistent subject IDs, while `profileStats` reports `"Quiz accuracy: 99%"` on a perfect `3/3` score and throws `TypeError` if a saved journey lacks `levels`.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-27`): `emptyState(Date.now()).questions.length` was `25` (expected `0`).
- **Proposed fix:**
```diff
-  return { ...s, settings: { ...s.settings, studentName: '', onboarded: false }, subjects: [], sources: [], tasks: [], attempts: [], marks: [], focusLog: [], journeys: {}, xp: 0, rating: 800, questions: s.questions }
+  return { ...s, settings: { ...s.settings, studentName: '', onboarded: false }, subjects: [], sources: [], tasks: [], attempts: [], marks: [], focusLog: [], journeys: {}, xp: 0, rating: 800, questions: [] }
```
In `profile.ts`, use `(j.levels ?? []).reduce(...)` and compute un-clamped `rawAccPct` for `detail: \`Quiz accuracy: ${rawAccPct}%\``.

---

### 32. BUG-28: `spring()` and `fold()` emit `NaN` on zero frequency / zero-height body
- **Kind:** bug
- **Location:** `src/anim/Gooey.tsx:69` and `src/anim/startMotion.ts:100, 112`
- **Issue:** `Math.sin(frequency * dt) / frequency` returns `NaN` when `frequency === 0`, and `fold()` computes `1 - start / distance` (`0 / 0 = NaN`) when folding an empty/collapsed element, passing invalid `{ opacity: NaN }` to Web Animations.
- **Proof:** `src/audit/state-leaks-anim.audit.test.ts` (`BUG-28a`, `BUG-28b`): `spring()(1, 1/60, 1, 0)` returned `NaN`, and `fold()` passed `{ opacity: NaN }` for a 0-height body.
- **Proposed fix:**
```diff
-    const s = Math.sin(frequency * dt) / frequency
+    const s = frequency ? Math.sin(frequency * dt) / frequency : dt
```
```diff
   const distance = body.offsetHeight + parseFloat(getComputedStyle(body).marginTop)
+  if (!(distance > 0)) { if (!open && onFolded && box.isConnected) flushSync(onFolded); return }
```

---

### 33. SLOP-01: Duplicated chapter-prefix stripper (`stripChapterPrefix` vs `shortChapterName`)
- **Kind:** slop
- **Location:** `src/lib/actions.ts:31-33` vs `src/lib/calendar.ts:92-95`
- **Issue:** Two private/exported regex helpers strip `"Chapter N:"` prefixes with slightly drifted punctuation rules (`[:\-–—]?` vs `[:\-–—]`), causing inconsistent chapter matching vs display.
- **Side-by-side:**
  - `src/lib/actions.ts:31-33`: `chapter.replace(/^chapter\s+\d+\s*[:\-–—]?\s*/i, '').trim()`
  - `src/lib/calendar.ts:92-95`: `chapter.replace(/^chapter\s+\d+\s*[:\-–—]\s*/i, '').trim() || chapter.trim()`
- **Proof:** `src/audit/slop-equivalence.audit.test.ts` (`SLOP-01`) passed across 1,000 generated chapter names, and swapping `actions.ts` to call `shortChapterName` in `C:/Users/Areeb/alar-audit` passed `tsc -b`, `vitest run` (63/63), and `vite build`.
- **Proposed fix:** Unify on `shortChapterName` in `src/lib/calendar.ts` (making the separator optional with `[:\-–—]?`) and import it in `src/lib/actions.ts`.

---

### 34. SLOP-02: Duplicated `DAY_MS` and `startOfLocalDay` inside `planner.ts`
- **Kind:** slop
- **Location:** `src/lib/planner.ts:16, 24-25` vs `src/lib/calendar.ts:3, 19-23`
- **Issue:** `planner.ts` already imports from `./calendar` on line 1, yet redeclares `DAY = 86_400_000` and reimplements `startOfLocalDay` inline, encouraging the date-math drift seen in BUG-07.
- **Side-by-side:**
  - `src/lib/planner.ts:24-26`: `const dueDay = new Date(due).setHours(0, 0, 0, 0); const nowDay = new Date(now).setHours(0, 0, 0, 0); return Math.round((dueDay - nowDay) / DAY)`
  - `src/lib/calendar.ts:19-23`: `export function startOfLocalDay(ms: number) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }`
- **Proof:** `src/audit/slop-equivalence.audit.test.ts` (`SLOP-02`) proved identical output across 1,000 seeded timestamp pairs, and swapping `planner.ts` to import `DAY_MS` and `startOfLocalDay` in `C:/Users/Areeb/alar-audit` passed `tsc -b`, `vitest run` (63/63), and `vite build`.
- **Proposed fix:** Import `DAY_MS` and `startOfLocalDay` from `./calendar` in `src/lib/planner.ts` and remove `const DAY`.

---

### 35. SLOP-03: Triplicated `"Revision for the ..."` sentence builder and duplicated `PlusIcon` component
- **Kind:** slop
- **Location:** `src/lib/calendar.ts:422-425, 434` vs `src/screens/Work.tsx:1165` and `src/screens/Work.tsx:1387`; `src/screens/SubjectPage.tsx:20-26` vs `src/screens/Work.tsx:198-204`
- **Issue:** The same definite-article revision subtitle regex is copy-pasted three times across `calendar.ts` and `Work.tsx`, and an identical 7-line `PlusIcon` SVG is duplicated in `SubjectPage.tsx` and `Work.tsx` instead of living in `src/components/icons.tsx`.
- **Proof:** `src/audit/slop-equivalence.audit.test.ts` (`SLOP-03`) proved exact equivalence across 1,000 generated titles and dates, and consolidating both helpers in `C:/Users/Areeb/alar-audit` passed `tsc -b`, `vitest run` (63/63), and `vite build` while trimming `index-*.js` from `508.39 kB` to `507.89 kB`.
- **Proposed fix:** Export `formatRevisionReason` from `src/lib/calendar.ts` and `PlusIcon` from `src/components/icons.tsx`.

---

### 36. SLOP-04: Request-body reading and JSON parsing copy-pasted 3 times in `server/brain.mjs`
- **Kind:** slop
- **Location:** `server/brain.mjs:201-204`, `241-244`, `253-256`
- **Issue:** `/api/speak`, `/api/image`, and `/api/blob` each duplicate the same 4-line `for await (const c of req)` + `JSON.parse` loop, repeating the UTF-8 corruption bug (BUG-03) and size-check boilerplate three times.
- **Proof:** Replacing all three inline loops with one `readJson(req, res, maxBytes)` helper in `C:/Users/Areeb/alar-audit/server/brain.mjs` passed `node --check server/brain.mjs`.
- **Proposed fix:** Extract `async function readJson(req, res, maxBytes)` (shown in BUG-03) and call it in all three `POST` routes.

---

### 37. SLOP-05: Duplicated SVG `GradeChart` across `Profile.tsx` and `Parent.tsx`
- **Kind:** slop
- **Location:** `src/screens/Profile.tsx:1026-1060` vs `src/screens/Parent.tsx:100-146`
- **Issue:** Two ~40-line SVG grade sparklines render the same marks-over-time + dashed prediction chart (with `Parent.tsx:99` explicitly noting it copies `Profile`'s `GradeChart`), already drifting on `Math.max(10, 100 - lo)` safety bounds.
- **Proof:** Side-by-side inspection shows identical band-line, polyline, dashed guess-step, and dot markup parameterized only by `W`/`H` and interactive hover state.
- **Proposed fix:** Extract a shared `src/components/GradeChart.tsx` accepting `compact?: boolean`.

---

### 38. SLOP-06: Redundant, overridden, and impossible CSS rules in `index.css`, `game.css`, and `sources.css`
- **Kind:** slop
- **Location:** `src/index.css:142, 327, 348, 475, 682, 716, 745`; `src/styles/game.css:153-159, 311-331, 335-337, 410-417`; `src/styles/sources.css:370`
- **Issue:** Duplicate rules (`.side-open .tabs` verbatim at `index.css:327` and `340`; `.tab > button:first-child` at `330` and `475`), rules 100% overridden by later stylesheets (`game.css` `.home-shell`/`.home-stage` superseded by `shell.css`; `index.css:682` `.ws-side` animation superseded by `sources.css:21`), a no-op rule (`sources.css:370` repeating `border-color: rgb(0 0 0 / 0.06)`), and impossible selector `.home:has(.bs) .blob-btn` (`BlobSettings` uses `createPortal(..., document.body)`) inflate CSS and obscure which rules actually style the UI.
- **Proof:** Deleted in `C:/Users/Areeb/alar-audit` alongside DEAD-01/DEAD-02; `npx tsc -b`, `npx vitest run` (63/63), and `npx vite build` all passed cleanly.
- **Proposed fix:** Remove the overridden, duplicate, no-op, and impossible rules listed above.

---

### 39. SLOP-07: Contradictory comments and no-op code (`VISION_MODELS`, `theme.ts`, `profile.ts`, `sketch.ts`, `actions.ts`)
- **Kind:** slop
- **Location:** `server/brain.mjs:34-35`, `src/lib/theme.ts:3-12`, `src/lib/profile.ts:150` vs `189, 195`, `src/lib/sketch.ts:123`, `src/lib/actions.ts:206`
- **Issue:** `server/brain.mjs:34` claims `"free Gemma first"` while element `[0]` is paid `OR_MODEL`; `theme.ts:3` claims constant chroma while chroma ranges `0.27..0.03`; `profile.ts:150` documents `STR, WRK` while code emits `STREAK, DONE`; `sketch.ts:123` writes `color === 'black' ? 'black' : color`; and `actions.ts:206` leaves an empty section header.
- **Proof:** `src/audit/slop-equivalence.audit.test.ts` (`SLOP-07`) proved `color === 'black' ? 'black' : color` is an identity function, and removing the no-op ternary and empty comment in `C:/Users/Areeb/alar-audit` passed `tsc -b`, `vitest run` (63/63), and `vite build`.
- **Proposed fix:** Align comments with actual behaviour (or put free Gemma first in `VISION_MODELS`), simplify `sketch.ts:123` to `color`, and delete `actions.ts:206`.

---

### 40. DEAD-01: Dead G3 left-rail and old Profile tier-pip CSS in `src/styles/game.css`
- **Kind:** dead
- **Location:** `src/styles/game.css:153-418, 463-487, 535-547`
- **Issue:** Over half of `game.css` (302 lines) styles the replaced G3 left rail (`.rail*`, `@keyframes rail-xp-pop`) and old profile tier pips (`.profile-tiers`, `.tier-pip*`, `.profile-actions`), adding dead bytes to every student's initial CSS download.
- **Proof:** Zero class references in `src/**/*.ts(x)` and `*.html` (`Home.tsx:199` keeps only `id="rail-profile-btn"` on `.corner-blob`). Deleted in `C:/Users/Areeb/alar-audit`: `tsc -b` (0), `vitest run` (63/63), `vite build` (0).
- **Proposed fix:** Delete lines `153-418`, `463-487`, `535-537`, and `540-547` of `src/styles/game.css`.

---

### 41. DEAD-02: Dead v1/v2 legacy CSS, 14 dead `@keyframes`, and unused selectors in `index.css`, `parent.css`, and `work.css`
- **Kind:** dead
- **Location:** `src/index.css` (~230 lines), `src/styles/parent.css:727-748, 848-850` (`.parent-note-body*`), `src/styles/work.css:426-435` (`.work-start-btn.primary*`)
- **Issue:** Roughly 265 lines of superseded v1/v2 layout classes (`.app`, `.side`, `.logo`, `.nav`, `.main`, `.page`, `.plan`, `.block`, `.pill`, `.panel`, `.today`, `.countdown`, `.opt`, `.bar`, `.focus`, `.stage`, `.sidebar`, `.chat`, `.subj`, `.quiz`, `.work`, `.top-nav`, `label.chip` with undefined `var(--muted)`, `.bs-tile.on.filling`), unused CSS variables (`--rule`, `--rule-ink`, `--margin`), and 14 unreferenced `@keyframes` ship in the production stylesheet.
- **Proof:** Exhaustive scan across all `.ts`/`.tsx`/`.html` files showed 0 references for every deleted selector/keyframe. Deletion trial in `C:/Users/Areeb/alar-audit` (combined with DEAD-01) shrank `dist/assets/index-*.css` from **`173.74 kB` to `154.47 kB` (`-19.27 kB` / `-11.1%`; gzip `35.63 kB` -> `32.16 kB`)** with `tsc -b` (0), `vitest run` (63/63), and `vite build` (0).
- **Proposed fix:** Delete the verified unreferenced CSS blocks in `src/index.css`, `src/styles/parent.css`, and `src/styles/work.css`.

---

### 42. DEAD-03: Unused `devDependency` `@types/katex` in `package.json`
- **Kind:** dead
- **Location:** `package.json:26`
- **Issue:** `katex` `0.19.1` ships its own bundled TypeScript declarations, so stale `@types/katex` (`0.16.8`) is never consulted by TypeScript.
- **Proof:** `npx tsc -p tsconfig.app.json --traceResolution` resolved `katex` directly to `node_modules/katex/types/katex.d.ts@0.19.1`. Deleting `"@types/katex"` from `package.json` in `C:/Users/Areeb/alar-audit` passed `tsc -b` (0), `vitest run` (63/63), and `vite build` (0).
- **Proposed fix:**
```diff
-    "@types/katex": "^0.16.8",
```

---

### 43. DEAD-04: Dead schema fields, `BrainDown` error class, unreachable branches, and unimported exports
- **Kind:** dead
- **Location:** `src/lib/types.ts:9, 17, 74-78, 119`; `src/lib/store.ts:6, 14, 17`; `src/lib/sample.ts:127-130, 155`; `src/lib/subjects.ts:6`; `src/screens/Onboarding.tsx:23`; `src/lib/blob.ts:20, 38-40, 49-53`; `src/anim/workspaceMotion.ts:75-100`; `src/anim/motion.ts:19-25`; `src/screens/Work.tsx:141-143`; `src/screens/SubjectPage.tsx:16-18`; unused `export` keywords on `Gooey` (`Gooey.tsx:93`), `openCitation` (`Rich.tsx:19`), `answerElements` (`Draw.tsx:107`), `accentSoft` (`theme.ts:16`), `matchChapter` (`actions.ts:35`), `BLOB_REVISION_OFFSETS` (`calendar.ts:7`), `QUESTIONS_PER_LEVEL`/`journeyKey`/`emptyLevelProgress`/`emptyJourney`/`chapterSources` (`journey.ts`), `daysLeft`/`calendarDaysLeft` (`planner.ts`)
- **Issue:** `AppState.archive` / `ArchivedItem`, `Subject.mode` (`'freeform'`), `Source.kind` `'youtube'`, `BrainDown`/`e.limit`, `unfold(..., chat = false)`, `stagger(..., arrival = null)`, and `dueIn` have zero live consumers, bloating persisted state and module APIs. (Separately, `nextDueTask` in `planner.ts:38` and `resetToSample` in `store.ts:58` have zero production callers and are only imported by unit tests.)
- **Proof:** Zero external references verified via repo-wide scan; deletion trial in `C:/Users/Areeb/alar-audit` shrank `dist/assets/index-*.js` from `508.81 kB` to `508.39 kB` (`-0.42 kB`) and `Draw-*.js` from `1,114.65 kB` to `1,114.61 kB` while `tsc -b` (0), `vitest run` (63/63), and `vite build` (0) all passed.
- **Proposed fix:** Remove the dead fields/branches/wrapper and drop unused `export` modifiers.

---

### 44. DEAD-05: Unused `GET /api/brain` route in `server/brain.mjs`
- **Kind:** dead
- **Location:** `server/brain.mjs:199`
- **Issue:** `GET /api/brain` is never requested anywhere in the client or scripts and exposes backend provider/model configuration on hosted deployments.
- **Proof:** Repo-wide grep for `/api/brain` found only `server/brain.mjs:199` (0 callers). Deleted in `C:/Users/Areeb/alar-audit` with `node --check server/brain.mjs`, `tsc -b`, `vitest run` (63/63), and `vite build` passing.
- **Proposed fix:**
```diff
-  if (req.method === 'GET' && req.url === '/api/brain') return send(res, 200, { openrouter: !!OR_KEY, codex: USE_CODEX, model: OR_MODEL, voice: !!(EL_KEY || OR_KEY), gameVoice: !!EL_KEY })
```

---

## Summary Table

| Finding | Kind | Proof type | Lines removed or changed |
|---|---|---|---|
| BUG-01: `/api/blob` crashes on `null` body / `[null]` message | bug | Vitest subprocess repro (`server.audit.test.ts`) | ~2 changed |
| BUG-02: `/api/speak` `ERR_HTTP_HEADERS_SENT` crash | bug | Vitest subprocess repro (`server.audit.test.ts`) | ~6 changed |
| BUG-06: `serveApp` `URIError` crash & immutable HTML cache | bug | Vitest subprocess repro (`server.audit.test.ts`) | ~7 changed |
| BUG-03: Split multi-byte UTF-8 body corruption (100/100 failed) | bug | Seeded 100-payload simulation (`server.audit.test.ts`) | ~14 changed |
| BUG-05: Failed `/api/speak` burns student hourly quota | bug | Vitest subprocess repro (`server.audit.test.ts`) | ~4 changed |
| BUG-04: `viaOpenRouter` loses `429` limit flag & crashes on empty | bug | Vitest subprocess repro (`server.audit.test.ts`) | ~6 changed |
| BUG-31: `SheetDialog` `close` listener never attaches (`[]` deps) | bug | Vitest contract repro (`css-ui.audit.test.ts`) | ~1 changed |
| BUG-23: `store.ts` accepts `{"version":1}`; `accent()` throws | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~10 changed |
| BUG-14: Hard mode repeats `hardPool[0..2]` on every level (500/500) | bug | Seeded 500-chapter simulation (`journey-quiz.audit.test.ts`) | ~4 changed |
| BUG-15: `chapterSources(..., undefined)` returns `[]` | bug | Vitest runtime repro (`journey-quiz.audit.test.ts`) | ~1 changed |
| BUG-16: Brief-note chapter yields 0 questions across 5 levels | bug | Vitest runtime repro (`journey-quiz.audit.test.ts`) | ~6 changed |
| BUG-17: Offline quiz wrong letter (723/1,000) & cloze leak | bug | Seeded 1,000-trial simulation (`journey-quiz.audit.test.ts`) | ~8 changed |
| BUG-18: `checkMaths` fails fractions (419/419) & misses sums (500/500) | bug | Seeded 1,000-input simulations (`maths-parsing.audit.test.ts`) | ~6 changed |
| BUG-07: `makePlan` marks today "overdue" after 9 AM (618/1,000) | bug | Seeded 1,000-time simulation (`dates-planner.audit.test.ts`) | ~6 changed |
| BUG-08: Multi-day tasks marked `LATE` on interior days (500/500) | bug | Seeded 500-task simulation (`dates-planner.audit.test.ts`) | ~10 changed |
| BUG-09: `dayKeyToMs("")` silently returns Jan 1, 1900 | bug | Vitest runtime repro (`dates-planner.audit.test.ts`) | ~2 changed |
| BUG-19: `parseMark` misreads dated marks (498/500) | bug | Seeded 500-input simulation (`maths-parsing.audit.test.ts`) | ~3 changed |
| BUG-20: `parseTask` `.slice(0,4)` false matches & past `"today"` | bug | Vitest runtime repro (`maths-parsing.audit.test.ts`) | ~6 changed |
| BUG-24: `voice.ts` leaks object URLs & overlaps audio (5/5) | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~10 changed |
| BUG-25: `sketch.ts` null/prototype crash; `Draw` self-loop `NaN` | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~4 changed |
| BUG-29: Duplicate `@keyframes ink-in` overwrites board reveal | bug | Vitest CSS audit (`css-ui.audit.test.ts`) | ~2 changed |
| BUG-30: Reduced-motion `animation:none !important` leaks `.xp-fly` | bug | Vitest CSS/UI audit (`css-ui.audit.test.ts`) | ~2 changed |
| BUG-32: `BlobSettings` voice disconnected; `firstAsk` never cleared | bug | Vitest UI audit (`css-ui.audit.test.ts`) | ~8 changed |
| BUG-21: Fence-trim order, `null`, raw newlines, non-JSON 200, `0x^2` | bug | Vitest runtime repro (`maths-parsing.audit.test.ts`) | ~12 changed |
| BUG-22: `toggleTask` `xpDelta`, `logFocus` `NaN`, `gradeAdvice` trend | bug | Vitest runtime repro (`maths-parsing.audit.test.ts`) | ~8 changed |
| BUG-10: `formatDueDayLabel` mislabels today after noon (524/1,000) | bug | Seeded 1,000-time simulation (`dates-planner.audit.test.ts`) | ~1 changed |
| BUG-11: `parentNote` caps overdue at 5; `parentFacts` all-time count | bug | Vitest runtime repro (`dates-planner.audit.test.ts`) | ~6 changed |
| BUG-12: `topicScores` divides by 0 -> `NaN%` | bug | Vitest runtime repro (`dates-planner.audit.test.ts`) | ~1 changed |
| BUG-13: `buildTodayPlan` routes `'quiz'` block to `'subject'` | bug | Vitest runtime repro (`dates-planner.audit.test.ts`) | ~1 changed |
| BUG-26: `openCitation(1)` mismatches `systemPrompt` numbering | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~1 changed |
| BUG-27: `emptyState` 25 orphaned questions; `profileStats` 99%/crash | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~6 changed |
| BUG-28: `spring()` and `fold()` emit `NaN` on 0 freq / 0 height | bug | Vitest runtime repro (`state-leaks-anim.audit.test.ts`) | ~3 changed |
| SLOP-01: Duplicated chapter-prefix stripper | slop | 1,000-input equivalence test + worktree swap | -4 lines |
| SLOP-02: Duplicated `DAY_MS` & `startOfLocalDay` in `planner.ts` | slop | 1,000-input equivalence test + worktree swap | -4 lines |
| SLOP-03: Triplicated revision-reason builder & duplicate `PlusIcon` | slop | 1,000-input equivalence test + worktree swap (`-0.50 kB` JS) | -15 lines |
| SLOP-04: Triplicated request-body reader in `server/brain.mjs` | slop | Side-by-side + worktree swap (`node --check`) | ~12 consolidated |
| SLOP-05: Duplicated `GradeChart` in `Profile.tsx` & `Parent.tsx` | slop | Side-by-side comparison | ~35 removable |
| SLOP-06: Redundant/overridden/impossible CSS rules | slop | Cascade proof + worktree deletion trial | ~40 removed |
| SLOP-07: Contradictory comments & no-op ternary (`sketch.ts:123`) | slop | Equivalence test + worktree swap | ~6 changed |
| DEAD-01: Dead G3 left rail & old Profile pip CSS (`game.css`) | dead | 0-ref scan + worktree deletion trial | -302 lines |
| DEAD-02: Dead legacy CSS & 14 `@keyframes` (`index`/`parent`/`work`) | dead | 0-ref scan + worktree deletion trial (`-19.27 kB` CSS) | -265 lines |
| DEAD-03: Unused `@types/katex` devDependency | dead | `tsc --traceResolution` + worktree deletion trial | -1 line |
| DEAD-04: Dead schema fields, `BrainDown`, dead branches & exports | dead | 0-ref scan + worktree deletion trial (`-0.46 kB` JS) | -30 lines |
| DEAD-05: Unused `GET /api/brain` route (`server/brain.mjs:199`) | dead | 0-ref scan + worktree deletion trial | -1 line |
