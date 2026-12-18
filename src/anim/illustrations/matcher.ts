export const titles = {
  plantCell: 'Plant cell', animalCell: 'Animal cell', heart: 'The heart',
  waterCycle: 'Water cycle', photosynthesis: 'Photosynthesis', atom: 'Atom',
  circuit: 'Simple circuit', forces: 'Forces', states: 'States of matter',
  pythagoras: 'Pythagoras', fraction: 'Fraction pizza', numberLine: 'Number line',
  digestion: 'Digestive system', eye: 'The eye',
}
export type Topic = keyof typeof titles

// Prefer distinctive terms over shared ones such as "cell" or "nucleus".
// Order also breaks ties in cards that compare more than one structure.
const patterns: [Topic, RegExp][] = [
  ['heart', /\b(hearts?|cardiac|ventricles?|atrium|atria|aorta|vena cava|pulmonary (artery|vein))\b/],
  ['eye', /\b(eyes?|retina[l]?|iris|cornea|optic nerve|ciliary muscles?)\b/],
  ['digestion', /\b(digesti(on|ve)|digesting|stomach|[oe]+sophagus|intestines?|duodenum|ileum|peristalsis)\b/],
  ['circuit', /\b(circuits?|light bulbs?|ammeter|voltmeter|electric(al)? current)\b/],
  ['states', /\b(states? of matter|changes? of state|solids?|liquids?|gases|gas particles|melting|freezing|boiling|sublimation)\b/],
  ['waterCycle', /\b(water cycle|hydrolog(ical|ic) cycle|evaporat(es?|ion|ing)|condens(es?|ation|ing)|precipitation|runoff)\b/],
  ['atom', /\b(atoms?|atomic|protons?|neutrons?|electrons?|isotopes?)\b/],
  ['numberLine', /\b(number lines?|negative numbers?|directed numbers?)\b/],
  ['pythagoras', /\b(pythagor(as|ean)|hypotenuse|right angled? triangles?)\b/],
  ['fraction', /\b(fractions?|numerators?|denominators?|equivalent fractions)\b/],
  ['forces', /\b(forces?|friction(al)?|newton'?s? laws?|resultant force|air resistance|gravity)\b/],
  ['plantCell', /\b(plant cells?|cell walls?|vacuoles?|cell sap)\b/],
  ['photosynthesis', /\b(photosynth(esis|etic|esi[sz]e[sd]?)|chlorophyll)\b/],
  ['plantCell', /\bchloroplasts?\b/],
  ['animalCell', /\b(animal cells?|cell (membranes?|structure)|cytoplasm|mitochondri(a|on)|ribosomes?|organelles?)\b/],
]

export function illustrationFor(text: string): Topic | null {
  const words = text.toLowerCase().replace(/[-‐‑–—_*/\s]+/g, ' ')
  return patterns.find(([, pattern]) => pattern.test(words))?.[0] ?? null
}
