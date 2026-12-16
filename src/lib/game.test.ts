import { expect, test } from 'vitest'
import { addTask, applyTaskXp, parseTask, TASK_XP, taskXp, toggleTask } from './actions'
import {
  buildJourneyLevels,
  HARD_QUESTION_MS,
  hardModeXp,
  questionTimerState,
  recordLevelFinish,
} from './journey'
import { chapterUrgentTest, dueLabel, isOverdue, nextDueTask, sortLearnUnits } from './planner'
import { sampleState } from './sample'
import { getState, resetToSample } from './store'

const NOW = new Date('2026-12-16T15:00:00').getTime()
const DAY = 86_400_000

test('parseTask matches chapters for tests like "Indices test Friday" and sample Quadratics test is linked', () => {
  const s = sampleState(NOW)
  const sampleQuad = s.tasks.find((t) => t.id === 't2')
  expect(sampleQuad?.title).toBe('Quadratics test')
  expect(sampleQuad?.chapter).toBe('Chapter 1: Quadratics')

  const now = new Date('2026-12-16T08:00:00')
  const indices = parseTask('Indices test Friday', s, now)
  expect(indices.kind).toBe('test')
  expect(indices.subjectId).toBe('math')
  expect(indices.chapter).toBe('Chapter 3: Indices')

  const scoped = parseTask('Chapter 2 quiz Monday', s, now, 'math')
  expect(scoped.kind).toBe('test')
  expect(scoped.chapter).toBe('Chapter 2: Simultaneous equations')

  const hw = parseTask('Indices worksheet due Friday', s, now)
  expect(hw.kind).toBe('homework')
  expect(hw.chapter).toBeUndefined()
})

test('Learn units show urgent tests within 7 days and move them to the top', () => {
  const s = sampleState(NOW)
  const mathChapters = ['Chapter 1: Quadratics', 'Chapter 2: Simultaneous equations', 'Chapter 3: Indices']

  const initial = sortLearnUnits(mathChapters, s.tasks, 'math', NOW)
  expect(initial[0].chapter).toBe('Chapter 1: Quadratics')
  expect(initial[0].urgentTest?.message).toBe('Test in 3 days. Play this first.')
  expect(initial[1].urgentTest).toBeNull()

  // Adding a nearer Indices test moves Chapter 3 above Chapter 1.
  s.tasks.push({
    id: 't-ind',
    subjectId: 'math',
    title: 'Indices test',
    kind: 'test',
    due: NOW + 1 * DAY,
    done: false,
    chapter: 'Chapter 3: Indices',
  })
  // Adding a distant Simultaneous equations test (> 7 days) does NOT promote it.
  s.tasks.push({
    id: 't-sim',
    subjectId: 'math',
    title: 'Simultaneous test',
    kind: 'test',
    due: NOW + 10 * DAY,
    done: false,
    chapter: 'Chapter 2: Simultaneous equations',
  })

  const reordered = sortLearnUnits(mathChapters, s.tasks, 'math', NOW)
  expect(reordered.map((u) => u.chapter)).toEqual([
    'Chapter 3: Indices',
    'Chapter 1: Quadratics',
    'Chapter 2: Simultaneous equations',
  ])
  expect(reordered[0].urgentTest?.message).toBe('Test tomorrow. Play this first.')
  expect(reordered[1].urgentTest?.message).toBe('Test in 3 days. Play this first.')
  expect(reordered[2].urgentTest).toBeNull()

  // Done tests are ignored.
  expect(chapterUrgentTest([{ ...s.tasks[1], done: true }], 'math', 'Chapter 1: Quadratics', NOW)).toBeNull()
})

test('subject card due labels and overdue flag work cleanly', () => {
  const s = sampleState(NOW)
  const mathDue = nextDueTask(s.tasks, 'math')
  expect(mathDue?.title).toBe('Quadratics test')
  expect(dueLabel(mathDue!.due, NOW)).toBe('In 3 days')
  expect(isOverdue(mathDue!.due, NOW)).toBe(false)

  expect(dueLabel(NOW, NOW)).toBe('Today')
  expect(isOverdue(NOW, NOW)).toBe(false)
  expect(dueLabel(NOW + 2 * DAY, NOW)).toBe('In 2 days')
  expect(dueLabel(NOW - DAY, NOW)).toBe('Overdue')
  expect(isOverdue(NOW - DAY, NOW)).toBe(true)
})

