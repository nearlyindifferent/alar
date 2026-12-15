# A5: Motion for the shell, the folders and the colour picker

You did the logo, the gooey pill and Blob (src/anim/). Same standard here: extremely clean, flat, no shading, no glow, no bounce for its own sake. Motion explains what happened: where a thing came from and where it went. Read BRAND.md and brand/mascot-blob.png first. Look at the running app at http://localhost:5180 (open /?reset, choose "Use sample notes instead", then use the sidebar button top-left, tap Blob, open notes).

Files you may edit: src/screens/Home.tsx, src/screens/BlobSettings.tsx, src/screens/Onboarding.tsx, src/index.css, and src/anim/* (new helpers go in src/anim/). Do not change layout, copy, behaviour, state or props. Do not add dependencies.

## 1. Things pop open from where you tapped
- Sidebar (.sidebar): slides and fades in from the left edge when opened, out when closed (it is currently mounted/unmounted; keep it mounted during the exit). The main card (.stage) eases into its new size, no jump.
- Subject switcher (.sb-pick): grows up out of the .sb-subject button (transform-origin at the button), items stagger in.
- Side-by-side card (.side-card): pops in from the split button's position and settles; closing reverses.
- Note tabs (.tab): a new tab grows in from width 0; a closed tab collapses.
- Blob settings (.bs): Blob grows from its spot on the home (or chat header) into the big Blob on the left (shared-element feel: View Transitions API with a fallback, or FLIP). The options column fades up with a short stagger. Cancel/save reverses: Blob shrinks back home.

## 2. Folders: files go into the folder
- Treat each subject as a folder. When the subject changes in the switcher, the notes list swaps with a short slide (old out, new in), not a cut.
- When a note is added (onboarding: dropped file, pasted text or sample notes), show the file going into its folder: a small file card flies from the drop zone into a folder shape for its subject, the folder lid closes over it, the folder settles. Keep it under ~1.2 s, then move on to the next onboarding step.
- Notes list rows stagger in when a folder opens.

## 3. Colour pick: circular fill
- In Blob settings, tapping a colour tile: a circle of the new colour grows from the tap point and fills the tile, the selection ring draws around it, and the big Blob and accents change colour with the same circular reveal spreading from the tile (clip-path circle; View Transitions API is fine).
- When saved, the app's accent change can use the same circular reveal from the tick button.

## Rules
- transform, opacity and clip-path only; no layout-property animation.
- Durations 160 to 450 ms for UI, ease-out curves (e.g. cubic-bezier(0.2, 0.8, 0.2, 1)); nothing loops except Blob's own idle.
- prefers-reduced-motion: everything becomes an instant swap or a plain fade.
- Must work on a 390 px phone too.
- Run `npx tsc -p tsconfig.app.json --noEmit` and make it pass. Click through the flows above in a browser and check there are no console errors. No emoji. Do not commit.
- Finish with a short list of what you animated and anything you skipped and why.
