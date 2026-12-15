# A3: Blob is flat. Depth comes from motion, not shading.

Correction to A2 (A2 was stopped part-way; src/anim/LiquidBlob.tsx and src/anim/lab.tsx hold its partial edits. Finish from there).

Reference: brand/references/grok-flat-ref.jpg. A flat pure-black disc with two white pill eyes. No shadow, no highlight, no gradient, no rim light, no glint, no ground shadow. It still reads as 3D because the face sits on an imagined sphere:
- When Blob looks toward a direction, the eyes slide across the disc toward it (they can get close to the edge), the far eye foreshortens (narrower), the near eye stays full width. That is the whole 3D trick.
- Squash and stretch on the silhouette, blinks (eyes scaleY to near 0), and gentle idle drift of the gaze keep it alive.

Do:
1. Remove every gradient, shadow ellipse, shine, glint, rim and extra layered circle from LiquidBlob. Body = one flat fill (#000). Eyes = flat white rounded rects. Keep the liquid/metaball droplet behaviour from A1 for the thinking mood, also flat black.
2. Implement the sphere-projected face: eye x-position and width follow lookAt / pointer through a simple projection (x = R*sin(yaw), width scaled by cos of each eye's own angle). Small pitch moves eyes up/down the same way.
3. Keep props: mood, size, lookAt, compact (52x34 capsule version). Keep lab toggles.
4. Respect prefers-reduced-motion.

Rules: only edit src/anim/* and lab.html. Run `npx tsc -p tsconfig.app.json --noEmit` and make it pass. No emoji. Do not commit.
