import type { CalEvent } from '../lib/organise'
import { move } from './startMotion'
import { spring } from './pageMotion'

// Six rows fit even a 31-day month starting on Saturday. The page is a
// temporary drawing. Its only inputs are local calendar dates from the plan.
export function calendar(parent: HTMLElement, events: CalEvent[], left: number, top: number, step: number, dx: number, dy: number) {
  const book = document.createElement('div')
  book.setAttribute('aria-hidden', 'true')
  book.className = 'job-calendar'
  Object.assign(book.style, { position: 'absolute', left: left + 'px', top: top + 'px',
    width: '154px', height: '147px', transformOrigin: '50% 0', pointerEvents: 'none', zIndex: 4 })
  const pages = new Map<string, Date[]>()
  for (const { due } of events) {
    const date = new Date(due)
    const month = date.toLocaleDateString('en', { month: 'short', year: 'numeric' })
    pages.set(month, [...(pages.get(month) ?? []), date])
  }
  const x = (i: number) => 17 + i % 7 * 20
  const y = (i: number) => 41 + Math.floor(i / 7) * 18
  let index = 0
  for (const [month, days] of pages) {
    const year = days[0].getFullYear(), m = days[0].getMonth()
    const start = new Date(year, m, 1).getDay()
    const count = new Date(year, m + 1, 0).getDate()
    const page = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    page.setAttribute('viewBox', '0 0 154 147')
    page.style.cssText = 'position:absolute;inset:0;color:var(--blob-accent,var(--accent));overflow:visible'
    page.innerHTML = `
      <g stroke="currentColor" stroke-width="2" fill="var(--paper)">
        <rect x="1" y="6" width="152" height="140" rx="16"/>
        <rect x="22" y="1" width="7" height="13" rx="3.5"/>
        <rect x="125" y="1" width="7" height="13" rx="3.5"/>
      </g>
      <g text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--ink)">
        <text x="77" y="25" font-size="13" font-weight="700" fill="currentColor">${month}</text>
        ${Array.from({ length: count }, (_, i) => `<text x="${x(i+start)}" y="${y(i+start)+3.5}">${i+1}</text>`).join('')}
      </g>`
    book.append(page)
    if (index) move(page, [{ clipPath: 'inset(0 0 100% 0 round 16px)' }, { clipPath: 'inset(0 round 0px)' }], 180, 365 + step * index)
    for (const day of days) {
      const i = start + day.getDate() - 1
      const circle = document.createElementNS(page.namespaceURI!, 'path')
      circle.setAttribute('transform', `translate(${x(i)} ${y(i)})`)
      circle.setAttribute('d', 'M5 -7C-3 -11 -11 -5 -9 2S2 11 8 5Q14 -5 2 -9')
      circle.setAttribute('style', 'stroke:currentColor;stroke-width:2.1;stroke-linecap:round;fill:none;stroke-dasharray:1')
      circle.setAttribute('pathLength', '1')
      page.append(circle)
      move(circle, [{ strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: .95, opacity: 1, offset: .06 }, { strokeDashoffset: 0 }], step * .8, 450 + step * index++, 'ease-in-out')
    }
  }
  parent.append(book)
  const tuck = 650 + step * index
  const folded = { transform: 'translateY(-14px) rotate(-11deg) scale(.06)', opacity: 0 }
  const open = { transform: 'none', opacity: 1 }
  const pull = { transform: `translate(${-dx}px,${-dy}px) rotate(-11deg) scale(.06)`, opacity: 0 }
  move(book, [pull, open], 390, 60, spring)
  move(book, [{ clipPath: 'inset(0 0 84% 0 round 16px)' }, { clipPath: 'inset(0 round 0px)' }], 300, 120)
  const close = move(book, [open, folded], 265, tuck, 'ease-in', 'forwards')
  close.onfinish = close.oncancel = () => book.remove()
  return { book, tuck }
}
