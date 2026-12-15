# Brief A2: give Blob 3D depth while it stays 2D (Codex, gpt-6.3-astra)

The founder loved your motion lab (A1). Next step: Blob should feel **3D while staying 2D**, the way GrokBot's companion does. Think of a soft, glossy, slightly squishy object with real volume and light, still flat-brand at a glance.

Read `BRAND.md`, `brand/mascot-blob.png`, and your own `src/anim/LiquidBlob.tsx` and `src/anim/lab.tsx` first.

## What to add (inside your existing files)
1. **Volume and light:** a soft inner gradient (lighter top-left, deeper bottom-right, in the same hue as `--accent`), a gentle specular highlight that slides as Blob moves, and a soft contact shadow underneath that shrinks when Blob hops. It must still read as brand blue from a distance. No rainbow, no glassmorphism.
2. **Head turn (2.5D):** Blob looks toward the pointer (or a `lookAt` prop `{x, y}` in -1..1). The glasses and eyes shift and foreshorten slightly (parallax: the face moves more than the body, and the far lens narrows a little), so it feels like a sphere turning, not a sticker sliding.
3. **Squash and stretch with mass:** springs on scaleX/scaleY tied to velocity. Hops squash on landing; talking gives a subtle jelly wobble.
4. **Blinks and micro-life:** random blinks (the ^ ^ eyes close to a line and reopen), small idle drift, and an occasional curious tilt. Never mechanical loops.
5. **Small size must stay crisp:** Blob is also used at about 52 × 34 px inside a black capsule (the top bar of the app). Add a `compact` prop that simplifies detail (fewer droplets, no shadow) so it reads cleanly at that size.
6. Keep all five moods, the droplets and the liquid merging. Keep `prefers-reduced-motion` and pause-when-hidden.

## Also
- In `lab.tsx`, add a "follow pointer" toggle, a compact preview inside a black capsule, and a size slider.
- No new npm packages. SVG, CSS and `requestAnimationFrame` only. Keep 60 fps.
- Only edit `src/anim/*` and `lab.html`. Touch nothing else.
- Run `npx tsc -p tsconfig.app.json --noEmit` before finishing. At the end, list what changed.
