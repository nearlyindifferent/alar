import { useRef } from 'react'
import { Excalidraw, exportToBlob } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { updateNote } from '../lib/subjects'
import type { Source } from '../lib/types'

/** The drawing board inside a note. Hand-drawn look comes from Excalidraw. Saves itself. */
export default function Draw({ note }: { note: Source }) {
  const last = useRef(note.scene ?? '[]')
  const timer = useRef(0)
  return (
    <div className="draw">
      <Excalidraw
        initialData={{ elements: JSON.parse(last.current), appState: { viewBackgroundColor: '#ffffff', currentItemFontFamily: 1 }, scrollToContent: true }}
        UIOptions={{ canvasActions: { loadScene: false, export: false, saveToActiveFile: false, toggleTheme: false, changeViewBackgroundColor: false } }}
        onChange={(elements) => {
          clearTimeout(timer.current)
          timer.current = window.setTimeout(() => {
            const scene = JSON.stringify(elements.filter((e) => !e.isDeleted))
            if (scene !== last.current) { last.current = scene; updateNote(note.id, { scene }) }
          }, 400)
        }}
      />
    </div>
  )
}

/** The drawing as a PNG data URL, so Blob can read it. Undefined when the note has no drawing. */
export async function drawingPng(scene?: string): Promise<string | undefined> {
  const elements = JSON.parse(scene || '[]')
  if (!elements.length) return undefined
  const blob = await exportToBlob({ elements, appState: { exportBackground: true, viewBackgroundColor: '#ffffff' }, files: null, mimeType: 'image/png', maxWidthOrHeight: 1200 })
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(blob) })
}
