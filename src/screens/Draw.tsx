import { AskInput } from '../components/AskInput'
import { FocusTimer, useFocusCommands } from '../components/FocusTimer'
import { useCallMotion } from '../anim/callMotion'
import { move, still } from '../anim/startMotion'
import { useAskPopup } from '../anim/askPopup'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaptureUpdateAction, Excalidraw, exportToBlob, getCommonBounds, newElementWith } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import '@excalidraw/excalidraw/index.css'
import { LiquidBlob } from '../anim/LiquidBlob'
import { MotionPaused } from '../anim/Gooey'
import { FlashCards } from '../anim/FlashCards'
import { useBoardMotion } from '../anim/boardMotion'
import { useJobMotion } from '../anim/jobMotion'
import { nameBoard } from '../anim/nameBoard'
import { BLOB_INK, boardLook, fit, handFont, isPaper, PAPER_GAP, plainMaths, YOU_INK } from '../anim/boardHand'
import { convertToExcalidrawElements } from '../anim/boardConvert'
import { currentQuiz, markElements, markingRequest, quizButtons, quizElements, quizzesOn, readMarks } from '../anim/boardQuiz'
import '../anim/board.css'
import { askBoard, askPage, makePicture, type Card, type Diagram } from '../lib/blob'
import { drawingSkeleton, flowLevels, INKS, type Drawing } from '../lib/sketch'
import { getState, setState, uid, useAlar } from '../lib/store'
import { addPage, updateNote } from '../lib/subjects'
import { jpeg, mdBlocks, pageText, sendToPage } from '../lib/page'
import { proposeCalendar, proposeChapters, wantsCalendar, wantsChapters } from '../lib/organise'
import { proposePlan, wantsPlan } from '../lib/plan'
import { actOnJob, jobButtons, jobElements, jobStatus, proposalLines, type JobData } from '../lib/boardJob'
import { logFocus } from '../lib/actions'
import { answerXp } from '../lib/journey'
import { canListen, say } from '../lib/voice'
import { useDictation, Waveform } from '../components/Dictation'
import { ArrowUp } from '../components/icons'
import { rehearsing, useBoardCall } from '../components/BoardCall'
import { pitchCommand } from '../lib/live'
import { agentCommand, runTool, type AgentContext } from '../lib/agent'
import { BlobSettings } from './BlobSettings'
import { openedFrom } from '../anim/blobMotion'
import { AtMenu, AtToken, applyAt, atPrompt, openLearnTab, useCloseOnOutside, type AtItem } from '../components/AtMenu'
import type { Source } from '../lib/types'
import type { Model3d } from '../lib/model3d'

const ModelViewer = lazy(() => import('../anim/ModelViewer'))
const BoardModel = lazy(() => import('../anim/BoardModel'))
const MODEL_LINK = 'alar:3d'

type El = { id: string; type: string; text?: string; x: number; y: number; width: number; height: number; isDeleted?: boolean }

/** How far down a new block must go so it touches nothing already on the board (with a 40px gap). */
function drop(block: readonly El[], board: readonly El[], gap = 40) {
  const box = (els: readonly El[]) => getCommonBounds(els as never) // [x1, y1, x2, y2], right for arrows and lines too
  const [bx1, by1, bx2, by2] = box(block)
  const others = board.filter((e) => !e.isDeleted).map((e) => box([e]))
  let dy = 0
  for (const [x1, y1, x2, y2] of others.sort((a, b) => a[1] - b[1])) {
    if (y1 >= by2 + dy + gap) break
    if (x1 < bx2 + gap && x2 > bx1 - gap && y2 > by1 + dy - gap) dy = y2 + gap - by1
  }
  return dy
}
/** Blob's own blocks arrive locked, so they can't be knocked about by accident. Right-click (long-press) to unlock. */
const lock = <T extends object>(els: readonly T[]) => els.map((e) => newElementWith(e as never, { locked: true } as never) as unknown as T)

/** Wrap long lines so text placed on the board stays readable. */
const wrap = (t: string, w = 64) => t.split('\n').flatMap((line) => {
  const out: string[] = []
  let cur = ''
  for (const word of line.split(' ')) {
    if ((cur + ' ' + word).trim().length > w && cur) { out.push(cur); cur = word } else cur = (cur + ' ' + word).trim()
  }
  return [...out, cur]
})

export { plainMaths } from '../anim/boardHand'

/** A note's text as hand-written text blocks on the board, one per paragraph. */
function seed(text: string) {
  text = plainMaths(text)
  let y = 0
  return fit(convertToExcalidrawElements(text.split(/\n{2,}/).filter((p) => p.trim()).map((p) => {
    const lines = wrap(p.trim())
    const el = { type: 'text' as const, x: 0, y, text: lines.join('\n'), fontSize: 20 }
    y += lines.length * 26 + 30
    return el
  })))
}

// Tools that put ink down, and the soft fill that goes with each ink.
const INKING = new Set(['freedraw', 'text', 'rectangle', 'ellipse', 'arrow', 'line'])
const SOFT: Record<string, string> = { [INKS.black]: '#f1f3f5', [INKS.blue]: '#dbe4ff', [INKS.red]: '#ffe3e3', [INKS.green]: '#d3f9d8', [INKS.orange]: '#ffe8cc', [INKS.purple]: '#e5dbff' }

/** Blob's answer as board elements: the words, then (if any) a diagram of boxes and arrows under them. */
export function answerElements(text: string, diagram: Diagram | undefined, x: number, y: number, drawing?: Drawing) {
  const lines = wrap(plainMaths(text), 56) // blue ink already says it is Blob, so no "Blob:" label
  const sk: Record<string, unknown>[] = [{ type: 'text', x, y, text: lines.join('\n'), fontSize: 20, strokeColor: BLOB_INK }]
  if (drawing) sk.push(...drawingSkeleton(drawing, x, y + lines.length * 26 + 40, drawing.size))
  else if (diagram) {
    const top = y + lines.length * 26 + 40
    const tag = uid()
    const id = (n: string) => `${tag}-${n}`
    const W = 190, H = 74, GAP = 140, ROW_GAP = 100, PER_ROW = 3, RX = 330, RY = 200
    const index = (nid: string) => diagram.nodes.findIndex((n) => n.id === nid)
    const degree = diagram.nodes.map((n) => diagram.edges.filter((e) => e.from === n.id || e.to === n.id).length)
    const hub = degree.indexOf(Math.max(...degree))
    // One box linked to all the others (a cell and its parts): the hub sits in the middle with the rest in a ring.
    // A flow (links all one way, like split -> parts -> answer): top to bottom, each step on its own row, so no
    // arrow runs through a box. Anything else: rows of 3 that snake, so a chain of steps wraps straight down.
    const ring = degree[hub] >= 3 && diagram.nodes.length <= 9 && degree[hub] === diagram.edges.length
    const level = !ring ? flowLevels(diagram) : null
    const rows = level && Math.max(...level) > 0 ? level.reduce<number[][]>((r, l, i) => ((r[l] ??= []).push(i), r), []) : null
    const flow = rows && rows.every((r) => r.length <= 4) ? rows : null
    const widest = flow ? Math.max(...flow.map((r) => r.length)) : 0
    const others = diagram.nodes.map((_, i) => i).filter((i) => i !== hub)
    const at = (i: number) => {
      if (flow) {
        const r = level![i], row = flow[r], FG = 70
        return { x: x + ((widest - row.length) * (W + FG)) / 2 + row.indexOf(i) * (W + FG), y: top + r * (H + 110) }
      }
      if (ring) {
        const cx = x + RX + W / 2, cy = top + RY + H / 2
        if (i === hub) return { x: cx - W / 2, y: cy - H / 2 }
        const t = -Math.PI / 2 + (2 * Math.PI * others.indexOf(i)) / others.length
        return { x: cx + RX * Math.cos(t) - W / 2, y: cy + RY * Math.sin(t) - H / 2 }
      }
      const row = Math.floor(i / PER_ROW), col = row % 2 ? PER_ROW - 1 - (i % PER_ROW) : i % PER_ROW
      return { x: x + col * (W + GAP), y: top + row * (H + ROW_GAP) }
    }
    diagram.nodes.forEach((n, i) => sk.push({ type: 'rectangle', id: id(n.id), ...at(i), width: W, height: H, strokeColor: BLOB_INK, backgroundColor: '#eef1ff', fillStyle: 'solid', roundness: { type: 3 }, label: { text: plainMaths(n.label), fontSize: 18, strokeColor: BLOB_INK } }))
    diagram.edges.forEach((e) => {
      // Each arrow runs along the line between the two box centres, from one box's edge to the other's,
      // with a little air at both ends, so it never crosses a box.
      const a = at(index(e.from)), b = at(index(e.to))
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1
      const edge = Math.min(dx ? W / 2 / Math.abs(dx) : Infinity, dy ? H / 2 / Math.abs(dy) : Infinity) * len + 6
      const ux = dx / len, uy = dy / len
      const from = { x: a.x + W / 2 + ux * edge, y: a.y + H / 2 + uy * edge }
      const span = len - 2 * edge
      sk.push({ type: 'arrow', x: from.x, y: from.y, width: ux * span, height: uy * span, strokeColor: BLOB_INK, start: { id: id(e.from) }, end: { id: id(e.to) }, ...(e.label ? { label: { text: plainMaths(e.label), fontSize: 14 } } : {}) })
    })
  }
  return fit(convertToExcalidrawElements(sk as never))
}