test('applyTaskXp adds and removes homework (20) and test (40) XP and clamps at zero', () => {
  expect(TASK_XP.homework).toBe(20)
  expect(TASK_XP.test).toBe(40)
  expect(taskXp('homework')).toBe(20)
  expect(taskXp('test')).toBe(40)

  expect(applyTaskXp(0, 'homework', true)).toBe(20)
  expect(applyTaskXp(20, 'homework', false)).toBe(0)
  expect(applyTaskXp(10, 'test', true)).toBe(50)
  expect(applyTaskXp(50, 'test', false)).toBe(10)
  expect(applyTaskXp(0, 'homework', false)).toBe(0)
  expect(applyTaskXp(15, 'test', false)).toBe(0)
})

test('toggleTask updates the shared XP total and unticking takes it back', () => {
  resetToSample()
  expect(getState().xp).toBe(0)

  // Tick homework done -> +20 XP
  const r1 = toggleTask('t1')
  expect(r1).toEqual({ done: true, xpDelta: 20 })
  expect(getState().xp).toBe(20)

  // Tick test done -> +40 XP (total 60)
  const r2 = toggleTask('t2')
  expect(r2).toEqual({ done: true, xpDelta: 40 })
  expect(getState().xp).toBe(60)

  // Untick homework -> -20 XP (total 40)
  const r3 = toggleTask('t1')
  expect(r3).toEqual({ done: false, xpDelta: -20 })
  expect(getState().xp).toBe(40)

  // Adding a test from plain text stores its matched chapter
  const added = addTask('Indices test Friday')
  expect(added?.subjectId).toBe('math')
  expect(added?.chapter).toBe('Chapter 3: Indices')
})

test('hard-mode timer helper counts down 15 seconds and flags expiry', () => {
  const start = questionTimerState(0)
  expect(start.remainingMs).toBe(HARD_QUESTION_MS)
  expect(start.secondsLeft).toBe(15)
  expect(start.fraction).toBe(1)
  expect(start.expired).toBe(false)

  const mid = questionTimerState(7_500)
  expect(mid.remainingMs).toBe(7_500)
  expect(mid.secondsLeft).toBe(8)
  expect(mid.fraction).toBeCloseTo(0.5)
  expect(mid.expired).toBe(false)

  const end = questionTimerState(15_000)
  expect(end.remainingMs).toBe(0)
  expect(end.secondsLeft).toBe(0)
  expect(end.fraction).toBe(0)
  expect(end.expired).toBe(true)

  const over = questionTimerState(20_000)
  expect(over.remainingMs).toBe(0)
  expect(over.fraction).toBe(0)
  expect(over.expired).toBe(true)
})

test('hardModeXp scales XP by 1.5x, hard mode puts hard questions first, and records hard: true on QuizAttempt', () => {
  expect(hardModeXp(45, false)).toBe(45)
  expect(hardModeXp(45, true)).toBe(68)
  expect(hardModeXp(20, true)).toBe(30)
  expect(hardModeXp(0, true)).toBe(0)
  expect(hardModeXp(-10, true)).toBe(0)

  const s = sampleState(NOW)
  const normalLevels = buildJourneyLevels(s, 'math', 'Chapter 1: Quadratics', false)
  const hardLevels = buildJourneyLevels(s, 'math', 'Chapter 1: Quadratics', true)
  expect(normalLevels[0].questions[0].hard).not.toBe(true)
  expect(hardLevels[0].questions[0].hard).toBe(true)

  resetToSample()
  const res = recordLevelFinish({
    subjectId: 'math',
    chapter: 'Chapter 1: Quadratics',
    levelIndex: 0,
    topic: 'Chapter 1: Quadratics',
    correct: 3,
    total: 3,
    misses: 0,
    maxCombo: 3,
    earnedXp: 45,
    firstTry: true,
    hard: true,
  })
  expect(res.earnedXp).toBe(68)
  const after = getState()
  expect(after.xp).toBe(68)
  const lastAttempt = after.attempts[after.attempts.length - 1]
  expect(lastAttempt.hard).toBe(true)
})
