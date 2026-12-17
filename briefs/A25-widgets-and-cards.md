# A25: Widgets and player cards come alive

You are Codex, Alar's animator. Alar is an AI study web app (React 19 + TypeScript + Vite). You own motion. Work only in this git worktree. Areeb (the student who designs Alar) wants the app to feel alive but calm; keep everything minimal and in the house style.

## 1. Widgets on My subjects (most important)

`src/widgets/Widgets.tsx` and `src/widgets/widgets.css` render the "At a glance" row under the subject cards on My subjects: Upcoming exams, This week, Study time, Weak spots, Marks. There is an "Add widget" picker, drag to reorder, and an x to remove.

- **Arrive**: when the page opens, the widgets settle in one after another (short stagger), numbers count up to their value once.
- **Add**: a new widget grows in from where the picker was; the others make room smoothly.
- **Remove**: the widget folds away and the others close the gap (no jump).
- **Drag**: the picked-up widget lifts slightly (scale, not shadow) and the others slide aside as it moves; on drop it settles with a small spring.
- **Live content**: when an exam is a few days away, a tiny calm pulse on its day count; a ticked item in This week strikes through the same way as the task ink in `src/anim/taskInk.ts` (reuse it).
- Blob may peek in once from the side of the row when it is empty ("nothing coming up") and leave. Optional; only if it looks good.

## 2. Player card style switch

On the Profile page (`src/screens/Profile.tsx`, `CardPicker`; styles in `src/anim/card.css`, `data-card` on `.profile-hero`) the student can pick the card's look: Tier, High contrast, Biology, Chemistry, Physics. Animate the switch: the card flips or wipes to the new colour and pattern (fast, under 0.5 s), the pattern lines draw in. The picked swatch gets a small pop.

## Rules

- House style: flat. No shadows, no gradients, no glow. Blob is the blue glasses Blob from `src/anim/LiquidBlob.tsx`; never change its look. Black is the house colour. Panels stay neutral (no blue in widget chrome). No emoji. No sound. No em dashes in any text.
- Fast and calm; respect `prefers-reduced-motion` and `html[data-calm]` (plain fades or nothing).
- Do not change behaviour or data. Keep to these files: `src/widgets/*`, `src/anim/*` (new files fine), and small hooks in `src/screens/Profile.tsx`. Do not touch `src/screens/Draw.tsx`, `src/screens/SubjectPage.tsx`, `src/screens/Home.tsx` or `src/lib/` (other agents are working there).
- `npx tsc -b` and `npx vitest run` must pass.
- Check in a real browser: playwright-core is at C:/Users/Areeb/animation/node_modules (`channel: 'chrome'`). Start your own dev server on port 5193 (`npx vite --port 5193 --strictPort`) and stop it when you finish. Onboarding: open `/?reset`, Begin, Next, Next, type a name in `.onb-name`, Next, Skip for now, Start studying. Profile opens from the Blob in the bottom-right corner (`.corner-blob`). To have exams in the widgets, add work in My work first, e.g. type "Maths exam on the 28th" into its add box.
- Take screenshots mid-motion. Write what you did to `scratchpad/A25-result.txt`, then commit on this branch.
