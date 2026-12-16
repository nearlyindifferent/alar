# A17: Learn companion, second pass (book, rain, umbrella, sky, smoothness)

You are working in `c:\Users\Areeb\alar project` (React 19 + TypeScript + Vite). The dev server is already running on http://localhost:5180. Do not start another one. To reach Learn: open `/?reset`, click Begin, Next, type any name in `.onb-name`, Next, "Use the sample student instead", wait about 3 seconds, then "Start studying". Open Mathematics, then Learn, then play a level. Answer wrong several times in a row to make it rain.

## What this is

Your A14 work put a big Blob beside the Learn questions: `src/anim/learnCompanion.tsx` (the `Weather` overlay with cloud, rain and umbrella, and `Reaction`), `src/anim/learn.css`, `src/anim/learnMotion.ts`, with Blob drawn by `src/anim/LiquidBlob.tsx` (moods `reading`, `focused`, `sad` and others; the book for `reading` is drawn inside the body group near the end of the file).

Areeb (Grade 8, the designer) tried it. He likes it, and says these parts are not right yet:

1. **The book does not move with Blob.** It sits fixed on the body while Blob breathes, bobs and moves his hands. It should be held: both hands on it, tilting and bobbing with him, following his reading gaze a little, the odd page turn. Any particles (the stars and sparkles from `Reaction`, the tap lines) should also travel with Blob's body, not stay fixed in the overlay.
2. **The rain has no motion.** Today it is 9 short dashes on a CSS loop that barely move. It should really fall: many drops at different speeds and sizes, slanted, continuous, smooth, small splashes where they hit the umbrella or the ground line. Start gently and build up; stop gently.
3. **How the umbrella arrives.** Blob takes his left hand away from his body, a line shoots out of that hand very fast (the shaft), and the line opens into the umbrella canopy at the top. It should feel quick and snappy (about 350 to 500 ms), then settle. When the rain stops, it closes back into a line and pulls into his hand.
4. **Layering.** The umbrella must sit in front of Blob's head and hair (his outfit's hair, hats and so on), not behind it. Today the `Weather` SVG renders before `LiquidBlob`, so Blob paints over it. Fix the order so the canopy overlaps the top of his head while the shaft stays in his hand.
5. **The sky has no depth.** Give the rain scene real depth: at least two or three layers (far clouds that are paler and slower, near clouds darker and faster, far drops smaller and slower, near drops bigger and faster), with a slight parallax when Blob moves. Keep it flat-coloured: depth from size, speed, colour value and overlap, not from gradients, blur or shadows.
6. **Blob's movement is not smooth enough.** Moving between moods (reading, focused, sad, happy) should blend, never snap. Look for jumps when the mood changes or when the rain starts and stops (the `.learn-pose` top and width change is one), and make them continuous.

## Look rules (strict)

- Blob stays the flat Blob in the student's colour (`--accent`) with black glasses. No shading, gradients, glows or shadows. 3D and depth come from motion, size and layering only.
- The cloud, rain and umbrella can keep their own colours, flat.
- Reduced motion (`reduced()` in `src/anim/motion.ts`, which also honours `html[data-calm]`): no falling rain and no umbrella animation. Show a still cloud, a few still drops and the open umbrella, and the still book.
- Keep it cheap: one animation loop (reuse `useMotionFrame` or the existing loop), transform and opacity only, no React re-render per frame, nothing when the tab is hidden. Cap the drop count so a phone stays smooth.
- No new npm dependencies. No emoji. Do not change the 50 lines in `src/lib/learnLines.ts` or Learn's game rules.

## Files

You may edit only: `src/anim/learnCompanion.tsx`, `src/anim/learn.css`, `src/anim/learnMotion.ts`, `src/anim/LiquidBlob.tsx` (only what the book and mood blending need; do not change how the corner Blob or other screens look), and new files in `src/anim/` if you need them. Do not touch anything else. No other agent is running. Do not commit.

## Check and report

- `npx tsc -b` must pass and `npx vitest run` must stay green.
- Save screenshots and a short frame strip to `C:\Users\Areeb\Pictures\alar-A17\` at 1440x900 and 390x844: reading with the book (two frames showing it moving), the umbrella coming out (line, opening, open), heavy rain with depth, the umbrella over Blob's head, and the rain stopping.
- Finish with the files you changed, one line per fix (1 to 6 above), and the screenshot paths.
