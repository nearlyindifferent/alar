import { describe, expect, it } from 'vitest'
import { illustrationFor, type Topic } from './matcher'

describe('reading card illustration', () => {
  const cases: [string, Topic | null][] = [
    ['The **cell wall** contains cellulose.', 'plantCell'],
    ['Chloroplasts', 'plantCell'], ['Vacuole', 'plantCell'],
    ['Animal and plant cells both have a nucleus and cytoplasm.', 'plantCell'],
    ['Animal cells contain mitochondria.', 'animalCell'],
    ['Blood flows from the atrium into a ventricle.', 'heart'],
    ['Left VENTRICLE', 'heart'], ['The atria fill.', 'heart'],
    ['Evaporation', 'waterCycle'], ['Condensation', 'waterCycle'],
    ['Photosynthesis occurs in chloroplasts.', 'photosynthesis'],
    ['An atom has electrons around its nucleus.', 'atom'],
    ['A cell powers the circuit.', 'circuit'],
    ['Friction opposes motion.', 'forces'],
    ['States of matter include solids, liquids and gases.', 'states'],
    ['A right‑angled triangle', 'pythagoras'], ['Equal denominators', 'fraction'],
    ['Place the fractions on a number line.', 'numberLine'],
    ['Food passes down the oesophagus.', 'digestion'],
    ['The optic nerve carries impulses.', 'eye'],
    ['Matrix cells and spreadsheet columns.', null],
    ['Reinforcement and fractional distillation.', null], ['', null],
  ]
  it.each(cases)('%s', (text, expected) => expect(illustrationFor(text)).toBe(expected))
})
