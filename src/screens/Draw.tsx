import { useEffect, useRef, useState } from 'react'
import { CaptureUpdateAction, convertToExcalidrawElements, Excalidraw, exportToBlob, newElementWith } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import '@excalidraw/excalidraw/index.css'
import { LiquidBlob } from '../anim/LiquidBlob'
import { useBoardMotion } from '../anim/boardMotion'
import '../anim/board.css'
import { askBoard, type Diagram } from '../lib/blob'
import { drawingSkeleton, INKS, type Drawing } from '../lib/sketch'
import { uid, useAlar } from '../lib/store'
import { updateNote } from '../lib/subjects'
import { canListen, listen, say } from '../lib/voice'
import { ArrowUp } from '../components/icons'
import type { Source } from '../lib/types'

type El = { id: string; type: string; text?: string; x: number; y: number; width: number; height: number; isDeleted?: boolean }

/** Wrap long lines so text placed on the board stays readable. */
const wrap = (t: string, w = 64) => t.split('\n').flatMap((line) => {
  const out: string[] = []
  let cur = ''
  for (const word of line.split(' ')) {
    if ((cur + ' ' + word).trim().length > w && cur) { out.push(cur); cur = word } else cur = (cur + ' ' + word).trim()
  }
  return [...out, cur]
})

/** Maths written for KaTeX ($x^2$, \\dfrac, \\sqrt) turned into plain text the hand-drawn font can show. */
export const plainMaths = (t: string) => t
  .replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)').replace(/√/g, 'sqrt') // before frac: roots sit inside fractions
  .replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
  .replace(/\\pm/g, '±').replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\(left|right)/g, '')
  .replace(/\$([^$]+)\$/g, '$1')
  .replace(/[ᵐⁿⁱˣʸ⁺⁻]+/g, (m) => '^' + [...m].map((c) => 'mnixy+-'['ᵐⁿⁱˣʸ⁺⁻'.indexOf(c)]).join('')) // the hand font has no raised letters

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

/** Excalidraw measures text with Excalifont only, but draws missing glyphs (×, ±, …) in a fallback font, so long
 * lines got cut off. Re-measure each text block the way the canvas will draw it, and never let it be narrower. */
let ctx: CanvasRenderingContext2D | null = null
function fit<T extends { type: string; text?: string; width: number; fontSize?: number }>(els: readonly T[]): T[] {
  ctx ??= document.createElement('canvas').getContext('2d')
  return els.map((e) => {
    if (e.type !== 'text' || !e.text || !ctx) return e
    ctx.font = `${e.fontSize ?? 20}px Excalifont, Xiaolai, sans-serif`
    const w = Math.max(...e.text.split('\n').map((l) => ctx!.measureText(l).width))
    return w > e.width ? { ...e, width: Math.ceil(w) + 4 } : e
  })
}

/** The hand-drawn font (Excalifont) is loaded on demand; wait for it before measuring text. */
// The font comes in pieces by character range; passing the text loads every piece it needs (^, ², ×), not just a-z.
const handFont = (text = 'a') => Promise.all([16, 20].map((px) => document.fonts.load(`${px}px Excalifont, Xiaolai`, text))).catch(() => undefined)

// Tools that put ink down, and the soft fill that goes with each ink.
const INKING = new Set(['freedraw', 'text', 'rectangle', 'ellipse', 'arrow', 'line'])
const SOFT: Record<string, string> = { [INKS.black]: '#f1f3f5', [INKS.blue]: '#dbe4ff', [INKS.red]: '#ffe3e3', [INKS.green]: '#d3f9d8', [INKS.orange]: '#ffe8cc', [INKS.purple]: '#e5dbff' }

const BLOB_INK = '#1d3fe0'
const YOU_INK = '#6b6b6b'

