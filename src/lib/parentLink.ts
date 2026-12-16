import qrcode from 'qrcode-generator'
import type { BlobLook } from './blobLook'
import { addLocalDays, startOfLocalDay, weeklyFocusDays } from './calendar'
import type { AppState, Mark, QuizAttempt, Subject, Task, ThemeName } from './types'

export const PARENT_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // 31 unambiguous chars: no 0/O, 1/I/L
const LINK_STORAGE_KEY = 'alar.parent.link.v1'

export interface ParentLinkRecord {
  code: string
  key: string
  updatedAt: number
}

export interface ParentSnapshot {
  version: 1
  updatedAt: number
  studentName: string
  blobName: string
  theme: ThemeName
  look?: BlobLook
  isSample?: boolean
  subjects: Subject[]
  marks: Mark[]
  tasks: Omit<Task, 'sourceIds'>[]
  focusLog: AppState['focusLog']
  attempts: QuizAttempt[]
}

export type ParentRoute =
  | { mode: 'none' }
  | { mode: 'local' }
  | { mode: 'enter' }
  | { mode: 'code'; code: string }

/** Normalize a parent code to XXX-XXX using the unambiguous alphabet, or return null if invalid. */
export function normalizeParentCode(raw: string): string | null {
  const clean = raw.trim().toUpperCase().replace(/[\s-]+/g, '')
  if (clean.length !== 6) return null
  for (let i = 0; i < 6; i++) {
    if (!PARENT_ALPHABET.includes(clean[i])) return null
  }
  return `${clean.slice(0, 3)}-${clean.slice(3)}`
}

export function isValidParentCode(raw: string): boolean {
  return normalizeParentCode(raw) !== null
}

/** Gently format typed code input as XXX-XXX while the parent types. */
export function formatCodeInput(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
  if (clean.length <= 3) return clean
  return `${clean.slice(0, 3)}-${clean.slice(3)}`
}

/** Parse window.location.hash for parent routes (#parent, #parent=enter, #parent=K7M-4QX). */
export function parseParentHash(hash: string): ParentRoute {
  const h = hash.trim()
  if (h === '#parent') return { mode: 'local' }
  if (!h.startsWith('#parent=')) return { mode: 'none' }
  const raw = decodeURIComponent(h.slice('#parent='.length)).trim()
  if (!raw || raw.toLowerCase() === 'enter') return { mode: 'enter' }
  return { mode: 'code', code: raw }
}

