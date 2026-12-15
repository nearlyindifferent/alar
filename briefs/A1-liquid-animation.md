# Brief A1: liquid motion for Blob, the logo and the app (Codex, gpt-6.3-astra)

You are building the motion system for **Alar**, a calm, Apple-Notes-like study web app (React 19 + TypeScript + Vite, already set up in this folder). Read `BRAND.md` and look at these images first:
- `brand/mascot-blob.png`: Blob, the AI mascot (blue body, two side arms ending in round dots, black glasses, white ^ ^ eyes)
- `brand/logo-mark.png`: the logo mark (a black organic node with 5 arms ending in round dots)
- `brand/brand-board.png`: logo, wordmark and colours

## The idea (from the founder)
Two drops of water that touch **merge** into one, then stretch apart and snap off again (metaballs / gooey liquid). That behaviour is Alar's motion language:
1. **Blob is liquid.** Its arm dots can pull away from the body on a stretching neck, separate into free droplets, drift, then get pulled back and merge with a liquid snap. At rest Blob can become almost a pure circle with the dots absorbed, then grow its arms back out. It must feel alive and natural, never mechanical: springs, easing and small randomness, like GrokBot's expressiveness but calmer.
2. **The logo is liquid too.** The 5-armed node mark: animate arms growing out from the centre as droplets, merging, with a subtle 3D feel (soft highlight, slight depth or parallax on pointer move). Its stillness must still read clearly as the logo.
3. **A reusable gooey effect** that other UI can use: for example, a pill that splits into two droplets, or a card that drips into a button.

## Deliver (ONLY these files; touch nothing else)
- `src/anim/LiquidBlob.tsx`: `export function LiquidBlob({ mood, size, color }: { mood: 'idle'|'listening'|'thinking'|'talking'|'happy'; size?: number; color?: string })`. Default colour `var(--accent)`. Moods:
  - idle: slow breathing, and the arm droplets occasionally detach and re-merge.
  - listening: leans in, faster gentle pulse.
  - thinking: the droplets orbit the body in a circle, merging and separating (this is the "working in the background" look); the eyes become three dots.
  - talking: a squash-and-stretch rhythm.
  - happy: a small hop, with the eyes as ^ ^.
  Keep the glasses and eyes crisp (not blurred by the goo filter): render them above the gooey layer.
- `src/anim/AnimatedLogo.tsx`: `export function AnimatedLogo({ size, play }: { size?: number; play?: 'intro'|'loop'|'still' })`, in black by default (`color` prop optional).
- `src/anim/Gooey.tsx`: a wrapper plus SVG filter (blur + alpha threshold, the classic goo filter, or a better metaball approach) so any children merge like liquid. Include one small example: `GooeyPill` that splits into two droplets on hover.
- `src/anim/lab.tsx` and `lab.html` (project root): a test page that shows all three, with buttons for each mood and each logo mode, on white and on black. Visit `/lab.html` with `npm run dev`.

## Rules
- No new npm packages. Use SVG, CSS and `requestAnimationFrame`. Spring physics by hand is fine.
- Smooth 60 fps; pause animation when the tab is hidden; respect `prefers-reduced-motion` (show a still, nice pose).
- Colours come from the CSS variable `--accent` (default `oklch(0.48 0.27 266)`), with ink `#000` and white.
- No emoji anywhere.
- Before you finish, run `npx tsc -p tsconfig.app.json --noEmit` and make sure it passes for your files.
- At the end, print a short list of the files you made and how to view them.
