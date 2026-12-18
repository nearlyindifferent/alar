import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { Close } from '../components/icons'
import { LiquidBlob } from './LiquidBlob'
import { offset, play, reduced } from './motion'
import './studyPanel.css'

export type PanelProps = {
  home: RefObject<HTMLSpanElement | null>
  onClose: () => void
}

type Props = PanelProps & {
  title: string
  count: string
  progress: number
  step: number
  shortcut?: (event: KeyboardEvent<HTMLDialogElement>) => void
  children: ReactNode
}

export function StudyPanel({ home, onClose, title, count, progress, step, shortcut, children }: Props) {
  const panel = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = panel.current!
    const board = el.parentElement!
    // Blob sits at the top of the board now, so find the ask bar from the board.
    const bar = board.querySelector('.board-ask')!
    // A native modal keeps Tab and pointer input off the canvas. Its fixed
    // position needs the real board bounds, including sidebars and phone tools.
    function position() {
      const rect = board.getBoundingClientRect()
      const bottom = bar.getBoundingClientRect().top
      el.style.left = rect.left + 'px'
      el.style.right = innerWidth - rect.right + 'px'
      // In landscape borrow the title area before encroaching on the bar.
      const top = bottom - rect.top < 230 ? 8 : rect.top + 8
      const end = bottom - 12
      el.style.top = top + 'px'
      el.style.bottom = innerHeight - end + 'px'
      el.style.maxHeight = end - top + 'px'
      el.style.maxWidth = rect.width - 16 + 'px'
    }
    position()
    el.showModal()
    const resize = new ResizeObserver(position)
    resize.observe(board)
    resize.observe(bar)
    const arrival = reduced() ? null : play(el, [
      { transform: `${offset(home.current!.getBoundingClientRect(), el.getBoundingClientRect())} scale(.09)`, opacity: 0 },
      { transform: 'translateY(-4px) scale(1.006)', opacity: 1, offset: .76 },
      { transform: 'none' },
    ], 530)
    return () => {
      resize.disconnect()
      arrival?.cancel()
      el.close()
    }
  }, [home])

  useLayoutEffect(() => {
    const el = panel.current!
    el.scrollTop = 0
    const start = el.querySelector<HTMLElement>('[data-study-start]') ?? el
    start.focus({ preventScroll: true })
  }, [step])

  return (
    <dialog className="study-panel" ref={panel} aria-label={title}
      onCancel={onClose} onKeyUp={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
        if (!e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey) shortcut?.(e)
      }}>
      <header className="study-head">
        <b>{title}</b>
        <span>{count}</span>
        <button aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}><Close size={19} /></button>
      </header>
      <div className="study-track" aria-hidden><div style={{ transform: `scaleX(${progress})` }} /></div>
      {children}
    </dialog>
  )
}

export function StudyResult({ text, retry, onClose }: { text: string; retry?: () => void; onClose: () => void }) {
  return (
    <div className="study-result">
      <LiquidBlob mood="happy" size={112} />
      <h2 role="status">{text}</h2>
      <div className="study-actions">
        {retry && <button onClick={retry}>Try again</button>}
        <button className="study-primary" data-study-start onClick={onClose}>Done</button>
      </div>
    </div>
  )
}
