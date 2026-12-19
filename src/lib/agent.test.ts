import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { agentCommand, runTool, type AgentContext, type AgentNotice, type FocusRequest } from './agent'
import { askBoard } from './blob'
import { startLive } from './live'
import { emptyState } from './sample'
import { getState, setState } from './store'
import { addPage, updateNote } from './subjects'
import { addLocalDays } from './calendar'
import { setPlan, planByRules } from './plan'

const now = new Date(2026, 11, 19, 12).getTime()
let notices: AgentNotice[]
let events: EventTarget
const ctx: AgentContext = { subjectId: 'phy', boardId: 'board', notify: n => notices.push(n) }
const run = (name: string, args: unknown = {}) => runTool(name, args, ctx)
const plan = () => getState().subjects[0].plan
const undo = () => notices.at(-1)?.undo?.()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
  events = new EventTarget()
  vi.stubGlobal('window', events)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')))
  notices = []
  setState(() => ({
    ...emptyState(now),
    subjects: [
      { id: 'phy', name: 'Physics', mode: 'notes', color: 'blue', chapters: ['Chapter 1: Waves'] },
      { id: 'math', name: 'Mathematics', mode: 'notes', color: 'blue', chapters: ['Chapter 2: Algebra'] },
    ],
    sources: [{ id: 'board', subjectId: 'phy', title: 'Forces', text: 'Force is mass times acceleration.', addedAt: now, kind: 'text' }],
    xp: 45,
  }))
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

