// Blob's plan as a card on the board, like an agent asking permission in a chat. The card is pinned (locked) and
// keeps the whole plan in its data, so Approve, Not now and Undo work after a reload too.
import { getCommonBounds } from '@excalidraw/excalidraw'
import { convertToExcalidrawElements } from '../anim/boardConvert'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'
import { BLOB_INK, fit, plainMaths, YOU_INK } from '../anim/boardHand'
import { kindLabel } from './calendar'
import { applyEvents, applyPlan, sessionsFor, undoEvents, undoPlan, type ChapterUndo, type Proposal } from './organise'
import { getState, uid } from './store'
import { setPlan } from './plan'
import type { StudyPlan } from './types'

export type JobStatus = 'waiting' | 'done' | 'declined' | 'undone'
export interface JobData { jobId: string; subjectId: string; proposal: Proposal; status: JobStatus; undo?: string[] | ChapterUndo | { plan?: StudyPlan } }

const W = 600, PAD = 24, ROOM = 64 // card width, padding, space left at the bottom for the buttons
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const wrap = (t: string, n = 58) => t.split(' ').reduce<string[]>((ls, w) => (ls.length && (ls[ls.length - 1] + ' ' + w).length <= n ? [...ls.slice(0, -1), ls[ls.length - 1] + ' ' + w] : [...ls, w]), []).join('\n')

/** The plan in plain lines, as Blob writes it on the card. */
export function proposalLines(p: Proposal): { heading: string; lines: string[] } {
  const s = getState()
  if (p.what === 'calendar') return {
    heading: 'Add to your calendar',
    lines: p.events.map((e, i) => {
      const n = sessionsFor(e)
      const sub = s.subjects.find((x) => x.id === e.subjectId)?.name
      return `${i + 1}. ${e.title}: ${day(e.due)}, ${kindLabel(e.kind)}${sub ? `, ${sub}` : ''}${e.chapters ? ` (${e.chapters.join(', ')})` : ''}${n ? `. Plus ${n} study session${n === 1 ? '' : 's'} before it` : ''}`
    }),
  }
  if (p.what === 'plan') return { heading: `${p.study.goal}, step by step`, lines: [...(p.study.about ? [p.study.about] : []), ...p.study.steps.map((x, i) => `${i + 1}. ${x.title}`)] }
  const title = new Map(s.sources.map((n) => [n.id, n.title]))
  return { heading: 'Sort your notes into chapters', lines: p.plan.chapters.map((c, i) => `${i + 1}. ${c.name}: ${c.ids.map((id) => title.get(id)).join(', ')}`) }
}

/** The card, top-left at (x, y): a pinned group of a box, Blob's heading and the plan. */
export function jobElements(p: Proposal, subjectId: string, x: number, y: number) {
  const { heading, lines } = proposalLines(p)
  const jobId = uid(), groupIds = [uid()]
  const data: JobData = { jobId, subjectId, proposal: p, status: 'waiting' }
  const sk: Record<string, unknown>[] = [
    { type: 'text', x: x + PAD, y: y + PAD, text: `Blob's plan: ${heading}`, fontSize: 20, strokeColor: BLOB_INK },
  ]
  let ty = y + PAD + 44
  if (p.note) { // what Blob assumed, so the student can catch a wrong guess before approving
    const t = wrap(p.note, 64)
    sk.push({ type: 'text', x: x + PAD, y: ty - 6, text: t, fontSize: 16, strokeColor: YOU_INK })
    ty += t.split('\n').length * 21 + 8
  }
  ty += 6
  for (const l of lines) {
    const t = wrap(plainMaths(l))
    sk.push({ type: 'text', x: x + PAD, y: ty, text: t, fontSize: 18, strokeColor: '#1e1e1e' })
    ty += t.split('\n').length * 24 + 10
  }
  sk.unshift({ type: 'rectangle', x, y, width: W, height: ty - y + ROOM, strokeColor: BLOB_INK, backgroundColor: 'transparent', roundness: { type: 3 }, customData: data })
  return fit(convertToExcalidrawElements(sk.map((e) => ({ ...e, groupIds, locked: true })) as never))
}

/** Plan cards on the board, with where their buttons go on screen. */
export function jobButtons(board: readonly ExcalidrawElement[], st: AppState) {
  return board.flatMap((box) => {
    const data = box.customData as JobData | undefined
    if (box.isDeleted || box.type !== 'rectangle' || !data?.jobId) return []
    const [left, top, , bottom] = getCommonBounds([box])
    const edge = (left + st.scrollX) * st.zoom.value
    // Buttons stay at touch size when the canvas zooms out. Below 90%
    // the reserved space shrinks too far, so place them just below the card.
    const inset = data.proposal.what === 'calendar' && st.zoom.value < .9 ? -6 : (ROOM - 14) * st.zoom.value
    return [{ id: box.id, data, edge, top: (top + st.scrollY) * st.zoom.value,
      x: edge + PAD * st.zoom.value, y: (bottom + st.scrollY) * st.zoom.value - inset }]
  })
}

/** Approve, decline or undo: do it, and return the card's new data. */
export function actOnJob(data: JobData, act: 'approve' | 'decline' | 'undo'): JobData {
  const p = data.proposal
  if (act === 'decline') return { ...data, status: 'declined' }
  if (act === 'approve' && data.status === 'waiting') {
    if (p.what === 'plan') { const plan = setPlan(data.subjectId, p.study); dispatchEvent(new CustomEvent('alar:plan', { detail: { subjectId: data.subjectId } })); return { ...data, status: 'done', undo: { plan } } }
    return { ...data, status: 'done', undo: p.what === 'calendar' ? applyEvents(p.events) : applyPlan(data.subjectId, p.plan) }
  }
  if (act === 'undo' && data.status === 'done' && data.undo) {
    if (p.what === 'plan') setPlan(data.subjectId, (data.undo as { plan?: StudyPlan }).plan)
    else if (p.what === 'calendar') undoEvents(data.undo as string[]); else undoPlan(data.subjectId, data.undo as ChapterUndo)
    return { ...data, status: 'undone', undo: undefined }
  }
  return data
}

/** What the card says after the student chose. */
export function jobStatus(data: JobData): string {
  const p = data.proposal
  if (data.status === 'declined') return 'You said not now.'
  if (data.status === 'undone') return 'Undone.'
  if (data.status !== 'done') return ''
  if (p.what === 'chapters') return `Done: sorted into ${p.plan.chapters.length} chapters.`
  if (p.what === 'plan') return 'Done: it is in your Plan, on the right.'
  const sessions = p.events.reduce((n, e) => n + sessionsFor(e), 0)
  return `Done: on your calendar${sessions ? `, with ${sessions} study sessions` : ''}.`
}
