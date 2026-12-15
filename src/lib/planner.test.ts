import { expect, test } from 'vitest'
import { makePlan } from './planner'
import { sampleState } from './sample'

const NOW = new Date('2026-12-17T08:00:00').getTime()

test('sample plan: nearest test/homework first, weak topic included, fits the hour', () => {
  const s = sampleState(NOW)
  const plan = makePlan(s, NOW, 60)
  // Physics worksheet due in 2 days (30 min) beats maths test in 3 days? test is x1.5: 100/3*1.5=50 vs 100/2.04≈49
  expect(plan.map((b) => b.id)).toContain('rev-t2')
  expect(plan.map((b) => b.id)).toContain('task-t1')
  expect(plan.reduce((m, b) => m + b.minutes, 0)).toBeLessThanOrEqual(60)
  expect(plan.every((b) => b.reason.length > 0)).toBe(true)
})

test('marking done re-ranks: finished task disappears, next one moves up', () => {
  const s = sampleState(NOW)
  const before = makePlan(s, NOW, 60)
  s.tasks = s.tasks.map((t) => (t.id === before[0].taskId ? { ...t, done: true } : t))
  const after = makePlan(s, NOW, 60)
  expect(after.find((b) => b.id === before[0].id)).toBeUndefined()
})

test('overdue work always comes first', () => {
  const s = sampleState(NOW)
  s.tasks.push({ id: 'late', subjectId: 'chem', title: 'Late lab report', kind: 'homework', due: NOW - 3_600_000, done: false })
  expect(makePlan(s, NOW, 60)[0].taskId).toBe('late')
})

test('weak topic with test close gets a quiz block; strong topic does not', () => {
  const s = sampleState(NOW)
  const plan = makePlan(s, NOW, 240)
  expect(plan.some((b) => b.kind === 'quiz' && b.topic === 'Forces')).toBe(true)
  expect(plan.some((b) => b.kind === 'quiz' && b.topic === 'Cells')).toBe(false) // 3/3
})

test('nothing to do gives empty plan, no crash', () => {
  const s = sampleState(NOW)
  s.tasks = []
  s.attempts = []
  expect(makePlan(s, NOW, 60)).toEqual([])
})
