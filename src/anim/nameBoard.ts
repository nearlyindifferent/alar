import { flushSync } from 'react-dom'
import { move, still } from './startMotion'

// Leave React's input value and tab text intact. Both sets of letters are
// disposable ink, clipped inside the header or the tab's text area.
export function nameBoard(seat: HTMLElement | null, id: string, change: () => void) {
  const input = seat?.closest('.note-board')?.querySelector<HTMLInputElement>('input.note-title')
  const tab = seat?.closest('.ws')?.querySelector<HTMLButtonElement>(`.tab[data-board="${CSS.escape(id)}"] > button`)
  if (!input || still() || input === document.activeElement) return change()
  const old = input.value
  const width = tab?.offsetWidth
  flushSync(change)
  const next = input.value
  if (next === old || !input.isConnected) return
  const animations: Animation[] = []
  const layers: HTMLElement[] = []
  const hide = (el: HTMLElement) => {
    const parent = el === input ? el.parentElement! : el
    const layer = document.createElement('span')
    const css = getComputedStyle(el)
    const left = el === input ? input.offsetLeft : (el.firstElementChild?.getBoundingClientRect().width ?? 0) +
      parseFloat(css.paddingLeft) + parseFloat(css.columnGap)
    layer.setAttribute('aria-hidden', 'true')
    layer.className = 'board-letters'
    Object.assign(layer.style, { position: 'absolute', pointerEvents: 'none', overflow: 'hidden',
      display: 'flex', alignItems: 'center', whiteSpace: 'pre', left: left + 'px',
      top: el === input ? input.offsetTop + 'px' : '0', height: el.offsetHeight + 'px',
      width: el === input ? el.offsetWidth + 'px' : `calc(100% - ${left}px)`,
      font: css.font, letterSpacing: css.letterSpacing, color: css.color, webkitTextFillColor: css.color })
    el.style.webkitTextFillColor = 'transparent'
    parent.append(layer)
    layers.push(layer)
    for (const text of [old, next]) {
      const line = document.createElement('span')
      line.style.position = 'absolute'
      const writing = text === next
      const letters = Array.from(new Intl.Segmenter().segment(text), s => s.segment)
      letters.forEach((letter, i) => {
        const part = document.createElement('span')
        part.textContent = letter
        line.append(part)
        const frames = [{ opacity: 0 }, { opacity: 1 }]
        const delay = writing ? 265 + i * Math.min(42, 540 / letters.length)
          : (letters.length - i - 1) * Math.min(19, 205 / letters.length)
        animations.push(move(part, writing ? frames : frames.reverse(), writing ? 170 : 120, delay, 'ease-out', 'both'))
      })
      layer.append(line)
    }
  }
  hide(input)
  if (tab && width) {
    const end = tab.offsetWidth
    hide(tab)
    animations.push(move(tab, [{ width: width + 'px' }, { width: end + 'px' }], 430, 185))
  }
  function clear() {
    input!.removeEventListener('focus', clear)
    input!.style.removeProperty('-webkit-text-fill-color')
    tab?.style.removeProperty('-webkit-text-fill-color')
    layers.forEach(el => el.remove())
    animations.forEach(a => a.cancel())
  }
  input.addEventListener('focus', clear)
  void Promise.allSettled(animations.map(a => a.finished)).then(clear)
}
