import { planBlobSessions } from './calendar'
import type { AppState, QuizQuestion, Task } from './types'

const DAY = 86_400_000
const at = (now: number, days: number, hour = 9) => {
  const d = new Date(now + days * DAY)
  d.setHours(hour, 0, 0, 0)
  return d.getTime()
}

// Checked by the team before showing (brief: AI-made study content must be checked).
const BANK: Omit<QuizQuestion, 'id'>[] = [
  { subjectId: 'phy', topic: 'Forces', q: 'A 2 kg trolley accelerates at 3 m/s². What is the resultant force on it?', options: ['1.5 N', '5 N', '6 N', '0.67 N'], answer: 2, why: 'F = ma = 2 × 3 = 6 N.', origin: 'checked' },
  { subjectId: 'phy', topic: 'Forces', q: 'What is the unit of force?', options: ['Joule', 'Newton', 'Watt', 'Pascal'], answer: 1, why: 'Force is measured in newtons (N); 1 N = 1 kg m/s².', origin: 'checked' },
  { subjectId: 'phy', topic: 'Forces', q: 'An object moves at constant velocity. The resultant force on it is…', options: ['zero', 'equal to its weight', 'in the direction of motion', 'increasing'], answer: 0, why: 'Constant velocity means no acceleration, so the resultant force is zero (Newton\'s first law).', origin: 'checked' },
  { subjectId: 'phy', topic: 'Forces', q: 'Weight of a 5 kg mass on Earth (g = 10 N/kg)?', options: ['5 N', '0.5 N', '15 N', '50 N'], answer: 3, why: 'W = mg = 5 × 10 = 50 N.', origin: 'checked' },
  { subjectId: 'phy', topic: 'Forces', q: 'A force of 12 N acts on a 4 kg mass. Its acceleration is…', options: ['48 m/s²', '3 m/s²', '0.33 m/s²', '16 m/s²'], answer: 1, why: 'a = F / m = 12 / 4 = 3 m/s².', origin: 'checked' },
  { subjectId: 'phy', topic: 'Forces', q: 'Car A: 1000 kg, 2 m/s². Car B: 500 kg, 5 m/s². Which needs the larger resultant force?', options: ['A, 2000 N', 'B, 2500 N', 'Both equal', 'A, 500 N'], answer: 1, why: 'A: 1000 × 2 = 2000 N. B: 500 × 5 = 2500 N. B is larger.', hard: true, origin: 'checked' },
  { subjectId: 'math', topic: 'Quadratics', q: 'Solve x² − 5x + 6 = 0.', options: ['x = 2 or 3', 'x = −2 or −3', 'x = 1 or 6', 'x = −1 or 6'], answer: 0, why: '(x − 2)(x − 3) = 0, so x = 2 or x = 3.', origin: 'checked' },
  { subjectId: 'math', topic: 'Quadratics', q: 'Expand (x + 4)(x − 1).', options: ['x² + 3x − 4', 'x² − 3x − 4', 'x² + 5x − 4', 'x² + 3x + 4'], answer: 0, why: 'x² − x + 4x − 4 = x² + 3x − 4.', origin: 'checked' },
  { subjectId: 'math', topic: 'Quadratics', q: 'Solve x² = 49.', options: ['x = 7', 'x = ±7', 'x = 24.5', 'x = −7'], answer: 1, why: 'Both 7² and (−7)² equal 49.', origin: 'checked' },
  { subjectId: 'math', topic: 'Quadratics', q: 'Factorise x² − 9.', options: ['(x − 3)²', '(x − 9)(x + 1)', '(x − 3)(x + 3)', 'x(x − 9)'], answer: 2, why: 'Difference of two squares: a² − b² = (a − b)(a + b).', origin: 'checked' },
  { subjectId: 'math', topic: 'Quadratics', q: 'What is the discriminant of 2x² + 3x − 2?', options: ['25', '−7', '17', '9'], answer: 0, why: 'b² − 4ac = 9 − 4(2)(−2) = 9 + 16 = 25.', hard: true, origin: 'checked' },
  { subjectId: 'chem', topic: 'Moles', q: 'How many moles are in 36 g of water (Mr = 18)?', options: ['0.5', '2', '18', '648'], answer: 1, why: 'moles = mass / Mr = 36 / 18 = 2.', origin: 'checked' },
  { subjectId: 'chem', topic: 'Moles', q: 'The Mr of CO₂ is (C = 12, O = 16)…', options: ['28', '44', '32', '40'], answer: 1, why: '12 + 2 × 16 = 44.', origin: 'checked' },
  { subjectId: 'chem', topic: 'Moles', q: 'Mass of 0.5 mol of NaCl (Mr = 58.5)?', options: ['29.25 g', '117 g', '58.5 g', '0.0085 g'], answer: 0, why: 'mass = moles × Mr = 0.5 × 58.5 = 29.25 g.', origin: 'checked' },
  { subjectId: 'bio', topic: 'Cells', q: 'Which structure is found in plant cells but not animal cells?', options: ['Nucleus', 'Cell membrane', 'Cell wall', 'Mitochondria'], answer: 2, why: 'Plant cells have a cellulose cell wall; animal cells do not.', origin: 'checked' },
  { subjectId: 'bio', topic: 'Cells', q: 'Where does aerobic respiration mainly happen?', options: ['Ribosomes', 'Mitochondria', 'Vacuole', 'Chloroplast'], answer: 1, why: 'Mitochondria release energy by aerobic respiration.', origin: 'checked' },
  { subjectId: 'bio', topic: 'Cells', q: 'What is the job of chloroplasts?', options: ['Make proteins', 'Photosynthesis', 'Control the cell', 'Store water'], answer: 1, why: 'Chloroplasts contain chlorophyll and carry out photosynthesis.', origin: 'checked' },
]

