import { useLayoutEffect, useRef } from 'react'
import { move, still } from './startMotion'

export function TodaySummary({ text }: { text: string }) {
  const line = useRef<HTMLParagraphElement>(null)
  const previous = useRef(text)
  useLayoutEffect(() => {
    const old = previous.current.match(/\d+/g) ?? []
    previous.current = text
    if (still()) return
    line.current?.querySelectorAll('.work-number > span').forEach((number, i) => {
      if (old[i] === number.textContent) return
      move(number, [{ transform: 'translateY(.7em)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240)
      if (!old[i]) return
      const outgoing = document.createElement('i')
      outgoing.ariaHidden = 'true'
        outgoing.dataset.value = old[i]
      number.parentElement!.append(outgoing)
      const roll = move(outgoing, [{ transform: 'none' }, { transform: 'translateY(-.7em)', opacity: 0 }], 180)
      roll.onfinish = roll.oncancel = () => outgoing.remove()
    })
  }, [text])
  return (
    <p className="work-today-summary" ref={line}>
      {text.split(/(\d+)/).map((part, i) => i % 2 ? <span key={i} className="work-number"><span>{part}</span></span> : part)}
    </p>
  )
}
