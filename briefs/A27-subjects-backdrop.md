# A27: A quiet living backdrop in the empty side space of My subjects

You are in a git worktree of Alar (React 19 + TS + Vite study app). Work only here. Do not commit. Write a short result note to scratchpad/A27-result.txt.

## The ask
On My subjects (src/screens/Subjects.tsx, the home screen), the page content is now centred with wide empty side gutters (1/12 of the screen each side, more on big screens). The student who designs Alar wants that empty space to give the page depth: a few soft round "cells" in the left gutter (and optionally a smaller group on the right, lower down), joined by soft gooey bridges like metaballs, slowly drifting, merging and pulling apart. It should echo Alar's logo (round nodes joined together) and Blob (a round, soft creature). His words: "it shouldn't be that visible, but it should give some more depth".

Do not copy any existing artwork: no letters in the circles, no salmon/pink/grey poster palette, no poster layout. It is Alar's own: Blob's colour, very faint.

## How
- A new component, e.g. src/anim/SubjectsBackdrop.tsx (+ its CSS), mounted once inside .subjects behind everything (position absolute/fixed, z-index below content, pointer-events: none, aria-hidden).
- Shapes: 4 to 6 circles per group, mixed sizes (one big, a few small), metaball joins via an SVG goo filter (feGaussianBlur + feColorMatrix alpha threshold) or an equivalent. The result must read as flat solid shapes: no visible blur, gradients, glow or shadows.
- Colour: Blob's accent (CSS var --accent) mixed very faintly into the page, about 6 to 9 percent in light mode (color-mix(in oklch, var(--accent) 7%, var(--paper))) and a similar faint tint in dark mode (html[data-dark], use --accent-strong or --accent at low strength on --paper). It must never compete with the subject cards or text. Test with Blob blue and Blob red (settings.theme 'red').
- Motion: very slow (a full cycle of 20 to 40 s), smooth, calm; small cells occasionally detach from and rejoin the big one. requestAnimationFrame or CSS/SMIL, whichever is lighter. Pause when the tab is hidden and when the home stage is inert (a Profile or board is open over it). prefers-reduced-motion and html[data-calm]: render a still composition, no motion.
- Placement: inside the gutters only, never under the title, cards or widgets. Hide it entirely when the gutter is too narrow (below about 1100px viewport width) and on phones. Keep clear of the corner Blob (bottom right).
- Cost: it must not hurt scrolling or typing. Keep the filtered area small (only the gutter strips). Check with the Performance panel or by measuring frame times that the page stays smooth.

## Rules
- Flat: no shadows, gradients, glow. No emoji. Never call OpenRouter or any live AI (mock **/api/** with 503 in Playwright).
- Do not change the layout, cards or widgets (another change just set them). Only add the backdrop and the one mount line in Subjects.tsx.
- Removed code goes to attic/snippets/, not deleted.
- Done means: npx tsc -b and npx vitest run --maxWorkers=2 pass; screenshots in scratchpad/ at 1440x900 and 1920x1080, light and dark, Blob blue and red, plus 3 frames a few seconds apart showing the motion. Start your own dev server on port 5192 (npx vite --port 5192 --strictPort) and stop it when done. Playwright-core is at C:/Users/Areeb/animation/node_modules/playwright-core (channel 'chrome').