// The Learn demo: Mathematics has three chapters, each with its own notes and checked questions.
const MORE_QUESTIONS: Omit<QuizQuestion, 'id'>[] = [
  { subjectId: 'math', topic: 'Simultaneous equations', q: 'Solve x + y = 10 and x − y = 2.', options: ['x = 6, y = 4', 'x = 4, y = 6', 'x = 8, y = 2', 'x = 5, y = 5'], answer: 0, why: 'Add them: 2x = 12, so x = 6 and y = 4.', origin: 'checked' },
  { subjectId: 'math', topic: 'Simultaneous equations', q: 'If y = 2x and x + y = 9, what is x?', options: ['3', '4.5', '6', '2'], answer: 0, why: 'Substitute: x + 2x = 9, so 3x = 9 and x = 3.', origin: 'checked' },
  { subjectId: 'math', topic: 'Simultaneous equations', q: 'To eliminate y from 2x + y = 7 and 3x + y = 9, you should…', options: ['add the equations', 'subtract one from the other', 'multiply both by 2', 'square both'], answer: 1, why: 'Both have +y, so subtracting removes y: x = 2.', origin: 'checked' },
  { subjectId: 'math', topic: 'Simultaneous equations', q: 'Solve 2x + 3y = 12 and x + y = 5.', options: ['x = 3, y = 2', 'x = 2, y = 3', 'x = 6, y = 0', 'x = 1, y = 4'], answer: 0, why: 'x = 5 − y, so 10 − 2y + 3y = 12, y = 2 and x = 3.', hard: true, origin: 'checked' },
  { subjectId: 'math', topic: 'Indices', q: 'Simplify a³ × a⁴.', options: ['a⁷', 'a¹²', 'a', '2a⁷'], answer: 0, why: 'Multiply means add the powers: 3 + 4 = 7.', origin: 'checked' },
  { subjectId: 'math', topic: 'Indices', q: 'What is 5⁰?', options: ['0', '1', '5', 'undefined'], answer: 1, why: 'Anything (except 0) to the power 0 is 1.', origin: 'checked' },
  { subjectId: 'math', topic: 'Indices', q: 'Simplify (x²)³.', options: ['x⁵', 'x⁶', 'x⁸', '3x²'], answer: 1, why: 'A power of a power: multiply, 2 × 3 = 6.', origin: 'checked' },
  { subjectId: 'math', topic: 'Indices', q: 'What is 2⁻³?', options: ['−8', '1/8', '−6', '1/6'], answer: 1, why: 'A negative power means one over: 1 / 2³ = 1/8.', hard: true, origin: 'checked' },
]

