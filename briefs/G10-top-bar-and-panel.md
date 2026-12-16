# G10: A top bar on the start page, Blob in the corner, and a calmer subject panel

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. To reach the app: open http://localhost:5180/?reset, click Begin, Next, type a name in `.onb-name`, Next, "Use the sample student instead", wait 3 seconds, "Start studying".

Areeb (Grade 8) designs Alar. His feedback, in his words where it matters:

## 1. Start page: a top bar instead of the left sidebar

Today the start page has a left sidebar with the alar logo, "My subjects", "My work", and "Profile 50" at the bottom (`src/screens/Home.tsx`). "There's only 2 features, my subjects and my work. So on the top, those pills, there will be 2 options."

- Remove the left sidebar on the start page. Put a slim top bar instead: the alar logo on the left (`AnimatedLogo` + "alar", as now), and in the centre one pill-shaped switcher with two options, **My subjects** and **My work**, each with its icon. The active one is filled. On narrow screens the labels may hide and only icons show (with `aria-label`s).
- The page content gets the full width under the bar.
- **Blob in the bottom-right corner** of the start page: "our Blob should be somewhere, because there's very empty space. The most down spot here." Use `LiquidBlob` (flat blue Blob with glasses, student's colour and cosmetics), a good size (about 72 to 96px), with the small XP/rating badge that the Profile button shows now. Clicking Blob opens the Profile. Make that open feel smooth (for example the profile grows out from Blob's corner). The Profile screen itself does not change.
- Keep the first-minute tips, onboarding, the parent view route and everything else working.

## 2. Inside a subject: chapters you can fold, a panel you can hide, a panel with colour

The left panel (`Sources` in `src/screens/SubjectPage.tsx`, styles in `src/styles/sources.css`, both from your last task G9) is good. Now:

- **Fold chapters like projects in ChatGPT or Claude.** Clicking a chapter's name folds or unfolds its notes, with a small chevron. The chapter that holds the open note stays open. "When you can minimize other stuff if you want to, it looks very good... the sensation as if we are focusing on one thing." Remember which chapters are folded (per subject, in localStorage is fine).
- **Hiding the panel must be obvious.** There is a round hamburger button at the top right of the panel today. Make it a clear "hide panel" control (a panel icon like NotebookLM's, with a tooltip "Hide panel"), and when hidden, a matching "Show panel" button stays at the top left of the board. Smooth.
- **Colour:** "the background is just matching with the other background. Can we connect a slight blue, or red, according to your Blob?" Tint the panel's background very lightly with Blob's colour (`--accent`, e.g. `color-mix(in oklch, var(--accent) 6%, #f4f4f2)`), so it reads as its own space against the grey page and the white board. Check it stays calm and readable for every Blob colour in Customise (blue, orange, green, purple, pink and the rest), and in High contrast (`html[data-contrast]`).

## Rules

- You may edit `src/screens/Home.tsx`, `src/screens/SubjectPage.tsx`, `src/styles/sources.css`, and a new `src/styles/shell.css` (import it from `Home.tsx`). Old styles live in `src/index.css`; do NOT edit it, override from your files.
- Another Neon run is editing `src/screens/Work.tsx`, `src/styles/work.css` and `src/lib/calendar.ts`. Codex is editing `src/screens/Journey.tsx` and `src/anim/*`. Do NOT touch those, or `src/screens/Draw.tsx`, `src/screens/Profile.tsx`, `src/lib/*`, `server/*`. Using `LiquidBlob` and `AnimatedLogo` is fine; do not edit them.
- Blob stays flat: no shading or gradients on Blob. No emoji. No new npm dependencies. Respect reduced motion (`reduced()` in `src/anim/motion.ts`, and `html[data-calm]`). Do not commit.
- `npx tsc -b` must pass and `npx vitest run` must stay green.

## Check and report

Screenshots at 1440x900 and 390x844: the start page with the top bar and Blob in the corner; My work selected; the profile opening from Blob; a subject with one chapter folded; the panel hidden; the panel with two different Blob colours. Finish with the files you changed and the screenshot paths.
