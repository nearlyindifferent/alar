import * as chrono from 'chrono-node'
import { addCalendarTask, parseTask, removeTask, toggleTask } from './actions'
import { excerpt, sourcesFor } from './blob'
import { addLocalDays, formatDefaultTitle, shortChapterName, startOfLocalDay } from './calendar'
import { planByRules, setPlan, toggleStep } from './plan'
import { settingsCommand } from './settingsCommand'
import { getState } from './store'
import { chaptersOf } from './subjects'
import type { Subject } from './types'

export type AgentAction = { name: string; args: Record<string, unknown> }
export type AgentNotice = { text: string; boardId?: string; undo?: () => boolean }
export type FocusRequest = { boardId?: string; minutes?: number; result?: string }
export type AgentContext = {
  subjectId?: string
  boardId?: string
  zoom?: (factor: number) => void
  onDraw?: (request: string) => string
  onNotes?: () => string
  endCall?: (after?: () => void) => void
  notify?: (notice: AgentNotice) => void
}

const unknown = "I can't do that yet."
const tools = new Set(['open', 'add_work', 'tick_work', 'whats_due', 'how_am_i_doing', 'make_plan',
  'tick_plan_step', 'start_focus', 'stop_focus', 'change_setting', 'find_in_notes', 'end_call', 'draw_on_board', 'make_notes'])
const clean = (s: string) => s.replace(/[\u2014]/g, ', ').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim()
const key = (s: string) => s.trim().toLowerCase()
const subjectKey = (s: string) => key(s).replace(/^maths?$/, 'mathematics')
const dateLabel = (ms: number) => new Date(ms).toLocaleDateString('en-GB',
  ms < addLocalDays(startOfLocalDay(Date.now()), 7) ? { weekday: 'long' } : { day: 'numeric', month: 'short' })

function emit(name: string, detail?: unknown) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('alar:' + name, { detail }))
}

// Prefer a whole name. A partial name must identify exactly one item.
function named<T>(items: T[], title: (item: T) => string, words: string) {
  if (!words) return
  const q = key(words)
  const exact = items.filter(x => key(title(x)) === q)
  const hits = exact.length || q.length < 3 ? exact : items.filter(x => key(title(x)).includes(q))
  if (hits.length === 1) return hits[0]
}

function subjectFor(name: string) {
  return named(getState().subjects, x => subjectKey(x.name), subjectKey(name))
}

function openPlace(place: string, sub: Subject | undefined, chapter: string, title: string, scoped: boolean, ctx: AgentContext) {
  const go = (event: string, detail: unknown, label: string, leaving = true) => {
    const navigate = () => emit(event, detail)
    if (leaving && ctx.endCall) ctx.endCall(navigate)
    else navigate()
    return 'Opened ' + label + '.'
  }
  const where = key(place).replace(/_/g, ' ').replace(/^(my |the )/, '')
  if (where === 'subjects' || where === 'home') return go('go', { page: 'subjects' }, 'My subjects')
  if (where === 'work' || where === 'calendar') return go('go', { page: 'work' }, 'My work')
  if (where === 'profile') return go('go', { page: 'profile' }, 'Profile')
  if (where === 'plan' || where === 'plan panel') {
    if (!sub) return 'Which subject is the plan for?'
    return go('plan', { subjectId: sub.id }, sub.name + ' plan', sub.id !== ctx.subjectId)
  }
  if (where === 'learn') {
    if (chapter) {
      const chapters = (scoped ? [sub!] : getState().subjects).flatMap(x =>
        chaptersOf(x.id).map(name => ({ subjectId: x.id, name })))
      const match = (list: typeof chapters) => named(list, x => x.name, chapter) ?? named(list, x => shortChapterName(x.name), chapter)
      const hit = match(chapters.filter(x => x.subjectId === sub?.id)) ?? match(chapters)
      if (!hit) return 'Which chapter should I open in Learn?'
      return go('learn', { subjectId: hit.subjectId, chapter: hit.name }, 'Learn for ' + hit.name)
    }
    return sub ? go('learn', { subjectId: sub.id }, 'Learn for ' + sub.name) : 'Which subject should I open in Learn?'
  }
  const target = where === 'subject' ? (scoped ? sub : undefined) : subjectFor(place)
  if (target) return go('go', { subjectId: target.id }, target.name)
  if (where === 'subject') return 'Which subject should I open?'
  const explicit = ['note', 'board', 'page'].includes(where)
  const notes = sourcesFor(getState(), scoped ? sub?.id : undefined)
    .filter(x => where !== 'page' || x.kind === 'page')
  const query = explicit ? title : place
  const find = (list: typeof notes) => named(list, x => x.title, query)
  const note = find(notes.filter(x => x.subjectId === sub?.id)) ?? find(notes)
  if (!note) return 'I could not find that. Can you give me the full name?'
  return go('open', note.id, note.title, note.id !== ctx.boardId)
}