// Only send the student's drawing when the question is about it (or they selected something), so a stray scribble never gets read out.
const ABOUT_MINE = /\b(this|that|these|those|it|my|mine|here|above|below|check|mark|solve|wrote|written|drew|drawn|drawing|working|answer|read|correct|right|wrong|mistake)\b/i
/** Elements as a PNG data URL, so Blob can read drawings and handwriting. Undefined when there is nothing but text. */
async function pngOf(elements: readonly El[], crop?: ReturnType<typeof currentQuiz>): Promise<string | undefined> {
  if (!crop && !elements.some((e) => e.type !== 'text')) return undefined // text alone is already sent as text
  const frame = crop && convertToExcalidrawElements([{ type: 'frame', children: [],
    width: crop.right - crop.left + 20, height: crop.bottom - crop.top + 20 }])[0]
  const blob = await exportToBlob({ elements: elements as never, appState: { exportBackground: true, viewBackgroundColor: '#ffffff' },
    exportingFrame: crop && frame?.type === 'frame' ? { ...frame, x: crop.left - 10, y: crop.top - 10 } : undefined,
    files: null, mimeType: 'image/png', maxWidthOrHeight: crop ? 4096 : 2000 })
  return new Promise((res, reject) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = reject; r.readAsDataURL(blob) })
}

// Undoing the marks must not let the same sheet earn a second reward.
const rewarded = new Set<string>()

const I = (d: string) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
const TOOLS = [
  ['selection', 'Select', I('M6 3l12 8-5.5 1.5L10 18z')],
  ['freedraw', 'Pen', I('M4 20l3.5-.8L19 7.7 16.3 5 4.8 16.5zM14.5 6.8l2.7 2.7')],
  ['text', 'Text', I('M5 6h14M12 6v13')],
  ['rectangle', 'Box', I('M5 6h14a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z')],
  ['ellipse', 'Circle', I('M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z')],
  ['arrow', 'Arrow', I('M5 19L19 5M10 5h9v9')],
  ['eraser', 'Eraser', I('M8 20h11M4.5 15.5l9-9 6 6-7.5 7.5H8.5z')],
] as const
const HAND = I('M8 12V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-4.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-.5a6 6 0 01-5.1-2.8l-2.2-3.6a1.5 1.5 0 012.5-1.6L8 14') // its own button beside the tools: moving the board is used all the time

// firstAsk/firstSpoken/firstFocus: what the student started on the subject's start page before this board existed.
// onFirstAskDone: tells Home the start-page question is used up, so coming back to this tab does not ask it again.
type Props = { note: Source; subjectName: string; firstAsk?: string; firstSpoken?: boolean; firstFocus?: number; firstCall?: boolean; onFirstAskDone?: () => void }

/** A note is a board, and the board is the chat: write or draw anything, ask Blob at the bottom, and Blob writes its
 * answer (and diagrams) onto the board. Select something first to ask about just that part. Saves itself. */
