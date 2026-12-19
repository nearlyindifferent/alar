import { useEffect, useRef, useState } from 'react'
import type { Model3d } from '../lib/model3d'
import { boardLook, handFont } from './boardHand'
import { mountModel } from './modelScene'
import './modelViewer.css'

/** A 3D model living on the board as an Excalidraw embeddable. three.js only loads, and only renders, while the card is on screen. */
export default function BoardModel({ model, locked, onLock, onOpen }: { model: Model3d; locked: boolean; onLock: () => void; onOpen: () => void }) {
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
    <div className="model-panel model-card" data-locked={locked || undefined} data-clean={boardLook().family === 6 || undefined}
      onKeyDown={e => {
        if (e.key === 'Home') scene.current?.reset()
        if (e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); scene.current?.turn(e.key) }
      }}>
      <header>
        <h2>{model.title}</h2>
        <button onClick={onLock} aria-pressed={locked} aria-label={locked ? 'Unlock to move with its answer' : 'Lock in place'} title={locked ? 'Locked. Click to move it' : 'Lock'}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="5" y="11" width="14" height="9" rx="2.5" />
            <path d={locked ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.5-2'} />
          </svg>
        </button>
        <button onClick={onOpen} aria-label="Open 3D model full screen" title="Full screen">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      </header>
      <div className="model-stage" ref={stage} tabIndex={0} role="group" aria-label={locked ? "3D model. Drag to turn." : "3D model. Drag the top bar to move it with its answer."}
        onDoubleClick={() => scene.current?.reset()}>
        {!failed && <div className="model-ring" />}
        {failed && <p role="status">This model needs WebGL.</p>}
      </div>
    </div>
  )
}