test('open routes pages, subjects, Learn, chapter, plan, note and page by title', () => {
  const sent: unknown[] = []
  for (const name of ['go', 'learn', 'open', 'plan']) events.addEventListener('alar:' + name, e => sent.push([name, (e as CustomEvent).detail]))
  const id = addPage('math', undefined, undefined, 'Trigonometry')
  for (const place of ['My subjects', 'My work', 'Profile', 'Maths', 'Plan']) run('open', { place })
  run('open', { place: 'learn', subject: 'Physics' })
  run('open', { place: 'learn', chapter: 'Algebra' })
  run('open', { place: 'note', title: 'Forces' })
  run('open', { place: 'page', title: 'trigonometry' })
  run('open', { place: 'learn', chapter: 'Unknown' })
  run('open', { place: 'note', title: 'Missing' })
  expect(sent).toEqual([
    ['go', { page: 'subjects' }], ['go', { page: 'work' }], ['go', { page: 'profile' }],
    ['go', { subjectId: 'math' }], ['plan', { subjectId: 'phy' }],
    ['learn', { subjectId: 'phy' }], ['learn', { subjectId: 'math', chapter: 'Chapter 2: Algebra' }],
    ['open', 'board'], ['open', id],
  ])
})
test.each(['homework', 'test', 'exam', 'study'])('add_work %s with natural due date, undo including generated revision', kind => {
  const result = run('add_work', { subject: 'Maths', kind, title: 'Polynomials', due: 'next Friday' })
  expect(result).toContain('Polynomials')
  const added = getState().tasks[0]
  expect(added).toMatchObject({ kind, subjectId: 'math', title: 'Polynomials', done: false })
  expect(new Date(added.due).getDay()).toBe(5)
  if (kind === 'test' || kind === 'exam') expect(getState().tasks.length).toBeGreaterThan(1)
  expect(undo()).toBe(true)
  expect(getState().tasks).toEqual([])
})
test('tick_work never unticks, preserves other work and restores XP on Undo', () => {
  run('add_work', { due: 'tomorrow', title: 'Forces sheet' })
  const undoAdd = notices[0].undo
  run('tick_work', { title: 'forces' })
  expect(getState().xp).toBe(65)
  expect(undoAdd?.()).toBe(false)
  expect(run('tick_work', { title: 'Forces sheet' })).toContain('already')
  expect(getState().tasks[0].done).toBe(true)
  expect(notices[1].undo?.()).toBe(true)
  expect(getState().xp).toBe(45)
  expect(getState().tasks[0].done).toBe(false)
  expect(notices[1].undo?.()).toBe(false)
  expect(undoAdd?.()).toBe(true)
  expect(getState().tasks).toHaveLength(0)
})
test('whats_due filters by time, subject and completion, sorted soonest first', () => {
  expect(run('whats_due')).toContain('Nothing')
  setState(s => ({ ...s, tasks: [8, 6, 1, -1, 2].map((d, i) => ({
    id: String(i), subjectId: d === 6 ? 'math' : 'phy', kind: 'homework', done: d === 2, due: addLocalDays(now, d), title: 'Work' + d,
  })) }))
  expect(run('whats_due')).toMatch(/^Due this week: Work1 on Sunday, Work6 on Friday\.$/)
  expect(run('whats_due', { subject: 'Physics' })).not.toContain('Work6')
})
test('plan opens, replaces and restores previous plan, tick is idempotent, progress reports facts', () => {
  const open = vi.fn()
  events.addEventListener('alar:plan', open)
  const before = planByRules('plan for waves', 'Physics')
  setPlan('phy', before)
  run('make_plan', { goal: 'energy' })
  expect(open).toHaveBeenCalledOnce()
  expect(plan()?.goal).toBe('Energy')
  expect(undo()).toBe(true)
  expect(plan()).toEqual(before)
  run('tick_plan_step', { step: 1 })
  expect(plan()?.steps[0].done).toBe(true)
  const untick = notices.at(-1)?.undo
  expect(run('tick_plan_step', { title: before.steps[0].title })).toContain('already')
  setState(s => ({ ...s, marks: [{ id: 'm', label: 'Test', subjectId: 'phy', at: now, percent: 83 }] }))
  expect(run('how_am_i_doing')).toMatch(/45 XP.*1 of 5.*Physics 83%/)
  expect(untick?.()).toBe(true)
  expect(plan()?.steps[0].done).toBe(false)
  expect(fetch).not.toHaveBeenCalled()
})
test('focus goes to the right board and rejects bad durations', () => {
  const requests: FocusRequest[] = []
  events.addEventListener('alar:focus', event => {
    const req = (event as CustomEvent<FocusRequest>).detail
    requests.push({ ...req })
    req.result = req.minutes ? 'Started.' : 'Stopped.'
  })
  for (const minutes of [0, -20, '25', 5.5, 181, Infinity, null]) run('start_focus', { minutes })
  expect(run('start_focus', { minutes: 25 })).toBe('Started.')
  expect(run('stop_focus')).toBe('Stopped.')
  expect(requests).toEqual([{ boardId: 'board', minutes: 25 }, { boardId: 'board' }])
})
test('settings go through the existing parser including board zoom, style and voice', () => {
  const zoom = vi.fn()
  for (const words of ['dark mode on', 'bigger text', 'use paper board style', 'turn on voice']) runTool('change_setting', { words }, { ...ctx, zoom })
  expect(zoom).toHaveBeenCalledWith(1.15)
  expect(getState().settings).toMatchObject({ dark: true, voice: true, boardStyle: 'paper', a11y: { large: true } })
})
test('find_in_notes finds relevant lines deep in another subject, respects scope and no match', () => {
  const id = addPage('math', undefined, undefined, 'Geometry')
  updateNote(id, { text: 'This is not relevant. '.repeat(300) + 'The hypotenuse is opposite the right angle.' })
  expect(run('find_in_notes', { query: 'hypotenuse' })).toContain('hypotenuse is opposite')
  expect(run('find_in_notes', { query: 'hypotenuse', subject: 'physics' })).toContain('could not find')
  expect(run('find_in_notes', { query: 'quasar' })).toContain('could not find')
})
test('end_call and drawing callbacks, safe without a call', () => {
  const endCall = vi.fn(), onDraw = vi.fn(() => 'Drawing.')
  expect(runTool('draw_on_board', { request: 'draw a wave' }, { ...ctx, onDraw })).toBe('Drawing.')
  expect(onDraw).toHaveBeenCalledWith('draw a wave')
  runTool('end_call', {}, { ...ctx, endCall })
  expect(endCall).toHaveBeenCalledOnce()
  expect(run('end_call')).toContain('no call')
})
test('invalid tools, malformed arguments and ambiguous ticks cannot alter data', () => {
  for (const title of ['Sheet one', 'Sheet two']) run('add_work', { due: 'tomorrow', title })
  const before = getState()
  for (const tool of ['delete_note', 'delete_subject', 'removeTask', 'undo', 'constructor', '__proto__']) {
    expect(run(tool, { subject: 'Unknown' })).toBe("I can't do that yet.")
  }
  for (const args of [null, [], 1, {}, { due: 'never' }, { due: 'tomorrow', kind: 'delete' },
    { due: 'tomorrow', title: {} }, { subject: 'Unknown', due: 'Friday' }]) run('add_work', args)
  run('tick_work', { title: 'Sheet' })
  run('make_plan', { goal: ' ' })
  expect(getState()).toBe(before)
})