const NOTES: Record<string, { title: string; text: string; chapter: string }> = {
  phy: {
    title: 'Forces — class notes', chapter: 'Chapter 1: Forces',
    text: `Newton's first law: an object stays at rest or keeps moving at constant velocity unless a resultant force acts on it.
Newton's second law: resultant force = mass × acceleration (F = ma). Force is in newtons (N), mass in kg, acceleration in m/s².
Weight is the force of gravity on a mass: W = mg. On Earth g is about 10 N/kg.
If forces are balanced, the resultant force is zero and the object does not accelerate.
Friction acts against motion and turns kinetic energy into heat.`,
  },
  math: {
    title: 'Quadratics — notes', chapter: 'Chapter 1: Quadratics',
    text: `A quadratic has the form ax² + bx + c = 0.
Solve by factorising: find two numbers that multiply to c and add to b (when a = 1).
Difference of two squares: a² − b² = (a − b)(a + b).
Quadratic formula: x = (−b ± √(b² − 4ac)) / 2a.
The discriminant b² − 4ac tells you how many real roots: positive = two, zero = one, negative = none.`,
  },
  chem: {
    title: 'The mole — notes', chapter: 'Chapter 1: Moles',
    text: `One mole contains 6.02 × 10²³ particles (Avogadro's constant).
Relative formula mass (Mr) = sum of the relative atomic masses in the formula.
moles = mass ÷ Mr, and mass = moles × Mr.
Example: 36 g of water (Mr 18) is 2 moles.`,
  },
  bio: {
    title: 'Cell structure — notes', chapter: 'Chapter 1: Cells',
    text: `Animal and plant cells both have a nucleus, cytoplasm, cell membrane, mitochondria and ribosomes.
Plant cells also have a cellulose cell wall, chloroplasts and a large permanent vacuole.
Mitochondria are where aerobic respiration releases energy.
Chloroplasts absorb light for photosynthesis.
Ribosomes make proteins.`,
  },
}

const MORE_NOTES = [
  { id: 'src-math2', subjectId: 'math', chapter: 'Chapter 2: Simultaneous equations', title: 'Simultaneous equations — notes',
    text: `Simultaneous equations are two equations with two unknowns that are both true at the same time.
Elimination: add or subtract the equations so one unknown disappears.
Substitution: rearrange one equation for x or y, then put it into the other.
Always check your answer by putting both values back into both equations.` },
  { id: 'src-math3', subjectId: 'math', chapter: 'Chapter 3: Indices', title: 'Indices — notes',
    text: `When you multiply powers of the same base, add the indices: aᵐ × aⁿ = aᵐ⁺ⁿ.
When you divide, subtract the indices.
A power of a power: multiply the indices, so (a²)³ = a⁶.
Anything to the power 0 is 1, and a negative power means one over: a⁻ⁿ = 1/aⁿ.` },
]

