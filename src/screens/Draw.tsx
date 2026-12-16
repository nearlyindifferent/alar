import { useRef } from 'react'
import { convertToExcalidrawElements, Excalidraw, exportToBlob } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { updateNote } from '../lib/subjects'
import type { Source } from '../lib/types'

type El = { type: string; text?: string; x: number; y: number; isDeleted?: boolean }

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
  return convertToExcalidrawElements(text.split(/\n{2,}/).filter((p) => p.trim()).map((p) => {
    const lines = wrap(p.trim())
    const el = { type: 'text' as const, x: 0, y, text: lines.join('\n'), fontSize: 20 }
    y += lines.length * 26 + 30
    return el
  }))
}

/** The note itself: a full freeform board with the hand-drawn look. Saves itself, and keeps the note's text
 * in step with the text on the board, so Blob and the levels can still read it. */
export default function Draw({ note }: { note: Source }) {
  const initial = useRef(note.scene ? JSON.parse(note.scene) : seed(note.text))
  const last = useRef(note.scene ?? '')
  const timer = useRef(0)
  return (
    <div className="draw">
      <Excalidraw
        initialData={{ elements: initial.current, appState: { viewBackgroundColor: '#ffffff' }, scrollToContent: true }}
        UIOptions={{ canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, changeViewBackgroundColor: false } }}
        onChange={(elements) => {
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
    </div>
  )
}

/** The board as a PNG data URL, so Blob can read drawings and handwriting. Undefined when nothing is drawn. */
export async function drawingPng(scene?: string): Promise<string | undefined> {
  const elements = JSON.parse(scene || '[]') as El[]
  if (!elements.some((e) => e.type !== 'text')) return undefined // text alone is already sent as text
  const blob = await exportToBlob({ elements: elements as never, appState: { exportBackground: true, viewBackgroundColor: '#ffffff' }, files: null, mimeType: 'image/png', maxWidthOrHeight: 1200 })
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(blob) })
}
