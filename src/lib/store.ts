import { useSyncExternalStore } from 'react'
import type { AppState } from './types'
import { sampleState } from './sample'
import { asSample } from './library'

const KEY = 'alar.state.v1'
const ARCHIVE_DAYS = 30

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as Partial<AppState>
      // Only trust saved data that has the parts every screen needs; anything else starts from the sample.
      if (s && s.version === 1 && s.settings && Array.isArray(s.subjects) && Array.isArray(s.sources) && Array.isArray(s.tasks)) {
        const cutoff = Date.now() - ARCHIVE_DAYS * 86_400_000
        return {
          ...(s as AppState),
          // A file being read when the page closed: keep what was read, drop the progress so it does not look stuck.
          sources: s.sources.map(asSample).map((x) => (x.reading ? { ...x, reading: undefined, text: x.text + '\n\n[Reading stopped when Alar was closed. Add the file again for the rest.]' } : x)),
          questions: Array.isArray(s.questions) ? s.questions : [],
          attempts: Array.isArray(s.attempts) ? s.attempts : [],
          marks: Array.isArray(s.marks) ? s.marks : [],
          focusLog: Array.isArray(s.focusLog) ? s.focusLog : [],
          archive: Array.isArray(s.archive) ? s.archive.filter((a) => a.archivedAt > cutoff) : [],
          understanding: Array.isArray(s.understanding) ? s.understanding : [],
          widgets: Array.isArray(s.widgets) ? s.widgets.filter((w): w is string => typeof w === 'string') : ['upcoming', 'week'],
          journeys: s.journeys && typeof s.journeys === 'object' ? s.journeys : {},
          xp: typeof s.xp === 'number' && Number.isFinite(s.xp) ? s.xp : 0,
          rating: typeof s.rating === 'number' && Number.isFinite(s.rating) ? s.rating : 800,
        }
      }
    }
  } catch {
    /* private mode or corrupt data: fall through to sample */
  }
  return sampleState(Date.now())
}

let state: AppState = load()
const subs = new Set<() => void>()

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: app keeps working in memory */
  }
}

export function getState() {
  return state
}

export function setState(fn: (s: AppState) => AppState) {
  state = fn(state)
  save()
  subs.forEach((f) => f())
}

export function useAlar<T>(pick: (s: AppState) => T): T {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => pick(state),
  )
}

export const resetToSample = () => setState(() => sampleState(Date.now()))

export const uid = () => Math.random().toString(36).slice(2, 10)
