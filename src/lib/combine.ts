// Combining two notes from the tab bar. Merge makes a new board with both notes' content; the originals stay as they are.
import type { Source } from './types'
import { addSource, updateNote } from './subjects'

type El = { x: number; y: number; width: number; height: number; isDeleted?: boolean; [k: string]: unknown }

/** b's elements moved so they start under a's, with a gap. Deleted elements are dropped. */
export function stackBelow(a: El[], b: El[], gap = 140): El[] {
  const live = (xs: El[]) => xs.filter((e) => !e.isDeleted)
  const A = live(a), B = live(b)
  if (!A.length || !B.length) return [...A, ...B]
  const aLeft = Math.min(...A.map((e) => e.x)), aBottom = Math.max(...A.map((e) => e.y + e.height))
  const bLeft = Math.min(...B.map((e) => e.x)), bTop = Math.min(...B.map((e) => e.y))
  const dx = aLeft - bLeft, dy = aBottom + gap - bTop
  return [...A, ...B.map((e) => ({ ...e, x: e.x + dx, y: e.y + dy }))]
}

const wrap = (text: string, width = 64) => text.split('\n').map((line) => {
  const out: string[] = []
  let cur = ''
  for (const w of line.split(' ')) { if ((cur + ' ' + w).trim().length > width && cur) { out.push(cur); cur = w } else cur = (cur + ' ' + w).trim() }
  return [...out, cur].join('\n')
}).join('\n')

/** A new board holding a, then b's title and content underneath. Returns its id. */
export async function mergeNotes(a: Source, b: Source): Promise<string> {
  const { convertToExcalidrawElements } = await import('@excalidraw/excalidraw') // big: only when merging
  const text = (t: string, y = 0, size = 20) => convertToExcalidrawElements([{ type: 'text', x: 0, y, text: t, fontSize: size, strokeColor: '#1e1e1e' } as never]) as unknown as El[]
  // A board that was never opened has no drawing yet: write its text as it would first appear.
  const els = (n: Source): El[] => (n.scene ? JSON.parse(n.scene) as El[] : text(wrap(n.text)))
  const title = text(b.title, 0, 28)
  const elements = stackBelow(els(a), stackBelow(title, els(b), 40))
  const id = addSource(a.subjectId, { title: `${a.title} + ${b.title}`, kind: 'text', text: `${a.text}\n\n${b.title}\n${b.text}` }, a.chapter)
  updateNote(id, { scene: JSON.stringify(elements), ...(a.files || b.files ? { files: { ...a.files, ...b.files } } : {}) })
  return id
}