/** Plain numeric date: DD/MM/YYYY, e.g. 14/12/2026. */
export function formatNumericDate(ms: number): string {
  const d = new Date(ms)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

/** Plain numeric date or range: 14/12/2026 or 14/12/2026 – 20/12/2026. */
export function formatNumericDateRange(startMs: number, endMs?: number): string {
  if (endMs === undefined || startOfLocalDay(endMs) <= startOfLocalDay(startMs)) {
    return formatNumericDate(startMs)
  }
  return `${formatNumericDate(startMs)} – ${formatNumericDate(endMs)}`
}

/** Plain numeric month header: MM/YYYY, e.g. 12/2026. */
export function formatNumericMonth(year: number, monthIndex: number): string {
  return `${String(monthIndex + 1).padStart(2, '0')}/${year}`
}

/** Format focus minutes as compact hours, e.g. 120 -> "2 hrs", 90 -> "1.5 hrs", 60 -> "1 hr". */
export function formatHours(minutes: number): string {
  const safe = Math.max(0, Number.isFinite(minutes) ? minutes : 0)
  const hrs = Math.round((safe / 60) * 10) / 10
  if (hrs === 1) return '1 hr'
  return `${hrs} hrs`
}

export interface SubjectImprovement {
  subject: Subject
  first: Mark | null
  latest: Mark | null
  delta: number | null
  count: number
  line: string
}

/** Compute first mark, latest mark, and change per subject for the Parent view Improvements section. */
export function subjectImprovements(subjects: Subject[], marks: Mark[]): SubjectImprovement[] {
  return subjects.map((subject) => {
    const sorted = marks
      .filter((m) => m.subjectId === subject.id)
      .sort((a, b) => a.at - b.at)
    if (sorted.length === 0) {
      return { subject, first: null, latest: null, delta: null, count: 0, line: `${subject.name}: no marks yet` }
    }
    const first = sorted[0]
    const latest = sorted[sorted.length - 1]
    if (sorted.length === 1) {
      return {
        subject,
        first,
        latest,
        delta: 0,
        count: 1,
        line: `${subject.name} ${latest.percent}% (1 mark)`,
      }
    }
    const delta = latest.percent - first.percent
    const change = delta > 0 ? `up ${delta}` : delta < 0 ? `down ${Math.abs(delta)}` : 'no change'
    return {
      subject,
      first,
      latest,
      delta,
      count: sorted.length,
      line: `${subject.name} ${first.percent}% to ${latest.percent}% (${change})`,
    }
  })
}

export interface FocusComparison {
  thisWeekMinutes: number
  lastWeekMinutes: number
  deltaMinutes: number
  line: string
}

/** Compare focus hours this week (Mon-Sun) against last week. */
export function focusWeekComparison(focusLog: AppState['focusLog'] | undefined, now = Date.now()): FocusComparison {
  const thisWeekMinutes = weeklyFocusDays(focusLog, now).reduce((sum, d) => sum + d.minutes, 0)
  const lastWeekMinutes = weeklyFocusDays(focusLog, addLocalDays(now, -7)).reduce((sum, d) => sum + d.minutes, 0)
  const deltaMinutes = thisWeekMinutes - lastWeekMinutes
  const thisHrs = Math.round((thisWeekMinutes / 60) * 10) / 10
  const lastHrs = Math.round((lastWeekMinutes / 60) * 10) / 10
  const diffHrs = Math.round((thisHrs - lastHrs) * 10) / 10
  const absHrs = Math.abs(diffHrs)
  const unit = absHrs === 1 ? 'hr' : 'hrs'
  let change = 'same as last week'
  if (diffHrs > 0) change = `up ${absHrs} ${unit}`
  else if (diffHrs < 0) change = `down ${absHrs} ${unit}`
  const line =
    thisWeekMinutes === 0 && lastWeekMinutes === 0
      ? 'Focus: 0 hrs this week, 0 hrs last week'
      : `Focus: ${formatHours(thisWeekMinutes)} this week vs ${formatHours(lastWeekMinutes)} last week (${change})`
  return { thisWeekMinutes, lastWeekMinutes, deltaMinutes, line }
}

export function isSampleStudent(s: AppState): boolean {
  return s.settings.studentName.trim() === 'Sample Student'
}

/**
 * Build a minimal parent-safe snapshot of AppState.
 * Never includes sources, note text, boards, drawings, files, questions, or archive items.
 */
export function buildParentSnapshot(s: AppState, now = Date.now()): ParentSnapshot {
  const look = s.settings.look
    ? {
        eyes: s.settings.look.eyes,
        glasses: s.settings.look.glasses,
        hair: s.settings.look.hair,
        hat: s.settings.look.hat,
        extra: s.settings.look.extra,
      }
    : undefined

  return {
    version: 1,
    updatedAt: now,
    studentName: s.settings.studentName,
    blobName: s.settings.blobName,
    theme: s.settings.theme,
    ...(look ? { look } : {}),
    isSample: isSampleStudent(s),
    subjects: s.subjects.map((sub) => ({
      id: sub.id,
      name: sub.name,
      color: sub.color,
      mode: sub.mode,
      ...(sub.chapters?.length ? { chapters: [...sub.chapters] } : {}),
    })),
    marks: s.marks.map((m) => ({
      id: m.id,
      subjectId: m.subjectId,
      label: m.label,
      percent: m.percent,
      at: m.at,
    })),
    tasks: s.tasks.map((t) => ({
      id: t.id,
      subjectId: t.subjectId,
      title: t.title,
      kind: t.kind,
      ...(t.customKind ? { customKind: t.customKind } : {}),
      due: t.due,
      ...(t.endDue !== undefined ? { endDue: t.endDue } : {}),
      done: t.done,
      ...(t.doneAt !== undefined ? { doneAt: t.doneAt } : {}),
      ...(t.chapter ? { chapter: t.chapter } : {}),
      ...(t.chapters?.length ? { chapters: [...t.chapters] } : {}),
      ...(typeof t.blob === 'boolean' ? { blob: t.blob } : {}),
      ...(t.fromTask ? { fromTask: t.fromTask } : {}),
    })),
    focusLog: (s.focusLog ?? []).map((f) => ({
      subjectId: f.subjectId,
      minutes: f.minutes,
      at: f.at,
      ...(f.planned !== undefined ? { planned: f.planned } : {}),
      ...(typeof f.completed === 'boolean' ? { completed: f.completed } : {}),
    })),
    attempts: (s.attempts ?? []).map((a) => ({
      id: a.id,
      subjectId: a.subjectId,
      topic: a.topic,
      score: a.score,
      total: a.total,
      hard: a.hard,
      at: a.at,
    })),
  }
}

/** Convert a ParentSnapshot into an AppState compatible with parentFacts, parentWeekSummary, and Parent view. */
export function snapshotToAppState(snap: ParentSnapshot): AppState {
  return {
    version: 1,
    settings: {
      studentName: snap.studentName,
      blobName: snap.blobName,
      theme: snap.theme,
      answerStyle: 'friendly',
      voice: false,
      minutesToday: 60,
      onboarded: true,
      ...(snap.look ? { look: snap.look } : {}),
    },
    subjects: snap.subjects,
    sources: [],
    tasks: snap.tasks,
    questions: [],
    attempts: snap.attempts ?? [],
    marks: snap.marks,
    focusLog: snap.focusLog,
    archive: [],
    journeys: {},
    xp: 0,
    rating: 800,
  }
}

/** Generate a single SVG path string and module size for a crisp black-on-white QR code. */
export function qrSvgData(text: string): { size: number; path: string } {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  const parts: string[] = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.isDark(r, c)) parts.push(`M${c} ${r}h1v1h-1z`)
    }
  }
  return { size, path: parts.join('') }
}