test.each([
  ['add maths homework for Friday', 'add_work'], ['Add a physics test next Friday', 'add_work'],
  ['open my work', 'open'], ['open Learn for Algebra', 'open'], ['open page Geometry', 'open'],
  ['start a 25 minute focus', 'start_focus'], ['focus for 15 minutes', 'start_focus'], ['stop focus', 'stop_focus'],
  ["what's due this week?", 'whats_due'], ['how am I doing?', 'how_am_i_doing'],
  ['mark forces sheet as done', 'tick_work'], ['tick plan step 2', 'tick_plan_step'],
  ['make me a study plan for forces', 'make_plan'], ['find energy in my notes', 'find_in_notes'],
  ['turn on dark mode', 'change_setting'], ['end the call', 'end_call'],
])('agentCommand recognises "%s" without side effects', (q, name) => {
  const before = getState()
  expect(agentCommand(q)?.name).toBe(name)
  expect(getState()).toBe(before)
})
test('offline requests execute, ordinary questions stay with the board', () => {
  expect(agentCommand('open learn for maths chapter 2')?.args).toEqual({ place: 'learn', subject: 'maths', chapter: 'chapter 2' })
  expect(agentCommand('add homework for maths next Friday')?.args.subject).toBe('maths')
  for (const q of ['explain gravity', 'what is dark mode?', 'mark my answers', 'draw a graph', 'quiz me', 'delete my tasks']) expect(agentCommand(q)).toBeNull()
  for (const q of ['add maths homework for Friday', 'mark maths homework done']) {
    const action = agentCommand(q)!
    run(action.name, action.args)
  }
  expect(getState().tasks[0]).toMatchObject({ title: 'Maths homework', subjectId: 'math', done: true })
  expect(fetch).not.toHaveBeenCalled()
})
test('mock board JSON returns actions, rejects malformed entries, no side effects during parsing', async () => {
  const action = { name: 'add_work', args: { title: 'Forces', due: 'Friday' } }
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ text: JSON.stringify({ text: '', actions: [null, 42, { name: 'open', args: [] }, action] }), brain: 'codex' })))
  const reply = await askBoard('Please file this worksheet', '', 'phy')
  expect(reply.actions).toEqual([action])
  expect(getState().tasks).toHaveLength(0)
})

test('Live routes every call, responds with matching IDs, and closes before navigating', async () => {
  const order: string[] = []
  let socket!: FakeSocket
  class FakeSocket {
    readyState = 1
    onmessage!: (e: { data: string }) => Promise<void>
    send = vi.fn((_value: string) => { order.push('sent') })
    close() { this.readyState = 3; order.push('closed') }
    constructor() { socket = this }
    batch(...functionCalls: unknown[]) { return this.onmessage({ data: JSON.stringify({ toolCall: { functionCalls } }) }) }
  }
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('AudioContext', class { async close() {} createAnalyser() { return { fftSize: 0, connect() {}, getFloatTimeDomainData() {} } } })
  vi.stubGlobal('sessionStorage', { getItem: () => null })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } })
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ token: 'mock', model: 'mock' })))
  const draw = Object.assign(vi.fn(() => 'Drawing.'), { agent: ctx })
  events.addEventListener('alar:go', () => order.push('navigated'))
  await startLive('mock', vi.fn(), draw)
  await socket.batch(
    { id: 'a', name: 'draw_on_board', args: { request: 'Show a wave' } },
    { id: 'b', name: 'add_work', args: { title: 'Waves', due: 'tomorrow' } },
    { id: 'c', name: 'whats_due' },
    { id: 'd', name: 'remove_task', args: {} },
    { id: 'e', name: 'open', args: { place: 'plan' } },
  )
  expect(draw).toHaveBeenCalledWith('Show a wave')
  expect(getState().tasks[0].subjectId).toBe('phy')
  const responses = JSON.parse(socket.send.mock.calls[0][0]).toolResponse.functionResponses
  expect(responses.map((r: { id: string }) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  expect(responses[2].response.result).toContain('Waves')
  expect(responses[3].response.result).toBe("I can't do that yet.")
  expect(order).toEqual(['sent'])
  await socket.batch({ id: 'f', name: 'open', args: { place: 'work' } })
  expect(order).toEqual(['sent', 'sent', 'closed', 'navigated'])
  expect(fetch).toHaveBeenCalledOnce()
})

test('make notes shortcut: turns "notes of what we discussed" into make_notes, leaves topic asks alone', () => {
    for (const q of ['Make a note of everything that we have discussed', 'make notes from this board', 'turn this into notes', 'Blob, write notes of what we talked about'])
      expect(agentCommand(q)?.name).toBe('make_notes')
    for (const q of ['make notes on photosynthesis', 'make flashcards on the heart', 'find osmosis in my notes'])
      expect(agentCommand(q)?.name).not.toBe('make_notes')
})