function searchNotes(query: string, subjectId?: string) {
  if (!query) return 'What should I look for in your notes?'
  const terms = [...new Set(key(query).split(/\s+/).filter(w => !/^(a|the|of|in|is|and|for|on|about)$/.test(w)))]
  let best = '', score = 0
  for (const note of sourcesFor(getState(), subjectId)) {
    const text = excerpt(note.text, query, 3000)
    for (const line of text.split(/\n+|(?<=[.!?])\s+/)) {
      if (!line.trim() || /^You: /i.test(line)) continue
      const low = key(line)
      const hits = terms.filter(w => low.includes(w))
      const rank = (low.includes(key(query)) ? 5 : 0) + hits.length * 2 + Number(key(note.title).includes(key(query)))
      if (rank <= score) continue
      score = rank
      const start = Math.max(0, low.indexOf(hits[0] ?? '') - 55)
      best = note.title + ': ' + (start ? '…' : '') + line.slice(start, start + 190).trim() + (line.length > start + 190 ? '…' : '')
    }
  }
  return best || 'I could not find that in your notes.'
}

/** The only entry point for actions from Live, board JSON and local commands.
 * Undo is a UI callback, never a callable tool. */
export function runTool(name: string, args: unknown, ctx: AgentContext = {}): string {
  try {
    let undo: AgentNotice['undo']
    const execute = () => {
      if (!tools.has(name) || !args || typeof args !== 'object' || Array.isArray(args)) return unknown
      const a = args as Record<string, unknown>
      const str = (k: string, max = 120) => {
        const v = a[k]
        if (v === undefined) return ''
        if (typeof v !== 'string' || !clean(v) || v.length > max) throw new Error('Invalid argument')
        return clean(v)
      }
      const s = getState()
      const subject = str('subject')
      const sub = subject ? subjectFor(subject) : s.subjects.find(x => x.id === ctx.subjectId)
      if (subject && !sub) return 'I could not find that subject. What is its full name?'
      switch (name) {
        case 'open':
          return openPlace(str('place'), sub, str('chapter'), str('title'), !!subject, ctx)
        case 'add_work': {
          const kind = str('kind') || 'homework'
          if (kind !== 'homework' && kind !== 'test' && kind !== 'exam' && kind !== 'study') return unknown
          if (!sub) return 'Which subject is that for?'
          const due = str('due', 80)
          const parsed = parseTask(due, s, new Date(), sub.id)
          if (!parsed.matchedDate || !Number.isFinite(parsed.due) || parsed.due < Date.now()) return 'When is it due?'
          const title = str('title') || formatDefaultTitle(sub.name, kind, [])
          const task = addCalendarTask({ subjectId: sub.id, title, kind, due: parsed.due })
          if (!task) return unknown
          // Compare values so a tick followed by its own Undo still allows undoing the addition.
          const created = JSON.stringify(getState().tasks.filter(t => t === task || t.fromTask === task.id))
          undo = () => {
            const current = getState().tasks.filter(t => t.id === task.id || t.fromTask === task.id)
            if (JSON.stringify(current) !== created) return false
            removeTask(task.id)
            return true
          }
          return 'Added ' + title + ', due ' + dateLabel(task.due) + '.'
        }
        case 'tick_work': {
          const title = str('title')
          const tasks = s.tasks.filter(t => !subject || t.subjectId === sub?.id)
          const find = (list: typeof tasks) => named(list, x => x.title, title)
          const task = find(tasks) ?? find(tasks.filter(t => t.subjectId === sub?.id))
          if (!task) return 'Which task do you mean? Give me its full title.'
          if (task.done) return task.title + ' is already done.'
          toggleTask(task.id)
          const ticked = getState().tasks.find(t => t.id === task.id)
          undo = () => !!ticked && getState().tasks.includes(ticked) && !!toggleTask(task.id)
          return 'Marked ' + task.title + ' done.'
        }
        case 'whats_due': {
          const now = Date.now()
          const due = s.tasks.filter(t => !t.done && !t.fromTask && (!subject || t.subjectId === sub?.id) &&
            t.due >= now && t.due <= addLocalDays(now, 7)).sort((a, b) => a.due - b.due)
          if (!due.length) return 'Nothing is due in the next seven days.'
          const lines = due.slice(0, 3).map(t => t.title + ' on ' + dateLabel(t.due))
          if (due.length > 3) lines.push('and ' + (due.length - 3) + ' more')
          return 'Due this week: ' + lines.join(', ') + '.'
        }
        case 'how_am_i_doing': {
          const steps = sub ? sub.plan?.steps ?? [] : s.subjects.flatMap(x => x.plan?.steps ?? [])
          const progress = steps.length ? steps.filter(x => x.done).length + ' of ' + steps.length + ' plan steps done' : 'no plan yet'
          const marks = s.marks.filter(m => !subject || m.subjectId === sub?.id).sort((a, b) => b.at - a.at)
            .slice(0, 3).map(m => (s.subjects.find(x => x.id === m.subjectId)?.name ?? m.label) + ' ' + m.percent + '%')
          return 'You have ' + s.xp + ' XP and ' + progress + '. ' + (marks.length ? 'Recent marks: ' + marks.join(', ') + '.' : 'No marks yet.')
        }
        case 'make_plan': {
          const goal = str('goal', 80)
          if (!goal || !sub) return 'What subject and goal should I plan for?'
          const plan = planByRules('Study plan for ' + goal, goal)
          const previous = setPlan(sub.id, plan)
          undo = () => {
            if (JSON.stringify(getState().subjects.find(x => x.id === sub.id)?.plan) !== JSON.stringify(plan)) return false
            setPlan(sub.id, previous)
            return true
          }
          openPlace('plan', sub, '', '', true, ctx)
          return 'Made a study plan for ' + plan.goal + '.'
        }
        case 'tick_plan_step': {
          if (!sub?.plan) return 'Make a study plan first.'
          const steps = sub.plan.steps
          const step = typeof a.step === 'number' && Number.isInteger(a.step) ? steps[a.step - 1] : named(steps, x => x.title, str('title'))
          if (!step) return 'Which plan step should I tick?'
          if (step.done) return 'That step is already done.'
          toggleStep(sub.id, step.id)
          const ticked = getState().subjects.find(x => x.id === sub.id)?.plan?.steps.find(x => x.id === step.id)
          undo = () => {
            if (!ticked || !getState().subjects.find(x => x.id === sub.id)?.plan?.steps.includes(ticked)) return false
            toggleStep(sub.id, step.id)
            return true
          }
          return 'Finished step ' + (steps.indexOf(step) + 1) + '.'
        }
        case 'start_focus':
        case 'stop_focus': {
          const request: FocusRequest = { boardId: ctx.boardId }
          if (name === 'start_focus') {
            const minutes = a.minutes
            if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 5 || minutes > 180) return 'Choose 5 to 180 whole minutes.'
            request.minutes = minutes
          }
          emit('focus', request)
          return request.result ?? (request.minutes ? 'Open a board to start focus.' : 'No focus timer is running.')
        }
        case 'change_setting': {
          const setting = settingsCommand(str('words', 80))
          if (setting?.zoom) ctx.zoom?.(setting.zoom)
          return setting?.say ?? unknown
        }
        case 'find_in_notes':
          return searchNotes(str('query'), subject ? sub?.id : undefined)
        case 'end_call':
          if (!ctx.endCall) return 'There is no call to end.'
          ctx.endCall()
          return 'Call ended. See you soon!'
        case 'make_notes':
          return ctx.onNotes ? ctx.onNotes() : 'Open a board first, then ask me to make notes from it.'
        case 'draw_on_board': {
          const request = a.request
          return typeof request === 'string' && request.trim() && request.length <= 2000 && ctx.onDraw
            ? ctx.onDraw(request) : 'You cannot draw right now.'
        }
        default: return unknown
      }
    }
    let result: string
    try { result = clean(execute()) } catch { result = unknown }
    const text = name === 'draw_on_board' ? result.split(';')[0] : result
    const notice = { text, undo, boardId: ctx.boardId }
    if (ctx.notify) ctx.notify(notice)
    else emit('action', notice)
    return result
  } catch {
    return unknown
  }
}

