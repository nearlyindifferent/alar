import { useRef, useState, type PointerEvent } from 'react'
import { Check } from '../components/icons'
import { checkOrder, shuffledOrder } from '../lib/journeyOrder'
import { cue } from '../anim/onboardingSound'

type Drag = { pointer: number; start: number; from: number; to: number; dy: number }

export function OrderSteps({ steps, checked, onCheck }: {
  steps: string[]; checked: boolean; onCheck: (right: boolean) => void
}) {
  const [order, setOrder] = useState(shuffledOrder)
  const [selected, select] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag>()
  const rows = useRef<(HTMLButtonElement | null)[]>([])
  const dragged = useRef(false)

  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || checked) return
    const next = order.slice()
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    cue('pick') // a soft click each time a step lands in a new place
    setOrder(next)
    select(null)
    rows.current[to]?.focus({ preventScroll: true })
  }

  function track(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || drag.pointer !== e.pointerId || checked) return
    const dy = e.clientY - drag.start
    if (!dragged.current && Math.abs(dy) < 5) return
    dragged.current = true
    let to = drag.from
    rows.current.forEach((row, slot) => {
      const box = row!.getBoundingClientRect()
      if (e.clientY >= box.top && e.clientY <= box.bottom) to = slot
    })
    setDrag({ ...drag, dy, to })
  }

  return <>
    <p className="order-hint" aria-live="polite">{checked
      ? checkOrder(order) ? 'All four steps are in place.' : 'Correct order shown below.'
      : selected === null ? 'Drag a step, tap two positions or use the up and down keys.'
        : 'Tap where to move step ' + (selected + 1) + '.'}</p>
    <ol className="order-list" aria-label="Steps in order">
      {order.map((item, slot) => {
        const right = item === slot
        const moving = !checked && drag?.from === slot && drag.dy !== 0
        const target = !checked && drag?.to === slot && drag.from !== slot
        return (
          <li key={slot}>
            <button type="button" ref={el => { rows.current[slot] = el }}
              className="order-step" disabled={checked} aria-pressed={!checked && selected === slot}
              data-right={checked && right || undefined} data-target={target || undefined}
              aria-keyshortcuts="ArrowUp ArrowDown"
              onKeyDown={e => {
                if (e.key === 'Escape') select(null)
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                e.preventDefault()
                move(slot, slot + (e.key === 'ArrowUp' ? -1 : 1))
              }}
              onPointerDown={e => {
                if (e.button !== 0 || !e.isPrimary) return
                dragged.current = false
                e.currentTarget.setPointerCapture(e.pointerId)
                setDrag({ pointer: e.pointerId, from: slot, to: slot, start: e.clientY, dy: 0 })
              }}
              onPointerMove={track}
              onLostPointerCapture={() => setDrag(undefined)}
              onPointerUp={e => {
                if (drag?.pointer === e.pointerId && dragged.current) move(slot, drag.to)
                setDrag(undefined)
              }}
              onClick={e => {
                if (dragged.current && e.detail) return
                if (selected === null) select(slot)
                else move(selected, slot)
              }}>
              <span className="order-face" style={moving ? { transform: 'translateY(' + drag.dy + 'px)' } : undefined}>
                <b>{slot + 1}</b>
                <span>{steps[checked ? slot : item]}</span>
                {checked ? right ? <Check size={20} /> : <small>Was {order.indexOf(slot) + 1}</small> :
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                    <path d="M5 3h3v3H5zm7 0h3v3h-3zM5 9h3v3H5zm7 0h3v3h-3zM5 15h3v3H5zm7 0h3v3h-3z" />
                  </svg>}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
    {!checked && <button className="lesson-primary order-check" onClick={() => onCheck(checkOrder(order))}>
      Check <Check size={18} />
    </button>}
  </>
}
