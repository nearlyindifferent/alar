# A38b: 3D maths graphs in the same viewer

Areeb wants the 3D viewer you just built to also draw hard maths in 3D, the way Desmos 3D or GeoGebra 3D do: surfaces, curves, vectors and planes on labelled axes, with lots of detail. Keep working in this worktree, on top of your A38 work. Same rules as A38: flat (no lighting, no shadows, no gradients, no glow), our two colours plus the subject colours, house spring `cubic-bezier(0.2, 1.15, 0.3, 1)`, reduced motion and calm respected, no emoji, no em dashes in UI text, no live AI calls (mock the brain in tests and checks), port 5199, do not commit.

1. **Spec additions** in `src/lib/model3d.ts` (all optional, cleaned by `cleanModel3d`, which must still never throw):
   - `axes`: `true` or `{ "range": [min, max] }`. Draws x, y and z axes with a few ticks and the letters x, y, z, like a maths textbook.
   - `surfaces`: `[{ "z": "x^2 - y^2", "x": [-3, 3], "y": [-3, 3], "color": "blue" }]`, at most 3.
   - `curves`: parametric `[{ "x": "cos(t)", "y": "sin(t)", "z": "t/4", "t": [0, 12.6], "color": "black" }]`, at most 4.
   - `vectors`: `[{ "from": [0,0,0], "to": [2,1,3], "color": "red", "label": "v" }]` drawn as an arrow, at most 8.
   - `points`: `[{ "at": [1,2,0], "label": "P" }]`, at most 20.
2. **A safe expression reader**, `src/lib/mathExpr.ts`: never `eval` or `new Function`. A small parser that knows numbers, the variables x, y, t, `+ - * / ^`, unary minus, brackets, implicit multiplication like `2x` and `3sin(x)`, the functions sin cos tan asin acos atan sqrt abs exp ln log floor, and the constants pi and e. It returns a function, or null for anything it does not understand. Unit tests in `src/lib/mathExpr.test.ts` (good, bad and hostile inputs such as `constructor`, `alert(1)`, very long strings).
3. **Drawing them.** A surface is a fine grid mesh (around 60 by 60) in one flat colour, with every few grid lines drawn in a darker ink on top so its shape reads in 3D without lighting, the way Desmos does. Skip cells that are not finite and clip to the axes range. Curves are smooth tubes or thick lines. It should look precise and detailed, not blocky.
4. **Asking for it.** Add maths asks to `wants3d`: "3D graph", "plot z =", "graph in 3D", "surface", "paraboloid", "saddle", "helix", "plane", "vectors in 3D", "three dimensions". Extend your one prompt paragraph in `src/lib/blob.ts` by one or two sentences that explain the maths fields (still Gemini through the `draw` flag).
5. **Offline examples**, like your molecules: the saddle `z = x^2 - y^2`, the paraboloid `z = x^2 + y^2`, the wave `z = sin(x) cos(y)` and a helix, so the demo works with no AI.
6. **Check it** in Chrome at 1440x900 and 390x844: each example, dragging to rotate, labels readable in light and dark. Save frames to `scratchpad/A38b-*.png`. Run `npx tsc -b` and `npx vitest run --maxWorkers=2`. Write what you did, what you checked and anything you could not do to `scratchpad/A38-result.txt` (add an A38b section).
