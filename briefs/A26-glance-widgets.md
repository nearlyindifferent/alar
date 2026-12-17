# A26: Make the "At a glance" widgets look good

You are in a git worktree of Alar (React 19 + TS + Vite study app for Grade 8 to O Level students). Work only here. Do not commit. Write a short result note to scratchpad/A26-result.txt.

## The ask
The student who designs Alar says the "At a glance" widget area on the My subjects home screen "just sucks" visually. The rest of the screen is meant to stay minimal (subject folders, big title), so the widgets must become good-looking within that minimal style, not louder. Make them look like a polished, calm, premium app (think Apple widgets / Things / Linear): clear hierarchy, one strong number or fact per widget, good spacing and alignment, consistent headers, tidy empty states, nice small charts.

## Files
- src/widgets/Widgets.tsx, src/widgets/widgets.css, src/widgets/widgetMotion.ts (your own earlier motion work: keep it working), src/widgets/widgets.test.ts.
- Do not edit other files except where a widget needs a token. src/styles/dark.css holds dark-mode overrides: widgets must look as good in dark mode (Profile, More options, Dark mode, or set settings.dark = true in localStorage alar.state.v1).

## Rules
- Flat: no drop shadows, no gradients, no glow. Depth from spacing, borders, type and motion only. Black house colour; neutral panels; colour only where it means something (a subject's colour, an exam soon).
- No emoji. Keep every widget's function (add, remove, drag to reorder, tick tasks, exam countdown, study time bars, marks).
- Never call OpenRouter or any live AI.
- Removed code goes to attic/snippets/, not deleted.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; screenshots in scratchpad/ of the widget area in light and dark, desktop 1440x900 and phone 390x844, with real-looking data, before and after. Start your own dev server on port 5191 (npx vite --port 5191 --strictPort) and stop it when done. Playwright-core is at C:/Users/Areeb/animation/node_modules/playwright-core (chromium channel 'chrome'). Mock **/api/** with a 503 so nothing reaches a real AI.