export default function Draw({ note, subjectName, firstAsk, firstSpoken, firstFocus, firstCall, onFirstAskDone }: Props) {
  const blobName = useAlar((s) => s.settings.blobName)
  // Wait for the hand font before the first scene is measured, or the first lines are cut off.
  const [initial] = useState(() => handFont(note.scene ?? plainMaths(note.text)).then(() => ({ elements: fit((note.scene ? JSON.parse(note.scene) : seed(note.text)) as ReturnType<typeof seed>), appState: { viewBackgroundColor: isPaper() ? 'transparent' : '#ffffff', currentItemFontFamily: boardLook().family as never, currentItemRoughness: boardLook().roughness as never }, scrollToContent: true,
    files: Object.fromEntries(Object.entries(note.files ?? {}).map(([id, dataURL]) => [id, { id, dataURL, mimeType: 'image/jpeg', created: 0 }])) as never })))
  const last = useRef(note.scene ?? '')
  const timer = useRef(0)
  const api = useRef<ExcalidrawImperativeAPI | null>(null)
  const motion = useBoardMotion()
  const reveal = motion.focus
  const asked = useRef(false)
  const [tools, setTools] = useState(false)
  const [tool, setTool] = useState('selection')
  const [stroking, setStroking] = useState(false) // Blob holds still while the pen is down, so every frame goes to the stroke
  // While drawing, the ask bar folds into a small pill with just the mic and the call button. Tapping the pill opens it.
  const [barOpen, setBarOpen] = useState(false)
  useEffect(() => { setBarOpen(false) }, [tool])
  // The ask bar folds into a mic-and-call bubble while you draw, and springs back open when tapped
  const askForm = useRef<HTMLFormElement>(null)
  const askWidth = useRef(0)
  const PILL_TOOLS = ['freedraw', 'eraser', 'rectangle', 'ellipse', 'arrow', 'line', 'diamond']
  // An empty board starts like an empty chat: the ask bar in the middle, and a click anywhere writes.
  // The moment there is anything on it (or Blob is asked), the bar glides down and it is a normal board.
  const [empty, setEmpty] = useState(false)
  // The editor reports a blank canvas before placing a submitted question.
  // Keep the composer at its destination during that first paint.
  const [arriving, setArriving] = useState(!!firstAsk)
  // Our ink panel replaces Excalidraw's: what the next stroke (or the selection) looks like.
  const [color, setColor] = useState(INKS.black)
  const [width, setWidth] = useState(2)
  const [size, setSize] = useState(20)
  const [fill, setFill] = useState(false)
  const [selKinds, setSelKinds] = useState('') // element types in the selection, e.g. 'rectangle,text'
  const restyle = (patch: { color?: string; width?: number; size?: number; fill?: boolean; remove?: boolean }) => {
    const a = api.current
    if (!a) return
    const st = a.getAppState()
    const sel = st.selectedElementIds
    const c = patch.color ?? st.currentItemStrokeColor
    const filled = patch.fill ?? st.currentItemBackgroundColor !== 'transparent'
    const bg = filled ? SOFT[c] ?? '#f1f3f5' : 'transparent'
    const elements = a.getSceneElements().map((e) => {
      const picked = sel[e.id] || ('containerId' in e && e.containerId && sel[e.containerId])
      if (!picked || e.locked) return e
      if (patch.remove) return newElementWith(e, { isDeleted: true })
      const p: Record<string, unknown> = {}
      if (patch.color) p.strokeColor = c
      if (patch.width && e.type !== 'text') p.strokeWidth = patch.width
      if ((patch.color || patch.fill !== undefined) && (e.type === 'rectangle' || e.type === 'ellipse')) { p.backgroundColor = bg; p.fillStyle = 'solid' }
      if (patch.size && e.type === 'text' && !e.containerId) {
        p.fontSize = patch.size
        p.width = (e.width * patch.size) / e.fontSize
        p.height = (e.height * patch.size) / e.fontSize
      }
      return Object.keys(p).length ? newElementWith(e, p as never) : e
    })
    a.updateScene({
      elements,
      appState: {
        ...(patch.color ? { currentItemStrokeColor: c } : {}),
        ...(patch.width ? { currentItemStrokeWidth: patch.width } : {}),
        ...(patch.size ? { currentItemFontSize: patch.size } : {}),
        ...(patch.color || patch.fill !== undefined ? { currentItemBackgroundColor: bg, currentItemFillStyle: 'solid' as const } : {}),
      } as never, // only the keys that changed
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
  }
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  // A long answer takes 10 to 25 seconds: say what Blob is doing, so the wait never looks stuck
  const [waited, setWaited] = useState(0)
  useEffect(() => {
    if (!busy) return setWaited(0)
    const id = window.setInterval(() => setWaited((w) => w + 1), 1000)
    return () => clearInterval(id)
  }, [busy])
  const running = useRef(false)
  const [picked, setPicked] = useState(0)
  // Read aloud is settings.voice, the same switch as Voice in Customise Blob.
  const voice = useAlar((s) => s.settings.voice)
  const dark = useAlar((s) => !!s.settings.dark)
  // Paper board: the page sits under a see-through canvas and moves with the board, so Blob's lines stay on its ruling.
  const paper = useAlar((s) => s.settings.boardStyle === 'paper')
  const sheet = useRef<HTMLDivElement>(null)
  const placePaper = (x: number, y: number, zoom: number) => {
    const el = sheet.current
    if (!el) return
    el.style.setProperty('--paper-zoom', String(zoom))
    el.style.setProperty('--paper-x', `${x * zoom}px`)
    el.style.setProperty('--paper-y', `${y * zoom}px`)
  }
  useEffect(() => {
    const a = api.current
    if (!a) return
    a.updateScene({ appState: { viewBackgroundColor: paper ? 'transparent' : '#ffffff' } })
    const { scrollX, scrollY, zoom } = a.getAppState()
    placePaper(scrollX, scrollY, zoom.value)
  }, [paper])
  const setVoice = (v: boolean) => setState((st) => ({ ...st, settings: { ...st.settings, voice: v } }))
  const [offline, setOffline] = useState(false)
  const [model, setModel] = useState<Model3d>()
  const [showModel, setShowModel] = useState(false)
  const [study, setStudy] = useState<Extract<Card, { kind: 'flashcards' }> | null>(null)
  const [locks, setLocks] = useState<ReturnType<typeof quizButtons>>([])
  const [markError, setMarkError] = useState('')
  const [clarify, setClarify] = useState<{ question: string; options: string[]; original: string } | null>(null) // Blob was not sure what it read
  const [jobs, setJobs] = useState<ReturnType<typeof jobButtons>>([])
  const startJob = useJobMotion(motion.home, motion.layer, jobs, busy)
  // Approve, Not now or Undo on a plan card. Kept out of the board's undo history: the calendar change is real.
  const actJob = (id: string, act: 'approve' | 'decline' | 'undo') => {
    const a = api.current
    const box = a?.getSceneElements().find((e) => e.id === id)
    if (!a || !box?.customData?.jobId) return
    if (busy && motion.layer.current?.childElementCount) {
      motion.finish(true)
      setBusy(false)
    }
    startJob(id, act)
    const data = actOnJob(box.customData as JobData, act)
    a.updateScene({ elements: a.getSceneElements().map((e) => (e.id === id ? newElementWith(e, { customData: data }) : e)), captureUpdate: CaptureUpdateAction.NEVER })
  }
  const toggleQuiz = (id: string) => {
    const a = api.current
    if (!a) return
    const board = a.getSceneElements()
    const quiz = quizzesOn(board).find(q => q.heading.id === id)
    if (!quiz) return
    const ids = new Set(quiz.parts.map(e => e.id))
    a.updateScene({
      elements: board.map(e => ids.has(e.id) ? newElementWith(e, { locked: !quiz.locked }) : e),
      appState: { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
  }

  /** Lock or unlock a 3D card together with the answer it belongs to. */
  const toggleCard = (id: string) => {
    const a = api.current
    const board = a?.getSceneElements() ?? []
    const card = board.find(e => e.id === id)
    if (!a || !card) return
    const group = card.groupIds.at(-1)
    a.updateScene({
      elements: board.map(e => e.id === id || (group && e.groupIds.includes(group)) ? newElementWith(e, { locked: !card.locked }) : e),
      appState: { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null, activeEmbeddable: null },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
  }

  // Talking to Blob: speak, the words appear in the box, then Blob answers on the board and out loud.
  const [micError, setMicError] = useState('')
  const [calling, setCalling] = useState(!!firstCall || rehearsing) // talking with Blob out loud, on this board
  const callingRef = useRef(calling)
  callingRef.current = calling
  const dict = useDictation(setQ, setMicError) // the mic: words go in the box; nothing is sent on a pause
  const pill = PILL_TOOLS.includes(tool) && !barOpen && !q.trim() && !busy && !calling && !dict.on
  useLayoutEffect(() => {
    const form = askForm.current
    if (!form) return
    const from = askWidth.current, to = form.getBoundingClientRect().width
    askWidth.current = to
    if (!from || from === to || still()) return
    const spring = 'cubic-bezier(0.2, 1.15, 0.3, 1)' // the bubble pop the board already uses
    move(form, [{ width: from + 'px' }, { width: to + 'px' }], pill ? 460 : 520, 0, spring)
    form.querySelectorAll('.board-mic, .voice-call').forEach((b, i) => move(b, [{ transform: 'scale(0.6)' }, { transform: 'none' }], 420, 40 + i * 60, spring))
    if (!pill) form.querySelectorAll(':scope > :not(.board-mic):not(.voice-call)').forEach((el, i) => move(el, [{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], 300, 120 + i * 30))
  }, [pill])
  const askBack = useAskPopup<HTMLDivElement>(!!clarify && !busy)


  // Excalidraw registers the font's pieces only when the board mounts, so text measured before that (the note
  // and saved boards) can be too narrow. Once the board is up and the pieces are loaded, widen any text that needs it.
  const refit = async (a: ExcalidrawImperativeAPI) => {
    const els = a.getSceneElements()
    await handFont(els.map((e) => ('text' in e ? e.text : '')).join(''))
    await document.fonts.ready
    const now = a.getSceneElements()
    const fitted = fit(now)
    if (fitted.some((e, i) => e !== now[i])) a.updateScene({ elements: now.map((e, i) => (fitted[i] === e ? e : newElementWith(e, { width: fitted[i].width }))), captureUpdate: CaptureUpdateAction.NEVER })
    // A reopened board wider than the screen (a picture beside the answer) zooms out to fit its width. Only the width:
    // a long board (a merged one, a big note) starts at the top at reading size instead of shrinking to fit its height.
    const live = now.filter((e) => !e.isDeleted)
    if (live.length) {
      const [minX, minY, maxX] = getCommonBounds(live)
      const { width } = a.getAppState()
      const zoom = Math.max(0.3, Math.min(1, (width - 80) / Math.max(1, maxX - minX)))
      a.updateScene({ appState: { zoom: { value: zoom as never }, scrollX: (width / zoom - (maxX - minX)) / 2 - minX, scrollY: 24 / zoom - minY }, captureUpdate: CaptureUpdateAction.NEVER })
    }
  }

  const agent: AgentContext = {
    subjectId: note.subjectId, boardId: note.id,
    onNotes: () => { void makeNotes(); return 'Making notes from this board.' },
    zoom: factor => {
      const a = api.current
      if (!a) return
      const value = Math.min(3, Math.max(0.3, a.getAppState().zoom.value * factor))
      a.updateScene({ appState: { zoom: { value: value as never } }, captureUpdate: CaptureUpdateAction.NEVER })
    },
  }
  const ask = async (question: string, spoken = false, said?: string | null) => {
    const a = api.current
    if (!a || !question.trim() || running.current) return
    running.current = true // a ref, not state, so a double tap can't start two answers on the same spot
    setQ(''); setBusy(true); setMarkError(''); setClarify(null)
    const all = a.getSceneElements().filter((e) => !e.isDeleted)
    const sel = all.filter((e) => a.getAppState().selectedElementIds[e.id])
    const board = all.filter((e) => e.type === 'text').sort((p, r) => p.y - r.y || p.x - r.x).map((e) => e.text).join('\n\n') // a blank line between blocks, so Blob can tell them apart
    // Questions go under everything on the board, or beside the part the student selected.
    const left = all.length ? Math.min(...all.map((e) => e.x)) : 0
    const x = sel.length ? Math.max(...sel.map((e) => e.x + e.width)) + 80 : left
    const y0 = sel.length ? Math.min(...sel.map((e) => e.y)) : all.length ? Math.max(...all.map((e) => e.y + e.height)) + 60 : 0
    await handFont(question) // text is measured when it is made: measure with the real hand-drawn font, or lines get cut off
    const full = said === undefined ? question.trim() : said?.trim()
    const label = full && full.length > 220 ? full.slice(0, 217).trimEnd() + '…' : full // a very long question is shortened on the board (Blob still gets all of it)
    let you: ExcalidrawElement[] = label ? lock(fit(convertToExcalidrawElements([{ type: 'text', x, y: y0, text: wrap('You: ' + plainMaths(label), 56).join('\n'), fontSize: 16, strokeColor: YOU_INK }] as never))) : []
    const dyYou = you.length ? drop(you, a.getSceneElements()) : 0
    if (dyYou) you = you.map((e) => newElementWith(e, { y: e.y + dyYou }))
    if (you.length) { a.updateScene({ elements: [...a.getSceneElements(), ...you] }); reveal(a, you) }
    const y = you.length ? you[0].y + you[0].height + 18 : y0
    motion.think(a, x, y)
    try {
      // A job (dates for the calendar, sorting the notes): Blob writes its plan as a card here and waits for approval.
      const job = wantsPlan(question) ? proposePlan(question.trim(), note.subjectId) : wantsCalendar(question) ? proposeCalendar(question.trim(), note.subjectId) : wantsChapters(question) ? proposeChapters(note.subjectId) : null
      const proposal = job ? await job : null
      const plan = proposal && typeof proposal !== 'string' ? proposal : null
      const reply = proposal
        ? { text: plan ? 'Here is my plan. Approve it on the board if it looks right.' : proposal as string, brain: 'openrouter' as const }
        : await askBoard(question.trim(), board, note.subjectId, note.chapter, sel.length || ABOUT_MINE.test(question) ? await pngOf(sel.length ? sel : all.some((e) => !e.locked) ? all.filter((e) => !e.locked) : all) : undefined, !!note.autoTitle)
      // A Live drawing is already a tool result. Never run actions from it or from a board we left.
      if (!motion.layer.current) return
      if (said === undefined && reply.actions?.length) {
        const ctx = { ...agent, endCall: callingRef.current ? call.end : undefined }
        reply.text = reply.actions.map(action => runTool(action.name, action.args, ctx)).join(' ')
      }
      if (reply.ask) setClarify({ ...reply.ask, original: question.trim() })
      if (note.autoTitle && (reply.title || plan)) nameBoard(motion.home.current, note.id, () =>
        updateNote(note.id, { title: reply.title ?? (plan?.what === 'calendar' ? 'Calendar plan' : plan?.what === 'plan' ? `Plan: ${plan.study.goal}` : 'Sorting my notes'), autoTitle: undefined }))
      const quiz = reply.card?.kind === 'quiz' ? reply.card.questions : null
      const content = quiz
        ? 'Quiz: 0123456789 questions ABCD) Your working ' + quiz.map(q => [q.q, ...(q.options ?? [])].join(' ')).join(' ')
        : plan ? (({ heading, lines }) => heading + lines.join(' '))(proposalLines(plan)) : reply.text + JSON.stringify(reply.diagram ?? reply.drawing ?? '')
      await handFont(plainMaths(content))
      if (!motion.layer.current) return
      // The board may have changed while Blob thought (a picture landed, the student drew): place the answer
      // where it is clear now, and take the question down with it.
      const mine = new Set(you.map((e) => e.id))
      const others = a.getSceneElements().filter((e) => !mine.has(e.id))
      const block = plan ? jobElements(plan, note.subjectId, x, y) : quiz ? quizElements(quiz, x, y) : lock(answerElements(reply.text, reply.diagram, x, y, reply.drawing))
      const dy = drop([...you, ...block], others)
      const ans = dy ? block.map(e => newElementWith(e, { y: e.y + dy })) : block
      const moved = a.getSceneElements().map((e) => (dy && mine.has(e.id) ? newElementWith(e, { y: e.y + dy }) : e))
      a.updateScene({
        elements: [...moved, ...ans],
        // A selection used to generate this quiz shouldn't target an older sheet when marking.
        appState: quiz ? { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null } : undefined,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      })
      if (quiz) a.setActiveTool({ type: 'selection' })
      reveal(a, ans)
      setOffline(reply.brain === 'rules')
      if ((voice || spoken) && !callingRef.current) say(reply.text, () => {}, () => {}) // in a call, Blob is already talking
      if (reply.picture) void paint(a, reply.picture, ans) // reserves its space now, so the next answer goes around it
      await motion.write(ans)
      if (reply.card?.kind === 'flashcards') setStudy(reply.card)
      // The model lands on the board as a card under the answer: saved with the board, turnable in place.
      if (reply.model3d) {
        const [minX, , , maxY] = getCommonBounds(ans.length ? ans : you)
        // The converter has no embeddable type: build a rectangle, then turn it into one (same fields).
        // Grouped with its answer and locked like it: unlock to move both together.
        const group = crypto.randomUUID(), mine = new Set(ans.map(e => e.id))
        const card = newElementWith(convertToExcalidrawElements([{ type: 'rectangle', x: minX, y: maxY + 28, width: 440, height: 360,
          strokeColor: 'transparent', backgroundColor: 'transparent', roundness: null }] as never)[0],
          { type: 'embeddable', link: MODEL_LINK, customData: { model3d: reply.model3d }, groupIds: [group], locked: true } as never)
        a.updateScene({ elements: [...a.getSceneElements().map(e => mine.has(e.id) ? newElementWith(e, { groupIds: [...e.groupIds, group] }) : e), card], captureUpdate: CaptureUpdateAction.IMMEDIATELY })
        reveal(a, [card])
      }
    } finally {
      motion.finish()
      running.current = false
      setBusy(false)
      const next = queuedDraw.current
      queuedDraw.current = null
      if (next) void ask(next.request, false, next.said)
    }
  }

  // A call: Blob talks, and when something should be seen it asks this board to draw it, the same way a typed question does.
  const boardText = () => (api.current?.getSceneElements() ?? []).filter((e) => !e.isDeleted && e.type === 'text').sort((p, r) => p.y - r.y || p.x - r.x).map((e) => (e as { text: string }).text).join('\n')
  // What the student last said on the call: that, not Blob's own drawing request, is what goes on the board as "You:".
  const lastSaid = useRef<string | null>(null)
  const queuedDraw = useRef<{ request: string; said: string | null } | null>(null)
  const drawFromCall = (request: string) => {
    const said = lastSaid.current
    lastSaid.current = null // each thing they said labels one drawing
    if (running.current) {
      queuedDraw.current = { request, said }
      return 'The board is busy with the last drawing; this one goes up right after it. Say that, and keep talking.'
    }
    void ask(request, false, said)
    return 'Drawing it on the board now; it appears in a few seconds. Talk them through it briefly.'
  }
  const call = useBoardCall(calling, agent, boardText, drawFromCall, (why) => { setCalling(false); setMicError(why) })
  useEffect(() => { const last = call.lines.at(-1); if (last?.who === 'you') lastSaid.current = last.text }, [call.lines])
  useLayoutEffect(() => {
    if (!calling) return
    document.documentElement.dataset.call = '' // the side panel and tabs fold away; the board and the ask bar stay
    if (firstCall) onFirstAskDone?.()
    return () => { delete document.documentElement.dataset.call }
  }, [calling]) // eslint-disable-line react-hooks/exhaustive-deps

  const markQuiz = async () => {
    const a = api.current
    if (!a || running.current) return
    const quiz = currentQuiz(a.getSceneElements(), a.getAppState())
    if (!quiz) return
    if (quiz.questions.some((_, i) => !quiz.sheet.some(e => e.customData?.prompt === i) || !quiz.sheet.some(e => e.customData?.working === i))) {
      setMarkError('Part of the quiz is missing. Undo the edit and try again.')
      return
    }
    // Never put the private request in a "You" element or read it aloud.
    running.current = true
    setBusy(true); setMarkError('')
    motion.think(a, quiz.left, quiz.top)
    try {
      const sheetIds = new Set(quiz.sheet.map(e => e.id))
      const area = () => a.getSceneElements().filter(e => {
        if (e.customData?.quizId) return sheetIds.has(e.id)
        const [l, t, r, b] = getCommonBounds([e])
        return r >= quiz.left && b >= quiz.top && l <= quiz.right && t <= quiz.bottom
      })
      const version = (els: ReturnType<typeof area>) => els.map(e => e.id + ':' + e.version).join(',')
      const target = area()
      const snapshot = version(target)
      const image = await pngOf(target, quiz)
      if (!image || !motion.layer.current) return
      const reply = await askBoard(markingRequest(quiz.questions), '', note.subjectId, note.chapter, image)
      setOffline(reply.brain === 'rules')
      const marks = reply.brain !== 'rules' && !reply.card && readMarks(reply.text, quiz.questions.length)
      if (!marks) {
        setMarkError(reply.brain === 'rules' ? 'Marking needs a connection. Try again online.' : 'I couldn’t read all the marks. Try again.')
        return
      }
      const correct = marks.filter(m => m.correct).length
      const canEarn = correct === marks.length && !quiz.heading.customData?.rewarded && !rewarded.has(quiz.heading.id)
      const xp = canEarn ? marks.reduce((sum, _, i) => sum + answerXp(i + 1), 0) : 0
      const score = `Score: ${correct}/${marks.length}` + (xp ? `   +${xp} XP` : '')
      await handFont(score + marks.map(m => m.feedback).join(''))
      if (!motion.layer.current) return
      if (snapshot !== version(area())) {
        setMarkError('The quiz changed. Mark it again when you’re ready.')
        return
      }
      const ink = markElements(quiz, marks, score)
      const old = new Set(quiz.parts.filter(e => e.customData?.feedback).map(e => e.id))
      const elements = a.getSceneElements().filter(e => !old.has(e.id)).map(e => xp && e.id === quiz.heading.id
        ? newElementWith(e, { customData: { ...e.customData, rewarded: true } }) : e)
      const end = elements.findLastIndex(e => sheetIds.has(e.id))
      a.updateScene({ elements: [...elements.slice(0, end + 1), ...ink, ...elements.slice(end + 1)], captureUpdate: CaptureUpdateAction.IMMEDIATELY })
      if (xp) {
        rewarded.add(quiz.heading.id)
        setState(s => ({ ...s, xp: s.xp + xp }))
      }
      reveal(a, [...quiz.sheet, ...ink])
      if (voice) say(score, () => {}, () => {})
      await motion.write(ink)
    } catch {
      setMarkError('I couldn’t mark this sheet. Try again.')
    } finally {
      motion.finish()
      running.current = false
      setBusy(false)
    }
  }

  // A picture for the explanation goes to the right of the answer. A grey frame holds its place while it is made.
  const paint = async (a: ExcalidrawImperativeAPI, prompt: string, ans: readonly El[]) => {
    const px = Math.max(...ans.map((e) => e.x + e.width)) + 70
    const py = Math.min(...ans.map((e) => e.y))
    let hold: ExcalidrawElement[] = convertToExcalidrawElements([{ type: 'rectangle', x: px, y: py, width: 480, height: 360, strokeColor: '#c9c9c4', strokeStyle: 'dashed', roundness: { type: 3 }, label: { text: `${blobName} is making a picture...`, fontSize: 16, strokeColor: YOU_INK } }] as never)
    const dy = drop(hold, a.getSceneElements())
    if (dy) hold = hold.map((e) => newElementWith(e, { y: e.y + dy }))
    a.updateScene({ elements: [...a.getSceneElements(), ...hold], captureUpdate: CaptureUpdateAction.NEVER })
    const url = await makePicture(prompt).then((u) => (u ? jpeg(u) : null)).catch(() => null)
    const ids = new Set(hold.map((e) => e.id))
    const frame = a.getSceneElements().find((e) => e.id === hold[0].id) ?? hold[0] // the student may have moved it
    const rest = a.getSceneElements().filter((e) => !ids.has(e.id))
    if (!url) return a.updateScene({ elements: rest, captureUpdate: CaptureUpdateAction.NEVER })
    const id = uid()
    a.addFiles([{ id, dataURL: url, mimeType: 'image/jpeg', created: Date.now() }] as never)
    const pic = lock(convertToExcalidrawElements([{ type: 'image', fileId: id, x: frame.x, y: frame.y, width: frame.width, height: frame.height }] as never))
    a.updateScene({ elements: [...rest, ...pic], captureUpdate: CaptureUpdateAction.IMMEDIATELY })
  }


  // Focus mode: one board, everything else hidden, a line at the top that runs down. Only time with the board
  // in front of you counts (the timer pauses when you switch tabs), and the minutes go to the focus log.
  const [focus, setFocus] = useState<{ planned: number; studied: number; away: number } | null>(null)
  const [picking, setPicking] = useState(false)
  const closePlus = useCallback(() => setPicking(false), [])
  useCloseOnOutside(picking, closePlus, '.plus-pick')
  const plusMenu = useAskPopup<HTMLSpanElement>(picking && !dict.on)
  const [customising, setCustomising] = useState(false)
  const [atItem, setAtItem] = useState<AtItem | null>(null) // an @ action chosen for the next question
  // Blob's seat goes in the title strip above the board (the board clips anything outside it)
  const [head, setHead] = useState<HTMLElement | null>(null)
  // Bind after the character moves into its title portal, even if the
  // board already has writing and its call stage never changes size.
  const { stage, reaction } = useCallMotion(motion.home, calling && !!head, busy, !empty)
  useEffect(() => { setHead(motion.layer.current?.closest('.note-board')?.querySelector<HTMLElement>('.note-head') ?? null) }, [motion.layer])
  const [ending, setEnding] = useState(false)
  const [focusNote, setFocusNote] = useState('')
  const focusRef = useRef(focus)
  focusRef.current = focus
  const stopFocus = (done: boolean) => {
    const f = focusRef.current
    if (!f) return
    const minutes = Math.floor(f.studied / 60)
    logFocus(note.subjectId, done ? f.planned : minutes, f.planned)
    setFocus(null); setEnding(false)
    setFocusNote(done ? `Focus done: ${f.planned} minutes. +${f.planned} XP` : minutes ? `Focus ended early: ${minutes} of ${f.planned} minutes logged.` : '')
    if (done) say(`Focus done. ${f.planned} minutes, great work.`, () => {}, () => {}, 'game')
  }
  useLayoutEffect(() => {
    if (!focus) return
    document.documentElement.dataset.focus = ''
    let last = Date.now() // count real elapsed seconds: browsers slow down timers, so ticks alone drift
    const tick = window.setInterval(() => {
      const f = focusRef.current
      if (!f) return
      const now = Date.now(), dt = (now - last) / 1000
      last = now
      if (document.hidden) { setFocus({ ...f, away: f.away + dt }); return }
      if (f.away >= 60) setFocusNote(`Paused while you were away (${Math.round(f.away / 60)} min).`)
      const next = { ...f, studied: f.studied + dt, away: 0 }
      if (next.studied >= next.planned * 60) { focusRef.current = next; stopFocus(true) } else setFocus(next)
    }, 1000)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setEnding(true) }
    addEventListener('keydown', key)
    return () => { clearInterval(tick); removeEventListener('keydown', key); delete document.documentElement.dataset.focus }
  }, [!!focus]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (focusRef.current) stopFocus(false) }, []) // leaving the board ends focus and keeps the minutes
  useLayoutEffect(() => { if (firstFocus) { setFocus({ planned: firstFocus, studied: 0, away: 0 }); if (!firstAsk) onFirstAskDone?.() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!focusNote) return; const t = setTimeout(() => setFocusNote(''), 6000); return () => clearTimeout(t) }, [focusNote])
  useFocusCommands(note.id, !!focus, planned => {
    setPicking(false); setFocus({ planned, studied: 0, away: 0 })
  }, () => stopFocus(false))
  const left = focus ? Math.max(0, Math.ceil(focus.planned * 60 - focus.studied)) : 0
  const submit = (input: string, spoken = false) => {
    const action = !atItem && agentCommand(input)
    if (action) {
      setQ(''); setMicError(''); setClarify(null)
      const result = runTool(action.name, action.args, { ...agent, endCall: calling ? call.end : undefined })
      if (spoken || calling || getState().settings.voice) say(result, () => {}, () => {}, 'local')
    } else if (calling) { call.send(input); setQ('') }
    else { void ask(atPrompt(atItem, input), spoken); setAtItem(null) }
  }
  const showStart = empty && !busy && !focus && !arriving

  // Notes pages from the board: the whole board as notes (+ menu), or what is selected sent to the newest notes page.
  const [sent, setSent] = useState('')
  const making = useRef(false)
  useEffect(() => { if (!sent || making.current) return; const t = setTimeout(() => setSent(''), 2000); return () => clearTimeout(t) }, [sent])
  const words = (els: readonly El[]) => els.filter((e) => e.type === 'text').sort((p, r) => p.y - r.y || p.x - r.x).map((e) => e.text!.replace(/\s*\n\s*/g, ' '))
  const picture = (els: readonly El[]) => pngOf(els).then((u) => u && jpeg(u)).catch(() => undefined)
  const makeNotes = async () => {
    const a = api.current
    if (!a || making.current) return
    const all = a.getSceneElements().filter((e) => !e.isDeleted)
    if (!all.length) return setSent('Write or draw something first.')
    making.current = true
    setSent(`${blobName} is making notes from this board...`)
    let failed = ''
    try {
      const text = words(all).join('\n\n')
      const [md, png] = await Promise.all([askPage('Turn this board into clean study notes: headings and bullets', text, note.subjectId, note.chapter), picture(all.filter((e) => e.type !== 'text'))])
      const blocks: unknown[] = await mdBlocks(md ?? text) // offline: the board's own words
      if (png) blocks.splice(blocks.findIndex((b) => (b as { type: string }).type === 'heading') + 1, 0, { type: 'image', props: { url: png } })
      const id = addPage(note.subjectId, note.chapter, blocks, `${note.title} notes`, pageText(md ?? text))
      const motion = await import('../anim/pageMotion').catch(() => null)
      if (motion) motion.openWrittenPage(id)
      else window.dispatchEvent(new CustomEvent('alar:open', { detail: id }))
    } catch {
      failed = 'Could not make the notes. Try again.'
    }
    making.current = false
    setSent(failed)
  }
  const sendToNotes = async () => {
    const a = api.current
    if (!a) return
    const sel = a.getAppState().selectedElementIds
    const els = a.getSceneElements().filter((e) => !e.isDeleted && (sel[e.id] || ('containerId' in e && e.containerId && sel[e.containerId])))
    const lines = words(els)
    const png = els.every((e) => e.type === 'text') ? undefined : await picture(els)
    const blocks = png ? [{ type: 'image', props: { url: png } }] : lines.map((t) => ({ type: 'paragraph', content: t }))
    if (!blocks.length) return
    const page = sendToPage(note.subjectId, note.chapter, blocks, lines.join('\n\n'))
    setSent('Sent to ' + page.title)
    if (still()) return
    const { scrollX, scrollY, zoom, offsetLeft, offsetTop } = a.getAppState()
    const [x, y, right, bottom] = getCommonBounds(els)
    const motion = await import('../anim/pageMotion').catch(() => null)
    motion?.fileSelection(page.id, {
      x: offsetLeft + ((x + right) / 2 + scrollX) * zoom.value,
      y: offsetTop + ((y + bottom) / 2 + scrollY) * zoom.value,
    }, png, lines.join(' '))
  }

  const callStage = (
    <div ref={stage} className={empty ? 'call-stage' : 'call-stage is-low'} aria-live="polite">
      <span className="call-seat" aria-hidden />
      <p className="call-status">{call.state === 'connecting' ? `Calling ${blobName}...` : call.muted ? 'Mic off' : call.state === 'speaking' ? `${blobName} is talking` : 'Listening'}</p>
    </div>
  )
  const seat = (
    <button type="button" className="board-top-blob" disabled={calling} data-calling={calling || undefined} onClick={(e) => { if (calling) return; openedFrom(e.currentTarget.querySelector('svg')); setCustomising(true) }} aria-label={`Customise ${blobName}`} title={`Customise ${blobName}`}>
      <span className="board-blob" ref={motion.home}>
        <MotionPaused value={stroking && !busy && !calling}>
          <LiquidBlob mood={calling ? reaction ?? call.wave ?? call.mood : busy ? 'thinking' : call.wave ?? 'idle'}
            voice={calling ? { speaking: call.state === 'speaking', level: call.level } : undefined}
            size={81} compact expressive longQuestion={q.length >= 72} />
        </MotionPaused>
      </span>
      <span className="board-top-name">{blobName}</span>
    </button>
  )
  return (
    <div className="draw" data-paper={paper || undefined} style={{ ['--paper-gap' as string]: `${PAPER_GAP}px` }} onPointerDownCapture={event => {
      if (event.target instanceof HTMLCanvasElement && event.button === 0) {
        setStroking(true)
        const done = () => { setStroking(false); removeEventListener('pointerup', done); removeEventListener('pointercancel', done) }
        addEventListener('pointerup', done); addEventListener('pointercancel', done)
      }
      // Native locks protect objects from editing. Also keep fresh strokes
      // off locked prompts without covering the drawing surface with a panel.
      const a = api.current
      if (!a || !(event.target instanceof HTMLCanvasElement) || !locks.some(l => l.locked)) return
      const st = a.getAppState()
      if (!INKING.has(st.activeTool.type) || event.button !== 0) return
      const x = (event.clientX - st.offsetLeft) / st.zoom.value - st.scrollX
      const y = (event.clientY - st.offsetTop) / st.zoom.value - st.scrollY
      if (a.getSceneElements().some(e => e.locked && e.customData?.quizId && e.type === 'text' &&
        x >= e.x && x <= e.x + e.width && y >= e.y && y <= e.y + e.height)) event.stopPropagation()
    }}>
      {paper && <div className="board-paper" ref={sheet} aria-hidden />}
      <Excalidraw
        excalidrawAPI={(x) => {
          api.current = x
          void refit(x)
          requestAnimationFrame(() => { const { scrollX, scrollY, zoom } = x.getAppState(); placePaper(scrollX, scrollY, zoom.value) })
          if (firstAsk && !asked.current) {
            asked.current = true
            setTimeout(() => { setArriving(false); void ask(firstAsk, firstSpoken); onFirstAskDone?.() }, 300)
          }
        }}
        initialData={initial}
        theme={dark ? 'dark' : 'light'}
        onScrollChange={(x, y, zoom) => placePaper(x, y, zoom.value)}
        validateEmbeddable={(link: string) => link === MODEL_LINK || undefined}
        renderEmbeddable={(el) => el.link === MODEL_LINK && el.customData?.model3d
          ? <Suspense fallback={null}><BoardModel model={el.customData.model3d as Model3d} locked={el.locked} onLock={() => toggleCard(el.id)} onOpen={() => { setModel(el.customData!.model3d as Model3d); setShowModel(true) }} /></Suspense>
          : null}
        UIOptions={{ canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, changeViewBackgroundColor: false }, tools: { image: false } }}
        onChange={(elements, appState, files) => {
          if (appState.isLoading) return
          setTool(appState.activeTool.type)
          const buttons = quizButtons(elements, appState)
          const plans = jobButtons(elements, appState)
          setJobs(prev => prev.length === plans.length && plans.every((b, i) => b.id === prev[i].id && b.x === prev[i].x && b.y === prev[i].y && b.top === prev[i].top && b.edge === prev[i].edge && b.data.status === prev[i].data.status) ? prev : plans)
          setLocks(prev => prev.length === buttons.length && buttons.every((b, i) => {
            const p = prev[i]
            return b.id === p.id && b.x === p.x && b.y === p.y && b.locked === p.locked && b.compact === p.compact
          }) ? prev : buttons)
          const blank = !elements.some((e) => !e.isDeleted)
          setEmpty(blank)
          if (blank && appState.activeTool.type === 'selection' && !appState.editingTextElement) api.current?.setActiveTool({ type: 'text' })
          setPicked(Object.keys(appState.selectedElementIds).length)
          setColor(appState.currentItemStrokeColor)
          setWidth(appState.currentItemStrokeWidth)
          setSize(appState.currentItemFontSize)
          setFill(appState.currentItemBackgroundColor !== 'transparent')
          setSelKinds([...new Set(elements.filter((e) => appState.selectedElementIds[e.id]).map((e) => e.type))].sort().join(','))
          clearTimeout(timer.current)
          timer.current = window.setTimeout(() => {
            const visible = elements.filter(e => !e.isDeleted)
            const live: readonly El[] = visible
            const scene = JSON.stringify(live)
            if (scene === last.current) return
            last.current = scene
            const ids = live.map((e) => (e as { fileId?: string }).fileId).filter((x): x is string => !!x && !!files[x])
            const text = live.filter((e) => e.type === 'text').sort((a, b) => a.y - b.y || a.x - b.x).map((e) => e.text).join('\n\n')
            updateNote(note.id, { scene, text, ...(ids.length ? { files: Object.fromEntries(ids.map((x) => [x, files[x].dataURL])) } : {}) })
          }, 400)
        }}
      />

      <div className="board-ink" aria-hidden ref={motion.layer} />
      {/* Blob lives at the top of the board with his name; he flies out from here to write. Tap him to customise. */}
      {head ? createPortal(seat, head) : seat}
      {customising && <BlobSettings onClose={() => setCustomising(false)} />}
      {locks.map(({ id, locked, x, y, compact }) => (
        <button type="button" className={compact ? 'quiz-lock compact' : 'quiz-lock'} key={id} style={{ left: x, top: y }} onClick={() => toggleQuiz(id)}>
          {I(locked ? 'M7 10V7a5 5 0 0110 0v3M5 10h14v11H5zM12 15v2' : 'M7 10V7a5 5 0 0110 0M5 10h14v11H5zM12 15v2')}
          {locked ? 'Unlock' : 'Lock'}
        </button>
      ))}

      {jobs.map(({ id, data, x, y }) => (
        <div className="job-actions" key={id} data-job={id} style={{ left: x, top: y, maxWidth: `calc(100% - ${x + 8}px)` }}>
          {data.status === 'waiting' ? <>
            <button type="button" className="job-go" onClick={() => actJob(id, 'approve')}>Approve</button>
            <button type="button" onClick={() => actJob(id, 'decline')}>Not now</button>
          </> : <>
            <span>{jobStatus(data)}</span>
            {data.status === 'done' && <button type="button" onClick={() => actJob(id, 'undo')}>Undo</button>}
          </>}
        </div>
      ))}

      {(picked > 0 || (tools && INKING.has(tool))) && (() => {
        const kinds = picked ? selKinds.split(',') : [tool]
        const hasText = kinds.includes('text')
        const hasLine = kinds.some((k) => k !== 'text')
        const hasShape = kinds.some((k) => k === 'rectangle' || k === 'ellipse')
        return (
          <div className="ink" role="toolbar" aria-label={picked ? 'Style what you selected' : 'Pen style'}>
            <div className="ink-row">
              {Object.entries(INKS).map(([name, c]) => (
                <button key={name} className={`ink-dot ${color === c ? 'on' : ''}`} style={{ ['--c' as string]: c }} onClick={() => restyle({ color: c })} aria-label={name} aria-pressed={color === c} title={name} />
              ))}
            </div>
            {hasLine && (
              <div className="ink-row">
                {[1, 2, 4].map((w) => (
                  <button key={w} className={width === w ? 'on' : ''} onClick={() => restyle({ width: w })} aria-label={['Thin', 'Medium', 'Bold'][[1, 2, 4].indexOf(w)]} aria-pressed={width === w}>
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M4 16c4-8 9 2 16-6" fill="none" stroke="currentColor" strokeWidth={w * 1.3} strokeLinecap="round" /></svg>
                  </button>
                ))}
              </div>
            )}
            {hasText && (
              <div className="ink-row">
                {[16, 20, 28].map((z, i) => (
                  <button key={z} className={size === z ? 'on' : ''} onClick={() => restyle({ size: z })} aria-label={['Small', 'Medium', 'Large'][i] + ' text'} aria-pressed={size === z}>
                    <span style={{ fontSize: 11 + i * 4 }}>A</span>
                  </button>
                ))}
              </div>
            )}
            {hasShape && (
              <button className={`ink-fill ${fill ? 'on' : ''}`} onClick={() => restyle({ fill: !fill })} aria-pressed={fill}>Fill</button>
            )}
            {picked > 0 && <button className="ink-fill ink-del" onClick={() => restyle({ remove: true })}>Delete</button>}
          </div>
        )
      })()}

      <div className={`toolbox ${tools ? 'open' : ''}`}>
        <div className="toolbox-items" inert={!tools}>
          {TOOLS.map(([type, label, icon], i) => (
            <button key={type} className={tool === type ? 'on' : ''}
              style={{ order: -i, transitionDelay: `${tools ? (TOOLS.length - i) * 62 : i * 24}ms` }}
              onClick={() => { api.current?.setActiveTool({ type }); setTool(type) }}
              aria-label={label} title={label}>{icon}</button>
          ))}
        </div>
        <button className="toolbox-btn" onClick={() => {
          // opening Draw and write starts with the pen (testers found the text tool picked and did not know which was the pen); closing keeps the tool you picked
          if (!tools && (tool === 'selection' || tool === 'text')) { api.current?.setActiveTool({ type: 'freedraw' }); setTool('freedraw') }
          setTools(!tools)
        }} aria-label={tools ? 'Close tools' : 'Draw and write'} aria-expanded={tools} title={tools ? 'Close tools' : 'Draw and write'}>
          {tools ? I('M6 6l12 12M18 6L6 18') : I('M11 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5M17.5 3.5l3 3L12 15H9v-3z')}
        </button>
      </div>

      {<button type="button" className={`hand-btn ${tool === 'hand' ? 'on' : ''}`} aria-pressed={tool === 'hand'} aria-label="Move the board" title={tool === 'hand' ? 'Moving the board: tap to stop' : 'Move the board'}
        onClick={() => { const t = tool === 'hand' ? 'selection' : 'hand'; api.current?.setActiveTool({ type: t }); setTool(t) }}>{HAND}</button>}

      {focus && (
        <div className={`focus-line ${left <= 300 ? 'late' : ''}`} style={{ ['--left' as string]: left / (focus.planned * 60) }}>
          <button type="button" onClick={() => setEnding(true)} aria-label={`Focus: ${Math.ceil(left / 60)} minutes left. End focus`}>
            <span>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left</span><b>End</b>
          </button>
        </div>
      )}
      {ending && focus && (
        <div className="focus-end" role="alertdialog" aria-label="End focus early?">
          <p><b>End focus early?</b> You've done {Math.floor(focus.studied / 60)} of {focus.planned} minutes.</p>
          <button type="button" className="chip" onClick={() => setEnding(false)} autoFocus>Keep going</button>
          <button type="button" className="chip" onClick={() => stopFocus(false)}>End</button>
        </div>
      )}
      {focusNote && <div className="focus-note" role="status">{focusNote}</div>}
      {/* A call: Blob jumps out of his seat and talks with you in the middle of an empty board, or just above the ask
          bar when there is writing. No captions: one line says what he is doing. While he draws he goes back to his seat. */}
      {calling && !busy && empty && callStage}

      <div className={`board-ask ${showStart ? 'is-empty' : ''}`}>
        {calling && !busy && !empty && callStage}
        {showStart && !calling && (
          <div className="board-start">
            <h2>What are we working on?</h2>
            <p>Ask {blobName}, or click anywhere on the board to write.</p>
          </div>
        )}
        {!busy && !arriving && !study && !showModel && (sent || (!empty && (picked > 0 || locks.length > 0))) && (
          <div className="board-chips">
            {sent ? <span key={sent} className="board-hint" role="status">{sent}</span>
              : picked > 0
              ? <><span className="board-hint">Asking about the {picked} thing{picked === 1 ? '' : 's'} you selected</span><button type="button" className="chip" onClick={() => void sendToNotes()}>Send to notes</button></>
              : null}
            {locks.length > 0 && <button className="chip" onClick={() => void markQuiz()}>Mark my quiz</button>}
          </div>
        )}
        <form ref={askForm} data-ask-board={note.id} className={`composer ${pill ? 'is-pill' : ''}`}
          onPointerDownCapture={(e) => {
            if (!e.currentTarget.classList.contains('is-pill') || (e.target as Element).closest('.board-mic, .voice-call')) return
            e.preventDefault(); setBarOpen(true)
            const form = e.currentTarget
            requestAnimationFrame(() => form.querySelector<HTMLInputElement>('input')?.focus())
          }}
          onSubmit={(e) => {
          e.preventDefault()
          const pitch = pitchCommand(q)
          if (pitch) { setMicError(pitch); setQ(''); return }
          if (dict.on) return dict.send((t) => submit(t, true))
          submit(q)
        }}>
          <span className="focus-pick plus-pick">
            <button type="button" className={`board-voice ${dict.on ? 'dict-cancel' : picking ? 'on' : ''}`}
              onClick={dict.on ? dict.cancel : () => setPicking(!picking)} aria-expanded={dict.on ? undefined : picking}
              aria-label={dict.on ? 'Cancel' : 'More'} title={dict.on ? 'Cancel' : 'Focus mode and sound'}>
              <svg className={dict.on ? 'plus-x' : undefined} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth={dict.on ? '1.8' : '1.9'} strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
            </button>
            {!dict.on && picking && (
              <span ref={plusMenu} className="plus-menu" role="menu">
                {!focus && <>
                  <small>Focus on this board for</small>
                  <FocusTimer onStart={m => { setPicking(false); setFocus({ planned: m, studied: 0, away: 0 }) }} />
                </>}
                <button type="button" role="menuitem" className="plus-toggle plus-learn" onClick={() => { setPicking(false); openLearnTab() }}>Learn<span>Opens in a new tab</span></button>
                <button type="button" role="menuitem" className="plus-toggle" onClick={() => { setPicking(false); void makeNotes() }}>Make notes from this board<span>New page</span></button>
                <button type="button" role="menuitemcheckbox" aria-checked={voice} className="plus-toggle" onClick={() => setVoice(!voice)}>Read answers aloud<span>{voice ? 'On' : 'Off'}</span></button>
              </span>
            )}
          </span>
          <AtMenu text={q} onPick={(i) => { if (i.id === 'learn') { setQ(''); openLearnTab() } else { setAtItem(i); setQ(applyAt(q, '')) } }} />
          {atItem && <AtToken item={atItem} onRemove={() => setAtItem(null)} />}
          <AskInput board subject={subjectName} blob={blobName} suggest={!calling && !dict.on && !busy && !picked && !atItem && !pill} onValue={setQ}
            value={q} onKeyDown={(e) => { if (e.key === 'Backspace' && !q && atItem) setAtItem(null) }}
            placeholder={calling ? (call.state === 'connecting' ? `Calling ${blobName}...` : call.muted ? `Mic off. Type to ${blobName}` : `Talk, or type to ${blobName}`) : dict.on ? '' : busy ? `${blobName} is ${waited < 3 ? 'reading your question' : waited < 8 ? 'looking through your notes' : waited < 14 ? 'working it out' : waited < 20 ? 'drawing it for you' : 'nearly done'}...` : `Ask ${blobName} about ${picked ? 'what you selected' : `this ${subjectName} board`}`} aria-label={`Ask ${blobName}`} disabled={busy && !calling} />
          {dict.on && <><Waveform levels={dict.levels} /><button type="button" className="board-voice dict-stop" onClick={dict.stop} aria-label="Pause listening" title="Pause: fix the words, then tap the mic to go on"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="2" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="2" fill="currentColor" /></svg></button></>}
          {canListen && !calling && !dict.on && (
            <button type="button" className="board-voice board-mic" onClick={() => { setMicError(''); dict.start(q) }} disabled={busy} aria-label={`Talk to ${blobName}`} title={`Talk to ${blobName}`}>
              {I('M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3')}
            </button>
          )}
          {calling && <>
            {call.left !== null && <span className="call-time" aria-label="Time left">{Math.floor(Math.max(0, call.left) / 60)}:{String(Math.max(0, call.left) % 60).padStart(2, '0')}</span>}
            <button type="button" className={`board-voice call-mute ${call.muted ? 'on' : ''}`} onClick={() => call.mute(!call.muted)} aria-pressed={call.muted} aria-label={call.muted ? 'Turn the mic on' : 'Turn the mic off'} title={call.muted ? 'Mic off' : 'Mic on'}>
              {I(call.muted ? 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3M3 3l18 18' : 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3')}
            </button>
          </>}
          {dict.on ? <button type="button" className="round-send" onClick={() => dict.send((t) => submit(t, true))} aria-label="Send"><ArrowUp /></button>
            : calling && q.trim() ? <button className="round-send" aria-label="Send to the call"><ArrowUp /></button>
            : calling ? <button type="button" className="round-send call-end" onClick={() => setCalling(false)} aria-label="End the call" title="End the call">{I('M6 6l12 12M18 6L6 18')}</button>
            : q.trim() || atItem || busy
            ? <button className="round-send" disabled={!(q.trim() || atItem) || busy} aria-label="Send"><ArrowUp /></button>
            : <button type="button" className="round-send voice-call" onClick={() => setCalling(true)} aria-label={`Talk with ${blobName}`} title={`Talk with ${blobName}`}>
                {I('M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4')}
              </button>}
        </form>
        {clarify && !busy && (
          <div ref={askBack} className="board-clarify" role="group" aria-label={clarify.question}>
            <p>{plainMaths(clarify.question)}</p>
            <div>{clarify.options.map((o) => <button key={o} type="button" onClick={() => { const c = clarify; setClarify(null); void ask(`I meant ${o}. ${c.original}`) }}>{plainMaths(o)}</button>)}
              <button type="button" className="board-clarify-other" onClick={() => { setClarify(null); (document.querySelector('.draw .composer input') as HTMLInputElement | null)?.focus() }}>Something else</button></div>
          </div>
        )}
        <div className="warn" role="status">{markError || <>{micError && <b className="mic-error">{micError} </b>}AI can make mistakes. Check important answers.{offline && ' Last answer: offline mode.'}</>}</div>
      </div>
      {showModel && model && <Suspense fallback={null}><ModelViewer model={model} home={motion.home} onClose={() => setShowModel(false)} /></Suspense>}
      {study && (
        <FlashCards cards={study.cards} home={motion.home} onClose={() => setStudy(null)} />
      )}
    </div>
  )
}