/** Blob's answer as board elements: the words, then (if any) a diagram of boxes and arrows under them. */
export function answerElements(text: string, diagram: Diagram | undefined, x: number, y: number, drawing?: Drawing) {
  const lines = wrap('Blob: ' + plainMaths(text), 56)
  const sk: Record<string, unknown>[] = [{ type: 'text', x, y, text: lines.join('\n'), fontSize: 20, strokeColor: BLOB_INK }]
  if (drawing) sk.push(...drawingSkeleton(drawing, x, y + lines.length * 26 + 40))
  else if (diagram) {
    const top = y + lines.length * 26 + 40
    const tag = uid()
    const id = (n: string) => `${tag}-${n}`
    // Rows of 3 that snake (the second row runs right to left), so a chain of steps wraps straight down.
    // Gaps are wide enough for a short arrow label.
    const W = 190, H = 74, GAP = 140, ROW_GAP = 100, PER_ROW = 3
    const at = (i: number) => {
      const row = Math.floor(i / PER_ROW), col = row % 2 ? PER_ROW - 1 - (i % PER_ROW) : i % PER_ROW
      return { x: x + col * (W + GAP), y: top + row * (H + ROW_GAP) }
    }
    diagram.nodes.forEach((n, i) => sk.push({ type: 'rectangle', id: id(n.id), ...at(i), width: W, height: H, strokeColor: BLOB_INK, backgroundColor: '#eef1ff', fillStyle: 'solid', roundness: { type: 3 }, label: { text: n.label, fontSize: 18, strokeColor: BLOB_INK } }))
    diagram.edges.forEach((e) => {
      // Draw each arrow from edge to edge toward its target: sideways within a row, up or down between rows.
      const a = at(diagram.nodes.findIndex((n) => n.id === e.from)), b = at(diagram.nodes.findIndex((n) => n.id === e.to))
      const side = a.y === b.y
      const from = side ? { x: b.x > a.x ? a.x + W : a.x, y: a.y + H / 2 } : { x: a.x + W / 2, y: b.y > a.y ? a.y + H : a.y }
      const to = side ? { x: b.x > a.x ? b.x : b.x + W, y: b.y + H / 2 } : { x: b.x + W / 2, y: b.y > a.y ? b.y : b.y + H }
      const pad = 6 // a little air between the arrow and the boxes
      const ux = Math.sign(to.x - from.x) * (side ? pad : 0), uy = Math.sign(to.y - from.y) * (side ? 0 : pad)
      sk.push({ type: 'arrow', x: from.x + ux, y: from.y + uy, width: to.x - from.x - 2 * ux, height: to.y - from.y - 2 * uy, strokeColor: BLOB_INK, start: { id: id(e.from) }, end: { id: id(e.to) }, ...(e.label ? { label: { text: e.label, fontSize: 14 } } : {}) })
    })
  }
  return fit(convertToExcalidrawElements(sk as never))
}

/** Elements as a PNG data URL, so Blob can read drawings and handwriting. Undefined when there is nothing but text. */
async function pngOf(elements: readonly El[]): Promise<string | undefined> {
  if (!elements.some((e) => e.type !== 'text')) return undefined // text alone is already sent as text
  const blob = await exportToBlob({ elements: elements as never, appState: { exportBackground: true, viewBackgroundColor: '#ffffff' }, files: null, mimeType: 'image/png', maxWidthOrHeight: 1200 })
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(blob) })
}
export const drawingPng = (scene?: string) => pngOf(JSON.parse(scene || '[]'))

const I = (d: string) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
const TOOLS = [
  ['selection', 'Select', I('M6 3l12 8-5.5 1.5L10 18z')],
  ['freedraw', 'Pen', I('M4 20l3.5-.8L19 7.7 16.3 5 4.8 16.5zM14.5 6.8l2.7 2.7')],
  ['text', 'Text', I('M5 6h14M12 6v13')],
  ['rectangle', 'Box', I('M5 6h14a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z')],
  ['ellipse', 'Circle', I('M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z')],
  ['arrow', 'Arrow', I('M5 19L19 5M10 5h9v9')],
  ['eraser', 'Eraser', I('M8 20h11M4.5 15.5l9-9 6 6-7.5 7.5H8.5z')],
  ['hand', 'Move the board', I('M8 12V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-4.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-.5a6 6 0 01-5.1-2.8l-2.2-3.6a1.5 1.5 0 012.5-1.6L8 14')],
] as const

type Props = { note: Source; subjectName: string; firstAsk?: string }

/** A note is a board, and the board is the chat: write or draw anything, ask Blob at the bottom, and Blob writes its
 * answer (and diagrams) onto the board. Select something first to ask about just that part. Saves itself. */
