import { flushSync } from 'react-dom'
import { move, still } from './startMotion'
import './taskInk.css'

// The five-row cutoff can remove the checked task in the very same commit.
// Hold the old slot for one stroke, then let the sorted list settle.
export function tickTask(control: HTMLElement, change: () => void) {
  const row = control.closest<HTMLElement>('.src-due-item, .work-done-list li, .widget-week-row, .work-agenda-row, .work-drawer-card, .work-study-row')
  const list = row?.parentElement
  const host = row?.closest<HTMLElement>('.ws-side, .ws-plan, .work-today, .widget-card, .work-agenda, .work-drawer-inner')
  if (!row || !list || !host || still()) return change()
  const before = new Map(Array.from(list.children, el => [el, el.getBoundingClientRect()]))
  for (const el of before.keys()) el.getAnimations().filter(a => a.id === 'task-sort').forEach(a => a.cancel())
  const rect = before.get(row)!
  flushSync(change)
  if (!row.isConnected) {
    const tray = document.createElement('div')
    const due = row.classList.contains('src-due-item')
    const week = row.classList.contains('widget-week-row')
    tray.className = week ? 'widget-list' : due ? 'src-due-list' : 'work-done-list'
    tray.inert = true
    tray.setAttribute('aria-hidden', 'true')
    const panel = host.getBoundingClientRect()
    const scale = host.offsetWidth / panel.width
    Object.assign(tray.style, { position: 'absolute', pointerEvents: 'none', zIndex: 1, background: week ? 'var(--paper-2)' : 'var(--paper)',
      left: (rect.x - panel.x) * scale + 'px', top: (rect.y - panel.y) * scale + host.scrollTop + 'px',
      width: rect.width * scale + 'px' })
    const copy = row.cloneNode(true) as HTMLElement
    copy.removeAttribute('data-task')
    if (week) {
      copy.classList.add('checking', 'is-done')
      copy.querySelector('.widget-check')!.classList.add('on')
    } else if (due) {
      copy.classList.add('checking', 'done')
      copy.querySelector('input')!.checked = true
    } else {
      copy.querySelector('.done-ring')!.classList.remove('on')
      move(copy.querySelector('.done-ring-fill')!, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 200)
      move(copy.querySelector('.task-ink')!, [{ backgroundSize: '100% 7px' }, { backgroundSize: '0% 7px' }], 260, 0, 'ease', 'both')
    }
    tray.append(copy)
    host.append(tray)
    const exit = move(tray, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(7px)' }], 190, 290)
    exit.onfinish = exit.oncancel = () => tray.remove()
  }
  for (const item of Array.from(list.children)) {
    const old = before.get(item)
    const dy = old && old.y - item.getBoundingClientRect().y
    if (dy === 0) continue
    const start = dy === undefined ? { opacity: 0 } : { transform: `translateY(${dy}px)` }
    // Keep the done row's own dimmed opacity after the stroke.
    move(item, [start, { transform: 'none' }], 260, 295).id = 'task-sort'
  }
}