// ---------- Local link persistence & sync ----------
const linkSubs = new Set<() => void>()
let cachedLink: ParentLinkRecord | null | undefined

function readStoredLink(): ParentLinkRecord | null {
  try {
    const raw = localStorage.getItem(LINK_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ParentLinkRecord>
    if (
      typeof parsed?.code === 'string' &&
      isValidParentCode(parsed.code) &&
      typeof parsed.key === 'string' &&
      parsed.key.length === 64
    ) {
      return {
        code: normalizeParentCode(parsed.code)!,
        key: parsed.key,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      }
    }
  } catch {
    /* ignore storage issues */
  }
  return null
}

export function getParentLink(): ParentLinkRecord | null {
  if (cachedLink === undefined) cachedLink = readStoredLink()
  return cachedLink
}

export function setParentLink(link: ParentLinkRecord | null) {
  cachedLink = link
  try {
    if (link) localStorage.setItem(LINK_STORAGE_KEY, JSON.stringify(link))
    else localStorage.removeItem(LINK_STORAGE_KEY)
  } catch {
    /* ignore storage issues */
  }
  linkSubs.forEach((fn) => fn())
}

export function subscribeParentLink(fn: () => void): () => void {
  linkSubs.add(fn)
  return () => linkSubs.delete(fn)
}

export function parentShareUrl(code: string): string {
  const norm = normalizeParentCode(code) ?? code
  return `${location.origin}/#parent=${norm}`
}

export function parentAddressLabel(): string {
  return location.host || location.origin
}

export async function createParentLink(s: AppState): Promise<ParentLinkRecord> {
  const snapshot = buildParentSnapshot(s)
  const r = await fetch('/api/parent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(snapshot),
  })
  if (!r.ok) {
    let msg = 'Could not create parent link'
    try {
      const j = (await r.json()) as { error?: string }
      if (j.error) msg = j.error
    } catch { /* ignore */ }
    throw new Error(msg)
  }
  const data = (await r.json()) as ParentLinkRecord
  setParentLink(data)
  return data
}

export async function syncParentLink(link: ParentLinkRecord, s: AppState): Promise<{ ok: boolean; gone?: boolean }> {
  const snapshot = buildParentSnapshot(s)
  const r = await fetch(`/api/parent/${encodeURIComponent(link.code)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-parent-key': link.key,
    },
    body: JSON.stringify(snapshot),
  }).catch(() => null)
  if (!r) return { ok: false }
  if (r.status === 404 || r.status === 403) {
    setParentLink(null)
    return { ok: false, gone: true }
  }
  if (!r.ok) return { ok: false }
  try {
    const data = (await r.json()) as { updatedAt?: number }
    if (typeof data.updatedAt === 'number') {
      setParentLink({ ...link, updatedAt: data.updatedAt })
    }
  } catch { /* ignore */ }
  return { ok: true }
}

export async function unlinkParent(link: ParentLinkRecord): Promise<void> {
  try {
    await fetch(`/api/parent/${encodeURIComponent(link.code)}`, {
      method: 'DELETE',
      headers: { 'x-parent-key': link.key },
    })
  } catch {
    /* clear locally even if server unreachable */
  }
  setParentLink(null)
}

export async function fetchParentSnapshot(
  rawCode: string,
): Promise<{ ok: true; snapshot: ParentSnapshot; code: string } | { ok: false; status: number; message: string }> {
  const code = normalizeParentCode(rawCode)
  if (!code) {
    return { ok: false, status: 400, message: 'Check the 6-character code and try again.' }
  }
  const r = await fetch(`/api/parent/${encodeURIComponent(code)}`, { cache: 'no-store' }).catch(() => null)
  if (!r) return { ok: false, status: 0, message: 'Could not reach Alar right now. Try again in a moment.' }
  if (r.status === 429) return { ok: false, status: 429, message: 'Too many attempts. Wait a few minutes and try again.' }
  if (r.status === 404) return { ok: false, status: 404, message: 'No linked student found for that code.' }
  if (!r.ok) return { ok: false, status: r.status, message: 'Could not load this parent link.' }
  try {
    const snapshot = (await r.json()) as ParentSnapshot
    return { ok: true, snapshot, code }
  } catch {
    return { ok: false, status: 500, message: 'Could not read the student data.' }
  }
}
