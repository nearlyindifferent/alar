import { useRef } from 'react'
import { accent } from '../lib/theme'
import type { Subject } from '../lib/types'
import { offset, play, reduced } from './motion'

// The subject question replaces the drop target before we know where to file.
export function useFiling(subjects: Subject[], next: () => void) {
  const origin = useRef<DOMRect | undefined>(undefined)
  const tray = useRef<HTMLDivElement>(null)
  function remember() {
    origin.current = document.querySelector('.onb-drop, .onb-paste')?.getBoundingClientRect()
  }

  function fileInto(id?: string) {
    const layer = tray.current
    if (!layer || reduced()) return next()
    const step = layer.previousElementSibling as HTMLElement
    step.inert = true
    layer.hidden = false
    const folders = Array.from(layer.children) as HTMLElement[]
    for (const folder of folders) folder.hidden = !!id && folder.dataset.id !== id
    const visible = folders.filter(folder => !folder.hidden)
    play(layer, [{ opacity: 0 }, { opacity: 1 }], 160)
    visible.forEach((folder, i) => {
      const svg = folder.querySelector('svg')!
      const paper = svg.querySelector('.filing-paper')!
      const lid = folder.querySelector('.filing-lid')!
      const end = paper.getBoundingClientRect()
      const units = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width
      const from = offset(origin.current ?? end, end, units)
      const delay = i * 46
      play(folder, [
        { transform: 'translateY(14px) scale(.9)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ], 220, delay)
      play(paper, [
        { transform: `${from} scale(.55) rotate(-9deg)`, opacity: 0 },
        { transform: 'translateY(-108px) scale(1.1) rotate(-5deg)', opacity: 1 },
      ], 300, delay + 60)
      play(paper, [
        { transform: 'translateY(-108px) scale(1.1) rotate(-5deg)' },
        { transform: 'none' },
      ], 240, delay + 360, 'none')
      play(lid, [{ transform: 'scaleY(.42)' }, { transform: 'none' }], 220, delay + 480)
      play(folder, [{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }], 180, delay + 570, 'forwards')
    })
    const fade = play(layer, [{ opacity: 1 }, { opacity: 0 }], 160, 790 + (visible.length - 1) * 46, 'forwards')
    fade.onfinish = () => {
      if (layer.isConnected) next()
    }
  }

  const animation = (
    <div ref={tray} className="filing" hidden aria-hidden>
      {subjects.map(subject => (
        <div key={subject.id} data-id={subject.id} style={{ color: accent(subject.color) }}>
          <svg viewBox="0 0 100 80" fill="currentColor" overflow="visible">
            <path d="M2 13Q2 5 10 5H36Q40 5 44 9L50 15H90Q98 15 98 23V68Q98 76 90 76H10Q2 76 2 68Z" />
            <g className="filing-paper" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M26 68V10Q26 6 30 6H59L74 21V68Z" fill="white" />
              <path d="M59 6V21H74M36 30H63M36 39H56" fill="none" />
            </g>
            <path className="filing-lid" stroke="white" strokeWidth="3" d="M0 35Q0 27 8 27H92Q100 27 100 35V70Q100 78 92 78H8Q0 78 0 70Z" />
          </svg>
          <b>{subject.name}</b>
        </div>
      ))}
    </div>
  )
  return { remember, fileInto, animation }
}
