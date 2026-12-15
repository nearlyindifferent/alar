# A4: Keep the motion, switch the look to our Blob

A3 is approved: the flat style and the sphere-projected face motion are right. Do not change any motion, timing, props or lab toggles.
The only problem: it copied the reference's appearance (black disc, white pill eyes). That reference was only for "flat, no shading, depth from motion". Change the appearance to our mascot: brand/mascot-blob.png.

Our Blob, flat, no shading:
- Body: flat accent blue, `var(--accent)` (default #1737E0), so the 8 themes recolour it. One fill, no gradient, shadow, highlight or rim.
- Two side droplets joined to the body by liquid necks (metaball), as in mascot-blob.png. They keep the A1 liquid behaviour (pull away and reconnect, thinking droplets).
- Face: black rounded-rectangle glasses (two lenses plus a short bridge), black stroke, lens interior shows the body blue.
- Eyes: white rounded "^" happy arcs inside each lens. Blinks flatten the arcs; other moods may change the eye shape, but stay simple.
- The 3D trick from A3 applies to the glasses: the whole glasses-and-eyes group slides across the sphere toward the look direction, the far lens foreshortens, the near lens stays full width. Side droplets can shift slightly opposite for parallax.
- `compact` (52x34 capsule) keeps the same look, simplified as needed.

Rules: only edit src/anim/* and lab.html. Run `npx tsc -p tsconfig.app.json --noEmit` and make it pass. No emoji. Do not commit.
