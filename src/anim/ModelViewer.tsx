import { useLayoutEffect, useRef, useState } from 'react'
import { Close } from '../components/icons'
import type { Model3d } from '../lib/model3d'
import type { PanelProps } from './StudyPanel'
import { offset } from './motion'
import { move, still } from './startMotion'
import { boardLook, handFont } from './boardHand'
import { mountModel } from './modelScene'
import { spring } from './pageMotion'
import './modelViewer.css'

export default function ModelViewer({ home, model, onClose }: PanelProps & { model: Model3d }) {
  const panel = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof mountModel> | null>(null)
  const closing = useRef(false)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)

  useLayoutEffect(() => {
    const el = panel.current!
    const board = el.parentElement!
    function position() {
      const rect = board.getBoundingClientRect()
      el.style.left = rect.left + 'px'
      el.style.right = innerWidth - rect.right + 'px'
      el.style.top = rect.top + 'px'
      el.style.bottom = innerHeight - rect.bottom + 'px'
      el.style.maxWidth = rect.width - 24 + 'px'
      el.style.maxHeight = rect.height - 24 + 'px'
    }
    position()
    el.showModal()
    stage.current!.focus({ preventScroll: true })
    const resize = new ResizeObserver(position)
    resize.observe(board)
    let disposed = false
    const from = home.current && offset(home.current.getBoundingClientRect(), el.getBoundingClientRect())
    const arrival = !still() && from ? move(el, [
      { transform: from + ' scale(.08)', opacity: 0 },
      { transform: 'scale(1.012)', opacity: 1, offset: .75 },
      { transform: 'none' },
    ], 490, 0, spring) : null
    // Measure labels only after the relevant pieces of the board font are ready.
    const text = [model.title, 'xyz0123456789.−', ...model.parts.map(p => p.label),
      ...model.points?.map(p => p.label) ?? [], ...model.vectors?.map(v => v.label) ?? []].join('')
    Promise.all([import('three'), handFont(text)]).then(([three]) => {
      if (disposed) return
      scene.current = mountModel(three, stage.current!, model)
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => {
      disposed = true
      arrival?.cancel()
      resize.disconnect()
      scene.current?.dispose()
      scene.current = null
      el.close()
    }
  }, [home, model])

  function close() {
    if (closing.current) return
    closing.current = true
    const el = panel.current!
    if (!home.current || still()) return onClose()
    const back = offset(home.current.getBoundingClientRect(), el.getBoundingClientRect())
    move(el, [{ transform: 'none' }, { transform: back + ' scale(.06)', opacity: 0 }], 320, 0, spring, 'forwards').onfinish = onClose
  }

  return (
    <dialog ref={panel} aria-label={model.title} className="model-panel" data-clean={boardLook().family === 6 || undefined}
      onCancel={e => { e.preventDefault(); close() }} onKeyUp={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.key === 'Home') scene.current?.reset()
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          scene.current?.turn(e.key)
        }
      }}>
      <header>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--blob-accent, var(--accent))" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
          <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" />
        </svg>
        <h2>{model.title}</h2>
        <button onClick={close} aria-label="Close 3D model"><Close size={19} /></button>
      </header>
      <div className="model-stage" ref={stage} tabIndex={0} role="group" aria-label="3D model. Drag or use arrow keys to turn. Double tap or press Home to reset.">
        {!failed && <div className="model-ring" />}
        {failed && <p role="status">This model needs WebGL. You can still read the answer on your board.</p>}
      </div>
      {!failed && <footer>
        <span>Drag to turn<span className="model-zoom"> · Scroll to zoom</span></span>
        <button className="model-spin" aria-label={paused ? 'Resume spin' : 'Pause spin'} title={paused ? 'Resume spin' : 'Pause spin'}
          onClick={() => { if (scene.current) setPaused(scene.current.toggleSpin()) }}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            {paused ? <path d="M5 3 17 10 5 17z" /> : <path d="M5 4h3v12H5zM12 4h3v12h-3z" />}
          </svg>
        </button>
        <button onClick={() => scene.current?.reset()} aria-label="Reset view" title="Reset view">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6" />
          </svg>
        </button>
      </footer>}
    </dialog>
  )
}