export default function Draw({ note, subjectName, firstAsk }: Props) {
  const blobName = useAlar((s) => s.settings.blobName)
  // Wait for the hand font before the first scene is measured, or the first lines are cut off.
  const [initial] = useState(() => handFont(note.scene ?? plainMaths(note.text)).then(() => ({ elements: fit((note.scene ? JSON.parse(note.scene) : seed(note.text)) as ReturnType<typeof seed>), appState: { viewBackgroundColor: '#ffffff' }, scrollToContent: true })))
  const last = useRef(note.scene ?? '')
  const timer = useRef(0)
  const api = useRef<ExcalidrawImperativeAPI | null>(null)
  const motion = useBoardMotion()
  const asked = useRef(false)
  const [tools, setTools] = useState(false)
  const [tool, setTool] = useState('selection')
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
      if (!picked) return e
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
  const [picked, setPicked] = useState(0)
  const [voice, setVoice] = useState(() => localStorage.getItem('alar.voice') === '1')
  const [offline, setOffline] = useState(false)

  // Talking to Blob: speak, the words appear in the box, then Blob answers on the board and out loud.
  const [hearing, setHearing] = useState<(() => void) | null>(null)
  const [micError, setMicError] = useState('')
  const talk = () => {
    if (hearing) return hearing()
    setMicError('')
    setHearing(() => listen(setQ, (t, err) => {
      setHearing(null)
      if (t) void ask(t, true)
      else if (err === 'not-allowed' || err === 'service-not-allowed') setMicError('Allow the microphone to talk to ' + blobName + '.')
      else if (err && err !== 'aborted' && err !== 'no-speech') setMicError('Could not hear that. Try again, or type.')
    }))
  }

  // Excalidraw registers the font's pieces only when the board mounts, so text measured before that (the note
  // and saved boards) can be too narrow. Once the board is up and the pieces are loaded, widen any text that needs it.
  const refit = async (a: ExcalidrawImperativeAPI) => {
    const els = a.getSceneElements()
    await handFont(els.map((e) => ('text' in e ? e.text : '')).join(''))
    await document.fonts.ready
    const now = a.getSceneElements()
    const fitted = fit(now)
    if (fitted.every((e, i) => e === now[i])) return
    a.updateScene({ elements: now.map((e, i) => (fitted[i] === e ? e : newElementWith(e, { width: fitted[i].width }))), captureUpdate: CaptureUpdateAction.NEVER })
  }

  const ask = async (question: string, spoken = false) => {
    const a = api.current
    if (!a || !question.trim() || busy) return
    setQ(''); setBusy(true)
    const all = a.getSceneElements().filter((e) => !e.isDeleted)
    const sel = all.filter((e) => a.getAppState().selectedElementIds[e.id])
    const focus = sel.length ? sel : all
    const board = all.filter((e) => e.type === 'text').sort((p, r) => p.y - r.y || p.x - r.x).map((e) => e.text).join('\n\n') // a blank line between blocks, so Blob can tell them apart
    // Questions go under everything on the board, or beside the part the student selected.
    const left = all.length ? Math.min(...all.map((e) => e.x)) : 0
    const x = sel.length ? Math.max(...sel.map((e) => e.x + e.width)) + 80 : left
    let y = sel.length ? Math.min(...sel.map((e) => e.y)) : all.length ? Math.max(...all.map((e) => e.y + e.height)) + 60 : 0
    await handFont(question) // text is measured when it is made: measure with the real hand-drawn font, or lines get cut off
    const you = fit(convertToExcalidrawElements([{ type: 'text', x, y, text: wrap('You: ' + question.trim(), 56).join('\n'), fontSize: 16, strokeColor: YOU_INK }] as never))
    a.updateScene({ elements: [...a.getSceneElements(), ...you] })
    motion.focus(a, you)
    y += you[0].height + 18
    motion.think(a, x, y)
    const reply = await askBoard(question.trim(), board, note.subjectId, note.chapter, await pngOf(focus))
    await handFont(plainMaths(reply.text) + JSON.stringify(reply.diagram ?? reply.drawing ?? ''))
    const ans = answerElements(reply.text, reply.diagram, x, y, reply.drawing)
    a.updateScene({ elements: [...a.getSceneElements(), ...ans], captureUpdate: CaptureUpdateAction.IMMEDIATELY })
    motion.focus(a, ans)
    setOffline(reply.brain === 'rules')
    if (voice || spoken) say(reply.text, () => {}, () => {})
    await motion.write(ans)
    setBusy(false)
  }

  useEffect(() => { localStorage.setItem('alar.voice', voice ? '1' : '0') }, [voice])

  return (
    <div className="draw">
      <Excalidraw
        excalidrawAPI={(x) => {
          api.current = x
          void refit(x)
          if (firstAsk && !asked.current) { asked.current = true; setTimeout(() => void ask(firstAsk), 300) }
        }}
        initialData={initial}
        UIOptions={{ canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, changeViewBackgroundColor: false }, tools: { image: false } }}
        onChange={(elements, appState) => {
          setTool(appState.activeTool.type)
          setPicked(Object.keys(appState.selectedElementIds).length)
          setColor(appState.currentItemStrokeColor)
          setWidth(appState.currentItemStrokeWidth)
          setSize(appState.currentItemFontSize)
          setFill(appState.currentItemBackgroundColor !== 'transparent')
          setSelKinds([...new Set(elements.filter((e) => appState.selectedElementIds[e.id]).map((e) => e.type))].sort().join(','))
          clearTimeout(timer.current)
          timer.current = window.setTimeout(() => {
            const live = (elements as readonly El[]).filter((e) => !e.isDeleted)
            const scene = JSON.stringify(live)
            if (scene === last.current) return
            last.current = scene
            const text = live.filter((e) => e.type === 'text').sort((a, b) => a.y - b.y || a.x - b.x).map((e) => e.text).join('\n\n')
            updateNote(note.id, { scene, text })
          }, 400)
        }}
      />

      <div className="board-ink" aria-hidden ref={motion.layer} />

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
        <button className="toolbox-btn" onClick={() => { setTools(!tools); if (tools) api.current?.setActiveTool({ type: 'selection' }) }} aria-label={tools ? 'Close tools' : 'Draw and write'} aria-expanded={tools} title={tools ? 'Close tools' : 'Draw and write'}>
          {tools ? I('M6 6l12 12M18 6L6 18') : I('M11 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5M17.5 3.5l3 3L12 15H9v-3z')}
        </button>
      </div>

      <div className="board-ask">
        {!busy && (
          <div className="board-chips">
            {picked > 0
              ? <span className="board-hint">Asking about the {picked} thing{picked === 1 ? '' : 's'} you selected</span>
              : ['Explain this board', 'Quiz me on this', 'Check my working'].map((c) => <button key={c} className="chip" onClick={() => void ask(c)}>{c}</button>)}
          </div>
        )}
        <form className="composer" onSubmit={(e) => { e.preventDefault(); void ask(q) }}>
          <span className="board-blob" ref={motion.home}><LiquidBlob mood={busy ? 'thinking' : 'idle'} size={44} compact /></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={hearing ? 'Listening...' : busy ? `${blobName} is writing...` : `Ask ${blobName} about ${picked ? 'what you selected' : `this ${subjectName} board`}`} aria-label={`Ask ${blobName}`} disabled={busy} />
          {canListen && (
            <button type="button" className={`board-voice board-mic ${hearing ? 'on' : ''}`} onClick={talk} disabled={busy} aria-pressed={!!hearing} aria-label={hearing ? 'Stop listening' : `Talk to ${blobName}`} title={hearing ? 'Listening... tap to stop' : `Talk to ${blobName}`}>
              {I('M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3')}
            </button>
          )}
          <button type="button" className={`board-voice ${voice ? 'on' : ''}`} onClick={() => setVoice(!voice)} aria-pressed={voice} aria-label="Read answers aloud" title="Read answers aloud">
            {I(voice ? 'M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11' : 'M4 10v4h3l5 4V6L7 10zM17 10l4 4M21 10l-4 4')}
          </button>
          <button className="round-send" disabled={!q.trim() || busy} aria-label="Send"><ArrowUp /></button>
        </form>
        <div className="warn">{micError && <b className="mic-error">{micError} </b>}{blobName} can make mistakes. Check important answers.{offline && ' Last answer: offline mode.'}</div>
      </div>
    </div>
  )
}
