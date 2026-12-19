# A44: Check every 3D template is right, and make the wrong ones right

Alar's ready-made 3D templates (src/lib/templates3d/*) are meant to be exact: the AI only picks a template and its numbers, and our code builds the model, the labels and the facts. Your job is to be the examiner. Go through every template as an IGCSE Maths, Physics, Chemistry and Biology teacher would, and fix anything a student could learn wrongly from it. Keep working fast: about an hour, then stop and report.

## Rules
Flat, our colours (colors3d), no emoji, no em dashes in text, no live AI calls, removed code to attic/snippets/A44-*.txt, do not commit. Dev server on port 5209 (node_modules/.alar-A44.vite.config.mjs exists). Your files: src/lib/templates3d/* and their tests only. Do not touch src/anim/*, Draw.tsx, blob.ts, model3d.ts.

## Check each template for
- Facts: bond angles and shapes, which atoms bond to which, double and triple bonds, electron shells, proton and neutron counts, field directions (right-hand grip rule, N to S outside a magnet, Fleming's left-hand rule), wave labels (wavelength crest to crest, amplitude from the rest line), organelles per cell type, the heart's chambers and vessels and which carry oxygenated blood, leaf and other tissue layers in the right order, formulas for volume and surface area, the angle between a line and a plane.
- Labels: each label sits on the part it names, uses the IGCSE word, and is not misleading.
- Plain asks: templateRequest maps the obvious student phrasing to the right template (try at least 5 phrasings per template, including spelling variants like sulphur, aluminum), and does not grab asks that are about something else.
- Refusals: impossible or unknown input is refused with a clear reason, never drawn wrongly.

## Output
Fix what is wrong, add a unit test for each fix, and list every check and fix in scratchpad/A44-result.txt (what was wrong, what you changed). Screenshots of anything you changed visually in scratchpad/A44-*.png (Chrome 1440x900, mock /api/** with 503 so the offline templates show). Run npx tsc -b and npx vitest run --maxWorkers=2.
