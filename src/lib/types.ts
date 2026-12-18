import type { BlobLook } from './blobLook'

export type ThemeName = 'blue' | 'violet' | 'pink' | 'red' | 'orange' | 'green' | 'teal' | 'graphite' | 'brown' | 'black'

export interface Subject {
  id: string
  name: string
  color: ThemeName
  mode: 'notes' | 'freeform'
  chapters?: string[] // student-made groups inside the subject, e.g. 'Chapter 1'
  looks?: Record<string, ChapterLook> // chapter name -> its colour and symbol
  learnReady?: boolean // Learn has been started: Blob made the first study notes (lib/learnNotes.ts)
  learnMaking?: boolean // Blob is writing those notes now; it carries on while the student does something else
  shape?: string // its soft shape (components/SubjectShape.tsx): the icon on its card and what floats on My subjects
  plan?: StudyPlan // the Plan panel on the right: what to learn, practise and test, step by step
}

/** What a plan step opens: Blob teaches, sets practice, quizzes, makes flashcards, the Learn levels, a final test, or just a tick. */
export type PlanStepKind = 'teach' | 'practice' | 'quiz' | 'flashcards' | 'levels' | 'test' | 'other'
export interface PlanStep { id: string; title: string; kind: PlanStepKind; done: boolean }
export interface StudyPlan { goal: string; about: string; steps: PlanStep[] }

export type ChapterSymbol = 'dot' | 'star' | 'leaf' | 'flask' | 'atom' | 'book' | 'sigma' | 'globe' | 'bolt'
export interface ChapterLook {
  color?: ThemeName
  symbol?: ChapterSymbol
}

export interface Source {
  id: string
  subjectId: string
  title: string
  kind: 'text' | 'pdf' | 'youtube' | 'page' // text: a board; page: a typed notes page (blocks)
  text: string
  addedAt: number
  chapter?: string
  scene?: string // Excalidraw drawing (JSON of its elements)
  files?: Record<string, string> // pictures on the board: file id -> JPEG data URL
  reading?: { done: number; total: number } // a file still being read in the background: pages done of total
  autoTitle?: boolean // named from the first question for now; Blob gives it a proper topic name once, with its first answer
  doc?: string // a ready document (a sample note PDF in public/library) shown as it is, instead of a board
  blocks?: string // a notes page: its BlockNote document as JSON; text holds the same as Markdown, for Learn, search and Blob
  original?: string // MIME type of the original file, kept in IndexedDB (lib/files.ts) for View original
}

export type TaskKind = 'homework' | 'test' | 'exam' | 'halfyearly' | 'study' | 'custom'

export interface Task {
  id: string
  subjectId: string
  title: string
  kind: TaskKind
  customKind?: string
  due: number // epoch ms
  endDue?: number // epoch ms (inclusive end day for multi-day ranges)
  done: boolean
  doneAt?: number
  chapter?: string
  chapters?: string[]
  sourceIds?: string[]
  blob?: boolean
  fromTask?: string
}

export interface QuizQuestion {
  id: string
  subjectId: string
  topic: string
  q: string
  options: string[]
  answer: number // index into options
  why: string
  hard?: boolean
  origin: 'checked' | 'ai' | 'notes' // brief: AI-made content must be labelled / checked; 'notes' = made by rules from the notes
}

export interface QuizAttempt {
  id: string
  subjectId: string
  topic: string
  score: number
  total: number
  hard: boolean
  at: number
}

export interface Mark {
  id: string
  subjectId: string
  label: string
  percent: number
  at: number
}

export interface ArchivedItem {
  kind: 'task' | 'source' | 'subject'
  item: Task | Source | Subject
  archivedAt: number
}

/** Player card looks. 'tier' follows the earned tier colour. */
export type CardStyle = 'tier' | 'ink' | 'biology' | 'chemistry' | 'physics'

export interface Settings {
  studentName: string
  nextExam?: 'week' | 'fortnight' | 'month' | 'unsure' // from onboarding: when their next exam is, so Blob can plan study sessions
  level?: string // what they study for, from onboarding: 'Grade 6 to 8', 'O Level / IGCSE' or 'A Level'
  blobName: string
  theme: ThemeName
  answerStyle: 'socratic' | 'concise' | 'friendly' | 'critique'
  voice: boolean
  minutesToday: number
  onboarded: boolean
  look?: BlobLook // Blob's cosmetics; missing means DEFAULT_LOOK
  a11y?: { large?: boolean; small?: boolean; contrast?: boolean; calm?: boolean } // Profile, More options: large text, high contrast, reduce motion; small text only by asking Blob
  dark?: boolean
  card?: CardStyle
  boardStyle?: 'clean' | 'sketch' | 'paper' // how Blob writes on boards: sketch (the original handwriting and hand-drawn lines on a white board; the default), clean (modern font, neat lines) or paper (pencil on a white lined page)
  thinking?: 'classic' | 'rings' | 'orbit' | 'sparks' | 'comet' | 'blackhole' // how Blob looks while he thinks (Customise, Thinking) // player card look; missing means the tier colour
}

export interface JourneyLevelProgress {
  done: boolean
  stars: 0 | 1 | 2 | 3
  bestScore: number
  attempts: number
}

/** One idea the student has shown Blob they understand (solid) or not yet (shaky). */
export interface Understanding {
  subjectId: string
  chapter?: string
  concept: string // short name, e.g. "multiplying indices"
  state: 'solid' | 'shaky'
  note: string // what they showed, e.g. "adds the indices instead of multiplying"
  streak: number // times in a row it held up
  at: number
  due: number // when Blob should check it again
}

export interface UnitStart {
  familiarity: 'new' | 'some' | 'well' | 'teach'
  purpose: 'exam' | 'homework' | 'learning' | 'other'
  warmUpScore?: number
}

export interface ChapterJourney {
  start?: UnitStart
  subjectId: string
  chapter?: string // undefined means "All notes"
  unlocked: number // 1..5
  levels: JourneyLevelProgress[] // length 5
  xp: number
  ratingDelta: number
  completedAt?: number
}

export interface AppState {
  version: 1
  settings: Settings
  subjects: Subject[]
  sources: Source[]
  tasks: Task[]
  questions: QuizQuestion[]
  attempts: QuizAttempt[]
  marks: Mark[]
  focusLog: { subjectId: string | null; minutes: number; at: number; planned?: number; completed?: boolean }[] // focus sessions: real minutes studied
  archive: ArchivedItem[]
  journeys: Record<string, ChapterJourney>
  understanding?: Understanding[] // Blob's map of what the student understands (lib/understanding.ts)
  widgets?: string[] // widget ids shown on My subjects, in order
  widgetWide?: string[] // widgets made double width
  xp: number
  rating: number
  lastRatingDelta?: number
}
