import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { convertToExcalidrawElements, Excalidraw } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import '@excalidraw/excalidraw/index.css'
import '../index.css'
import '../anim/board.css'
import './styleDemo.css'
import { LiquidBlob } from '../anim/LiquidBlob'
import { useBoardMotion } from '../anim/boardMotion'
import { BLOB_INK, YOU_INK } from '../anim/boardHand'
import { drawingSkeleton, svgDrawing } from '../lib/sketch'
import { applyTheme } from '../lib/theme'

// A board style demo: the same ready-made Blob answer in three styles, written with the real board animation. No AI.
const NUNITO = 6 // Excalidraw's built-in modern rounded font
const QUESTION = 'You: Draw a plant cell and label it'
const ANSWER = 'A plant cell has a wall, a membrane,\na nucleus, chloroplasts and a big vacuole.\nChloroplasts make food from sunlight.'
const CELL = `<svg viewBox="0 0 100 100"><g fill="none" stroke-width="0.6" font-size="4">
<rect x="28" y="16" width="44" height="68" rx="7" stroke="#2f9e44"/>
<rect x="31" y="19" width="38" height="62" rx="5" stroke="#1d3fe0"/>
<ellipse cx="54" cy="54" rx="10" ry="17" stroke="#7048e8" fill="#7048e8"/>
<circle cx="41" cy="32" r="6.5" stroke="#1d3fe0" fill="#1d3fe0"/>
<circle cx="41" cy="32" r="2" stroke="#1d3fe0" fill="#1d3fe0"/>
<ellipse cx="37" cy="50" rx="3.6" ry="2.2" stroke="#2f9e44" fill="#2f9e44"/>
<ellipse cx="38" cy="65" rx="3.6" ry="2.2" stroke="#2f9e44" fill="#2f9e44"/>
<ellipse cx="62" cy="29" rx="3.6" ry="2.2" stroke="#2f9e44" fill="#2f9e44"/>
<ellipse cx="45" cy="76" rx="3.6" ry="2.2" stroke="#2f9e44" fill="#2f9e44"/>
<line x1="23" y1="20" x2="28.5" y2="22" stroke="#1e1e1e"/><text x="22" y="21" text-anchor="end" stroke="none" fill="#1e1e1e">Cell wall</text>
<line x1="23" y1="32" x2="34.5" y2="32" stroke="#1e1e1e"/><text x="22" y="33" text-anchor="end" stroke="none" fill="#1e1e1e">Nucleus</text>
<line x1="23" y1="50" x2="33.4" y2="50" stroke="#1e1e1e"/><text x="22" y="51" text-anchor="end" stroke="none" fill="#1e1e1e">Chloroplast</text>
<line x1="77" y1="24" x2="69" y2="26" stroke="#1e1e1e"/><text x="78" y="25" stroke="none" fill="#1e1e1e">Membrane</text>
<line x1="77" y1="54" x2="64" y2="54" stroke="#1e1e1e"/><text x="78" y="55" stroke="none" fill="#1e1e1e">Vacuole</text>
</g></svg>`

// The two board styles in Profile, Settings, Board style (see BOARD_STYLES in anim/boardHand.ts).
const STYLES = [
  { key: 'clean', title: 'Clean', note: 'Neat lines and a modern font, like a textbook. The default.', rough: 0, family: NUNITO },
  { key: 'sketch', title: 'Sketch', note: 'Hand-drawn lines and handwriting, like a whiteboard.', rough: 1, family: 5 },
]

// Text is measured when it is made; measure again with the loaded font so no line is cut off.
let pen: CanvasRenderingContext2D | null = null
const widthOf = (text: string, px: number, family: number) => {
  pen ??= document.createElement('canvas').getContext('2d')
  if (!pen) return 0
  pen.font = `${px}px ${family === NUNITO ? 'Nunito' : 'Excalifont'}`
  return Math.max(...text.split('\n').map((l) => pen!.measureText(l).width))
}

function answer(rough: number, family: number) {
  const d = svgDrawing(CELL)
  const pic = d ? drawingSkeleton(d, -10, 150, 400).map((e) => (e.type === 'text' ? { ...e, fontFamily: family } : { ...e, roughness: rough })) : []
  return convertToExcalidrawElements(([
    { type: 'text', x: 0, y: 0, text: QUESTION, fontSize: 16, strokeColor: YOU_INK, fontFamily: family },
    { type: 'text', x: 0, y: 40, text: ANSWER, fontSize: 20, strokeColor: BLOB_INK, fontFamily: family },
    ...pic,
  ] as { type: string; text?: string; fontSize?: number; [k: string]: unknown }[]).map((e) => (e.type === 'text' && e.text ? { ...e, width: Math.ceil(widthOf(e.text, e.fontSize ?? 20, family) * (family === NUNITO ? 1 : 1.12)) + 6 } : e)) as never)
}

function Panel({ style, run }: { style: (typeof STYLES)[number]; run: number }) {
  const api = useRef<ExcalidrawImperativeAPI | null>(null)
  const [ready, setReady] = useState(false)
  const [writing, setWriting] = useState(false)
  const motion = useBoardMotion()
  useEffect(() => {
    const a = api.current
    if (!ready || !a) return
    let gone = false
    void (async () => {
      await Promise.all(['Nunito', 'Excalifont'].map((f) => document.fonts.load(`20px ${f}`, ANSWER + QUESTION))).catch(() => undefined)
      if (gone) return
      motion.finish(true)
      const els = answer(style.rough, style.family)
      const [you, ...rest] = els
      a.updateScene({ elements: [you] })
      a.scrollToContent(els, { fitToViewport: true, viewportZoomFactor: 0.86 })
      setWriting(true)
      motion.think(a, rest[0].x, rest[0].y)
      await new Promise((r) => setTimeout(r, 1100))
      if (gone) return
      a.updateScene({ elements: els })
      await motion.write(rest)
      if (!gone) setWriting(false)
    })()
    return () => { gone = true }
  }, [run, ready]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="demo-col">
      <header>
        <span className="board-blob" ref={motion.home}><LiquidBlob mood={writing ? 'thinking' : 'idle'} size={64} compact expressive /></span>
        <div><h2>{style.title}</h2><p>{style.note}</p></div>
      </header>
      <div className="draw demo-board">
        <Excalidraw excalidrawAPI={(x) => { api.current = x; setReady(true) }} viewModeEnabled
          initialData={{ appState: { viewBackgroundColor: '#ffffff' } }}
          UIOptions={{ canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, changeViewBackgroundColor: false } }} />
        <div className="board-ink" aria-hidden ref={motion.layer} />
      </div>
    </section>
  )
}

function Demo() {
  const [run, setRun] = useState(1)
  useEffect(() => applyTheme('blue'), [])
  return (
    <main className="demo">
      <div className="demo-top">
        <div>
          <h1>Board styles</h1>
          <p>The same answer from Blob in both board styles, written with the real board animation. No AI: a ready-made answer.</p>
        </div>
        <button type="button" className="jump-back" onClick={() => setRun((r) => r + 1)}><b>Play again</b></button>
      </div>
      <div className="demo-grid">{STYLES.map((s) => <Panel key={s.key} style={s} run={run} />)}</div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Demo /></StrictMode>)
