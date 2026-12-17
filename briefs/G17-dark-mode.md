# G17: dark mode

You are working in a git worktree of Alar (an AI study web app; React 19 + TypeScript + Vite). Build one feature. Only touch the files named here.

## The feature

Alar has no dark mode. Add one the student can turn on, that looks as good as the light mode.

- Setting: add `dark?: boolean` to `Settings` in `src/lib/types.ts`. In `src/App.tsx`, next to the `a11y` effect (it sets `document.documentElement.dataset.large/contrast/calm`), set `document.documentElement.dataset.dark` when it is on, and set `color-scheme: dark` then.
- Toggle: in `src/screens/Profile.tsx` `MoreOptions`, add a "Dark mode" toggle in the same style as the other toggles there (one small edit; do not change anything else in Profile).
- All the dark styles go in ONE new file, `src/styles/dark.css`, imported once from `src/App.tsx`. Every rule starts with `html[data-dark]`. First override the tokens in `src/index.css` `:root` (`--paper`, `--paper-2`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--accent-soft`, `--accent-strong`), then fix every place that hard-codes light colours (`#fff`, `white`, `#f7f7f5`, `#ebebe8`, `#e2e2de`, `rgb(0 0 0 / ...)` borders, light backgrounds) by overriding those selectors in dark.css. Search all of `src/**/*.css` and inline styles in `src/**/*.tsx` for hard-coded colours.

## Look

- A soft near-black, not pure black: e.g. page `#121212`, raised panels `#1c1c1c`, lines `#2c2c2c`, text `#f2f2f2`, muted text `#9a9a9a`. Flat like the light mode: no shadows, no gradients, no glow.
- Black is the house colour in light mode (black buttons, selected pills, the Undo bar). In dark mode those become near-white with dark text, so they still stand out.
- Blob stays exactly the same blue glasses Blob. The accent blue must stay readable on dark (lift it a little if needed).
- Colour palettes must look as good as in light mode: subject colours, chapter colours and symbols (`.chapter-colour`, `.chapter-mark`), the player card styles on Profile (they keep their own colours; only the page around them darkens), widgets, the Learn game, the calendar in My work, task tick marks, quiz cards, PDF pill, focus mode, the + menu and plus-menu, the voice call captions (`.call-lines`).
- Boards: the board canvas is Excalidraw; another agent will switch its theme in `Draw.tsx` (do not touch Draw.tsx). You style everything around it: tabs, header, side panel, ask bar, chips, plan-card buttons (`.job-actions`), quiz lock pills, the hand button (`.hand-btn`).
- Check contrast: text on panels at least 4.5:1.

## Do not touch

Any file other than: `src/styles/dark.css` (new), `src/App.tsx` (import + the dataset line), `src/lib/types.ts` (one field), `src/screens/Profile.tsx` (one toggle). Other agents are editing `Draw.tsx`, `SubjectPage.tsx`, `Home.tsx`, `src/lib/voice.ts`, `src/index.css` and the rest.

## Done when

- `npx tsc -b` and `npx vitest run` pass.
- You looked at every main screen in dark mode in a real browser (playwright-core is at C:/Users/Areeb/animation/node_modules, `channel: 'chrome'`; start your own dev server on port 5194 with `npx vite --port 5194 --strictPort` and stop it when done). Onboarding: `/?reset`, Begin, Next, Next, name in `.onb-name`, Next, Skip for now, Start studying. Turn dark mode on with `localStorage` (`alar.state.v1`, `settings.dark = true`) and reload, or via Profile (the Blob in the bottom-right corner, `.corner-blob`). Screens: My subjects with widgets, a subject (side panel, a board with an answer), Learn, My work calendar, Profile, onboarding.
- No emoji, no em dashes. A short report in `scratchpad/G17-result.txt` with screenshot paths, then commit on this branch.
