import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AgentNotice } from '../lib/agent'
import '../styles/actionPills.css'

type Item = AgentNotice & { id: number }

// Mounted above the workspace so the receipt and its Undo survive a change of page.
export function ActionPills() {
  const [items, setItems] = useState<Item[]>([])
  const stack = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let next = 0
    let batch = 0
    const timers = new Set<number>()
    const receive = (event: Event) => {
      const notice = (event as CustomEvent<AgentNotice>).detail
      const id = ++next
      // Keep all actions from one reply together, plus any Undo still available.
      const first = !batch
      if (first) { batch = id; queueMicrotask(() => { batch = 0 }) }
      setItems(prev => [...(first ? prev.filter(x => x.undo) : prev), { ...notice, id }])
      const timer = window.setTimeout(() => {
        setItems(prev => prev.filter(x => x.id !== id))
        timers.delete(timer)
      }, notice.undo ? 12000 : 8000)
      timers.add(timer)
    }
    window.addEventListener('alar:action', receive)
    return () => { window.removeEventListener('alar:action', receive); timers.forEach(clearTimeout) }
  }, [])

  useLayoutEffect(() => {
    const el = stack.current
    if (!el || !items.length) return
    const id = items.at(-1)?.boardId
    const position = () => {
      const drawer = innerWidth <= 1100 && document.querySelector('.ws-plan.is-open')
      const form = id && document.querySelector('[data-ask-board="' + CSS.escape(id) + '"]')
      const anchor = drawer || form || document.querySelector('.ws-main .composer')
      const box = anchor ? anchor.getBoundingClientRect() : null
      const width = Math.min(530, innerWidth - 24, Math.max(300, box?.width ?? 530))
      const center = box ? box.left + box.width / 2 : innerWidth / 2
      const below = box && !drawer && box.bottom < innerHeight - 200
      const ask = anchor?.closest('.board-ask')
      const top = (ask?.querySelector('.call-stage.is-low') ?? ask)?.getBoundingClientRect().top ?? box?.top
      el.style.width = width + 'px'
      el.style.left = Math.max(12, Math.min(innerWidth - width - 12, center - width / 2)) + 'px'
      el.style.top = below ? box.bottom + 40 + 'px' : 'auto'
      el.style.bottom = below ? 'auto' : (top && !drawer ? innerHeight - top + 10 : 26) + 'px'
    }
    position()
    el.scrollTop = el.scrollHeight
    const observer = new ResizeObserver(position)
    document.querySelectorAll('.ws-main, .ws-main .composer').forEach(x => observer.observe(x))
    window.addEventListener('resize', position)
    document.addEventListener('transitionend', position)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      document.removeEventListener('transitionend', position)
    }
  })

  function undo(item: Item) {
    const text = item.undo?.() ? 'Undone.' : 'This has changed since then.'
    setItems(prev => prev.map(x => x.id === item.id ? { ...x, text, undo: undefined } : x))
  }
  return (
    <div ref={stack} className="action-pills" role="status" aria-live="polite">
      {items.map(item => (
        <div className="action-pill" key={item.id}>
          <span>{item.text}</span>
          {item.undo && <button type="button" onClick={() => undo(item)}>Undo</button>}
        </div>
      ))}
    </div>
  )
}