/** Only direct requests take the local shortcut. Leave teaching and multi-part asks to the board. */
export function agentCommand(text: string): AgentAction | null {
  const q = text.trim().replace(/^(?:hey )?blob[, ]+/i, '').replace(/^(?:(?:can|could|would|will) you |please )+/i, '')
    .replace(/[.!?]+$/, '').replace(/,? please$/i, '').trim()
  if (!q || q.length > 180 || /\band (then |also )?(add|open|tick|mark|start|stop|make|change|show)\b/i.test(q)) return null
  const action = (name: string, args: AgentAction['args'] = {}) => ({ name, args })
  if (/^(?:what(?:'s|’s| is) (?:due|coming up)|what do i have due|show (?:me )?(?:what's due|my deadlines))(?: (?:this week|in the next (?:7|seven) days))?$/i.test(q)) return action('whats_due')
  if (/^(?:how am i doing|how(?:'s| is) my progress|show (?:me )?my progress)$/i.test(q)) return action('how_am_i_doing')
  if (/^(?:end|stop|leave) (?:the |this |my )?call$|^hang up$/i.test(q)) return action('end_call')
  if (/^(?:stop|end|cancel) (?:the |my )?(?:focus(?: mode| session| timer)?|timer)$/i.test(q)) return action('stop_focus')
  const focus = q.match(/^(?:start (?:a |my |the )?)?(?:(\d+)[ -]?min(?:ute)?s? )?focus(?: mode| session| timer)?(?: (?:for )?(\d+) ?min(?:ute)?s?)?$/i)
  if (focus) return action('start_focus', { minutes: Number(focus[1] ?? focus[2] ?? 25) })
  // "Make a note of everything we discussed", "turn this into notes": the board's own Make notes.
  if (/^(?:make|write|take|create|save|turn|put|summari[sz]e)\b.*\bnotes?\b/i.test(q) && /\b(?:everything|all (?:of )?(?:this|that|it)|this board|the board|(?:what|things) we(?:'ve| have)? (?:discussed|talked|covered|done|learn(?:ed|t))|our (?:chat|talk|conversation|discussion)|(?:this|that|it) (?:in)?to notes?|(?:of|from) (?:this|that|it)$)/i.test(q)) return action('make_notes')
  const find = q.match(/^(?:find|search for|look up) (.+?) in (?:my )?notes$|^search (?:my )?notes for (.+)$/i)
  if (find) return action('find_in_notes', { query: find[1] ?? find[2] })
  const open = q.match(/^(?:open|go to|take me to|switch to) (?:the )?(.+)$/i)
  if (open) {
    const place = open[1]
    const subject = place.match(/^(?:my )?subject (.+)$/i)
    if (subject) return action('open', { place: 'subject', subject: subject[1] })
    const source = place.match(/^(?:my )?(note|board|page) (?:called |titled )?["']?(.+?)["']?$/i)
    if (source) return action('open', { place: source[1], title: source[2] })
    const learn = place.match(/^learn (?:for |in )?(.+)$/i)
    if (learn) {
      const chapter = learn[1].match(/^(.+?) (chapter \d+.*)$/i)
      if (chapter) return action('open', { place: 'learn', subject: chapter[1], chapter: chapter[2] })
      return action('open', subjectFor(learn[1]) ? { place: 'learn', subject: learn[1] } : { place: 'learn', chapter: learn[1] })
    }
    const plan = place.match(/^(?:my )?plan for (.+)$/i)
    if (plan) return action('open', { place: 'plan', subject: plan[1] })
    return action('open', { place })
  }
  const tick = q.match(/^(?:tick(?: off)?|complete|mark) (?:my |the )?(.+?)(?: (?:as )?(?:done|complete|completed))?$/i)
  if (tick && (!/^mark /i.test(q) || / (done|complete|completed)$/i.test(q))) {
    const step = tick[1].match(/^(?:plan )?step (\d+)$/i)
    return step ? action('tick_plan_step', { step: Number(step[1]) }) : action('tick_work', { title: tick[1] })
  }
  const plan = q.match(/^(?:(?:make|create|build|give|write)(?: me)? (?:a |my )?)?(?:study |revision )?plan (?:for|on|to learn|to study) (.+)$/i)
  if (plan && !/\b(calendar|week|schedule|timetable)\b/i.test(plan[1])) {
    const sub = subjectFor(plan[1])
    return action('make_plan', { goal: plan[1], ...(sub ? { subject: sub.name } : {}) })
  }
  const add = q.match(/^(?:add|schedule|set up) (?:my |a |an )?(.+)$/i)
  if (add && !/\band\b/i.test(add[1])) {
    const date = chrono.parse(add[1], new Date(), { forwardDate: true })[0]
    if (!date) return null
    const title = (add[1].slice(0, date.index) + add[1].slice(date.index + date.text.length)).trim().replace(/(?: (?:due|by|for|on|at))+$/i, '')
    const work = title.match(/^(?:(.+?) )?(homework|test|exam|study session)(?: (?:called |titled )?(.+))?$/i)
    if (!work) return null
    const forSubject = !work[1] && work[3]?.match(/^for (.+)$/i)
    const subject = forSubject ? forSubject[1] : work[1]
    const kind = key(work[2]).split(' ')[0]
    const label = (!forSubject && work[3]) || (subject ? subject[0].toUpperCase() + subject.slice(1) + ' ' + key(work[2]) : '')
    return action('add_work', { kind, due: date.text, ...(subject ? { subject } : {}), ...(label ? { title: label } : {}) })
  }
  if (settingsCommand(text, true)) return action('change_setting', { words: text.trim() })
  return null
}
