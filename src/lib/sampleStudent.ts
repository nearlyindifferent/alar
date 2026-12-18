import { libraryFor, libraryPdf } from './library'
import type { AppState, Settings, Source, Subject, Understanding } from './types'

const DAY = 86_400_000

// Each sample subject's six notes, two to a chapter, in teaching order.
const CHAPTERS: Record<string, string[]> = {
  Mathematics: ['Algebra', 'Geometry', 'Vectors and probability'],
  Physics: ['Forces and energy', 'Electricity and magnetism', 'Waves and the atom'],
  Chemistry: ['Atoms and amounts', 'Reactions', 'Electrolysis and organic'],
  Biology: ['Cells and enzymes', 'Plants and energy', 'Transport and genetics'],
}
const CHAPTER_OF: Record<string, number> = {
  'Quadratic equations': 0, 'Simultaneous equations': 0, 'Trigonometry and Pythagoras': 1, 'Circle theorems': 1, Vectors: 2, 'Probability and tree diagrams': 2,
  'Forces and motion': 0, 'Energy, work and power': 0, 'Electricity: current, voltage and resistance': 1, 'Electromagnetism and transformers': 1, 'Waves, reflection, refraction and optics': 2, 'Nuclear physics and radioactivity': 2,
  'The mole and calculations': 0, 'Atomic structure and bonding': 0, 'Acids, bases and salts': 1, 'Rates of reaction and reversible reactions': 1, Electrolysis: 2, 'Organic chemistry: alkanes, alkenes, alcohols and carboxylic acids': 2,
  'Cells and movement in and out of cells': 0, 'Enzymes and digestion': 0, Photosynthesis: 1, 'Respiration and gas exchange': 1, 'Transport in humans and plants': 2, 'Genetics, inheritance and natural selection': 2,
}

/** The sample student: the four sample subjects with their ready PDF notes, plus pretend study (tests, marks, study time,
 *  shaky ideas, Learn progress) so the widgets and reports show something real-looking. The student's own new subject
 *  is kept when it is not one of the four. */
export function withSamples(base: AppState, settings: Settings, own?: Subject | Subject[]): AppState {
  const owns = (Array.isArray(own) ? own : own ? [own] : []).filter((x) => x.name.trim() && !/math|phys|chem|bio/i.test(x.name))
  const now = Date.now()
  const sample = base.subjects
  const sources: Source[] = sample.flatMap((sub) => libraryFor(sub.name).map((n, i) => ({
    id: `lib-${sub.id}-${i}`, subjectId: sub.id, title: n.title, kind: 'pdf' as const, text: n.text, doc: libraryPdf(n), addedAt: now - (10 - i) * DAY,
    chapter: CHAPTERS[n.subject]?.[CHAPTER_OF[n.title] ?? -1],
  })))
  const understanding: Understanding[] = [
    { subjectId: 'math', concept: 'Multiplying indices', state: 'shaky', note: 'Adds the powers when the bases are different', streak: 0, at: now - DAY, due: now + DAY },
    { subjectId: 'phy', concept: 'Resultant force', state: 'shaky', note: 'Forgets the direction of each force', streak: 0, at: now - 2 * DAY, due: now + DAY },
    { subjectId: 'chem', concept: 'Moles to mass', state: 'shaky', note: 'Divides by the mass instead of multiplying', streak: 0, at: now - 3 * DAY, due: now + 2 * DAY },
    { subjectId: 'bio', concept: 'Osmosis', state: 'solid', note: 'Explained water moving to the more concentrated side', streak: 2, at: now - 2 * DAY, due: now + 5 * DAY },
  ]
  const focusLog = [
    ...base.focusLog,
    { subjectId: 'math', minutes: 30, planned: 30, completed: true, at: now - 6 * DAY },
    { subjectId: 'chem', minutes: 20, planned: 25, completed: false, at: now - 4 * DAY },
    { subjectId: 'bio', minutes: 15, planned: 15, completed: true, at: now - 30 * 60_000 },
  ]
  const marks = [
    ...base.marks,
    { id: 'm5', subjectId: 'math', label: 'Quadratics quiz', percent: 74, at: now - 12 * DAY },
    { id: 'm6', subjectId: 'chem', label: 'Moles test', percent: 58, at: now - 8 * DAY },
    { id: 'm7', subjectId: 'bio', label: 'Cells test', percent: 81, at: now - 5 * DAY },
    { id: 'm8', subjectId: 'math', label: 'Indices quiz', percent: 86, at: now - 2 * DAY },
  ]
  return {
    ...base,
    settings: { ...settings, onboarded: false },
    subjects: [...sample.map((x) => ({ ...x, chapters: CHAPTERS[libraryFor(x.name)[0]?.subject] ?? [], learnReady: false })), ...owns],
    // tasks keep their chapter only when it is one of the new sample chapters
    tasks: base.tasks.map(({ chapter, chapters, ...t }) => ({ ...t, ...(chapter && Object.values(CHAPTERS).flat().includes(chapter) ? { chapter, chapters } : {}) })),
    sources,
    understanding,
    focusLog,
    marks,
    xp: 640,
    widgets: ['upcoming'], // start calm: one card, the others are in Add widget
  }
}
