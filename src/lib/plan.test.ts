import { expect, test } from 'vitest'
import { addStep, cleanStudyPlan, planByRules, setPlan, toggleStep, wantsPlan } from './plan'
import { getState } from './store'
import { addSubject } from './subjects'
import { wantsCalendar } from './organise'

test('wantsPlan hears plan asks, not calendar ones', () => {
  expect(wantsPlan('make me a study plan for quadratics')).toBe(true)
  expect(wantsPlan('Hey Blob, add flashcards to my plan')).toBe(true)
  expect(wantsPlan('give me a checklist for photosynthesis')).toBe(true)
  expect(wantsPlan('plan for learning vectors')).toBe(true)
  expect(wantsPlan('put my exam on the calendar')).toBe(false)
  expect(wantsPlan('what is a plant cell')).toBe(false)
  expect(wantsCalendar('make me a study plan for quadratics')).toBe(false)
})

test('cleanStudyPlan keeps ticks of steps that stay, drops junk', () => {
  const old = cleanStudyPlan({ goal: 'Quadratics', about: 'x', steps: [{ title: 'Learn the formula', kind: 'teach' }, { title: 'Quiz', kind: 'quiz' }] })!
  old.steps[0].done = true
  const next = cleanStudyPlan({ goal: 'Quadratics', steps: [{ title: 'learn the formula', kind: 'teach' }, { title: '', kind: 'quiz' }, { title: 'Final test', kind: 'weird' }] }, old)!
  expect(next.steps.map((s) => [s.title, s.kind, s.done])).toEqual([['learn the formula', 'teach', true], ['Final test', 'other', false]])
  expect(cleanStudyPlan({ steps: [{ title: 'one' }] })).toBeNull()
})

test('offline plan, ticking and adding steps', () => {
  const p = planByRules('make me a study plan for quadratics', 'Maths')
  expect(p.goal).toBe('Quadratics')
  expect(p.steps.at(-1)!.kind).toBe('test')
  const id = addSubject('Maths', 'blue')
  setPlan(id, p)
  toggleStep(id, p.steps[0].id)
  addStep(id, 'Practise 100 quadratic questions')
  const plan = getState().subjects.find((x) => x.id === id)!.plan!
  expect(plan.steps[0].done).toBe(true)
  expect(plan.steps.at(-1)!.kind).toBe('practice')
})
