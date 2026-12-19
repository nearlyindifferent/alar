import { useEffect, useRef, useState } from 'react'
import type { Model3d } from '../lib/model3d'
import { boardLook, handFont } from './boardHand'
import { mountModel } from './modelScene'
import './modelViewer.css'

/** A 3D model living on the board as an Excalidraw embeddable. three.js only loads, and only renders, while the card is on screen. */
export default function BoardModel({ model, onOpen }: { model: Model3d; onOpen: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof mountModel> | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = stage.current!
    let visible = false
    const text = [model.title, 'xyz0123456789.−', ...model.parts.map(p => p.label),
      ...model.points?.map(p => p.label) ?? [], ...model.vectors?.map(v => v.label) ?? []].join('')
    // Off screen (or hidden by the board), the scene is disposed, so a board full of models costs nothing.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) {
        scene.current?.dispose()
        scene.current = null
        return
      }
      if (scene.current) return
      Promise.all([import('three'), handFont(text)]).then(([three]) => {
        if (visible && !scene.current) scene.current = mountModel(three, el, model)
      }).catch(() => setFailed(true))
    })
    io.observe(el)
    return () => {
      visible = false
      io.disconnect()
      scene.current?.dispose()
      scene.current = null
    }
  }, [model])

  return (
    <div className="model-panel model-card" data-clean={boardLook().family === 6 || undefined}
      onKeyDown={e => {
        if (e.key === 'Home') scene.current?.reset()
        if (e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); scene.current?.turn(e.key) }
      }}>
      <header>
        <h2>{model.title}</h2>
        <button onClick={onOpen} aria-label="Open 3D model full screen" title="Full screen">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      </header>
      <div className="model-stage" ref={stage} tabIndex={0} role="group" aria-label="3D model. Click the card, then drag to turn."
        onDoubleClick={() => scene.current?.reset()}>
        {!failed && <div className="model-ring" />}
        {failed && <p role="status">This model needs WebGL.</p>}
      </div>
    </div>
  )
}