export function sampleState(now: number): AppState {
  const baseTasks: Task[] = [
    { id: 't1', subjectId: 'phy', title: 'Forces worksheet (Q1–8)', kind: 'homework', due: at(now, 2), done: false },
    {
      id: 't2',
      subjectId: 'math',
      title: 'Quadratics test',
      kind: 'test',
      due: at(now, 3),
      done: false,
      chapter: 'Chapter 1: Quadratics',
      chapters: ['Chapter 1: Quadratics'],
      blob: true,
    },
    { id: 't3', subjectId: 'chem', title: 'Moles practice sheet', kind: 'homework', due: at(now, 5), done: false },
    { id: 't4', subjectId: 'bio', title: 'Cell diagram labelling', kind: 'homework', due: at(now, 8), done: false },
    { id: 't5', subjectId: 'bio', title: 'Read chapter 2', kind: 'homework', due: at(now, -1), done: true, doneAt: now - DAY },
    {
      id: 't6',
      subjectId: 'phy',
      title: 'Half-yearly exam week',
      kind: 'halfyearly',
      due: at(now, 11),
      endDue: at(now, 14),
      done: false,
      chapter: 'Chapter 1: Forces',
      chapters: ['Chapter 1: Forces'],
      blob: true,
    },
  ]
  const blobSessions = baseTasks.flatMap((t) => (t.blob ? planBlobSessions(t, now) : []))

  return {
    version: 1,
    settings: { studentName: 'Sample Student', blobName: 'Blob', theme: 'blue', answerStyle: 'socratic', voice: false, minutesToday: 60, onboarded: false },
    subjects: [
      { id: 'math', name: 'Mathematics', color: 'blue', mode: 'notes', chapters: ['Chapter 1: Quadratics', 'Chapter 2: Simultaneous equations', 'Chapter 3: Indices'] },
      { id: 'phy', name: 'Physics', color: 'violet', mode: 'notes' },
      { id: 'chem', name: 'Chemistry', color: 'teal', mode: 'notes' },
      { id: 'bio', name: 'Biology', color: 'green', mode: 'notes' },
    ],
    sources: [...Object.entries(NOTES).map(([subjectId, n]) => ({ id: 'src-' + subjectId, subjectId, title: n.title, kind: 'text' as const, text: n.text, chapter: n.chapter, addedAt: now - 3 * DAY })),
      ...MORE_NOTES.map((n, i) => ({ ...n, kind: 'text' as const, addedAt: now - (2 - i) * DAY }))],
    tasks: [...baseTasks, ...blobSessions],
    questions: [...BANK, ...MORE_QUESTIONS].map((q, i) => ({ ...q, id: 'q' + i })),
    attempts: [
      { id: 'a1', subjectId: 'phy', topic: 'Forces', score: 2, total: 5, hard: false, at: now - 2 * DAY },
      { id: 'a2', subjectId: 'math', topic: 'Quadratics', score: 3, total: 5, hard: false, at: now - 4 * DAY },
      { id: 'a3', subjectId: 'bio', topic: 'Cells', score: 3, total: 3, hard: false, at: now - 5 * DAY },
    ],
    marks: [
      { id: 'm1', subjectId: 'math', label: 'Term 1', percent: 62, at: now - 90 * DAY },
      { id: 'm2', subjectId: 'math', label: 'Mock', percent: 68, at: now - 30 * DAY },
      { id: 'm3', subjectId: 'phy', label: 'Term 1', percent: 71, at: now - 90 * DAY },
      { id: 'm4', subjectId: 'phy', label: 'Mock', percent: 64, at: now - 30 * DAY },
    ],
    focusLog: [
      { subjectId: 'math', minutes: 15, planned: 20, completed: false, at: at(now, -5, 16) },
      { subjectId: 'phy', minutes: 50, planned: 50, completed: true, at: at(now, -3, 17) },
      { subjectId: 'math', minutes: 40, planned: 40, completed: true, at: at(now, -2, 16) },
      { subjectId: 'bio', minutes: 25, planned: 25, completed: true, at: at(now, -1, 16) },
      { subjectId: 'phy', minutes: 20, planned: 30, completed: false, at: at(now, -1, 19) },
      { subjectId: 'chem', minutes: 35, planned: 35, completed: true, at: at(now, 0, 9) },
    ],
    archive: [],
    journeys: {},
    xp: 0,
    rating: 800,
  }
}

export function emptyState(now: number): AppState {
  const s = sampleState(now)
  return { ...s, settings: { ...s.settings, studentName: '', onboarded: false }, subjects: [], sources: [], tasks: [], attempts: [], marks: [], focusLog: [], journeys: {}, xp: 0, rating: 800, questions: s.questions }
}
