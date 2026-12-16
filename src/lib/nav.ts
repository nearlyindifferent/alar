import { useSyncExternalStore } from 'react'

export type Screen = 'today' | 'subjects' | 'subject' | 'work' | 'learning' | 'progress' | 'archive'
export interface Route {
  screen: Screen
  subjectId?: string
  sourceId?: string
  highlight?: string // sentence to highlight in a source (citation click)
  quiz?: { subjectId: string; topic?: string; count?: number; hard?: boolean }
}

let route: Route = { screen: 'today' }
const subs = new Set<() => void>()

export function go(r: Route) {
  route = r
  subs.forEach((f) => f())
}
export const useRoute = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => route,
  )

// Focus mode lives outside the route so it can sit over any screen.
let focus: { taskTitle: string; subjectId: string | null; startedAt: number } | null = null
const fsubs = new Set<() => void>()
export function setFocus(f: typeof focus) {
  focus = f
  fsubs.forEach((x) => x())
}
export const useFocus = () =>
  useSyncExternalStore(
    (f) => (fsubs.add(f), () => fsubs.delete(f)),
    () => focus,
  )

/** Lets a note or subject be dragged into the tab bar (Home opens it as a tab on drop). */
export const dragKey = (key: string) => ({ draggable: true, onDragStart: (e: { dataTransfer: DataTransfer }) => e.dataTransfer.setData('text/alar-tab', key) })
