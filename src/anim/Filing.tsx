import { useRef } from 'react'
import { accent } from '../lib/theme'
import type { Subject } from '../lib/types'
import { FileGlyph } from './FileGlyph'
import { offset, reduced } from './motion'
import { sceneMove } from './onboardingMotion'

const stagger = 70

// The subject question replaces the drop target before we know where to file.
export function useFiling(subjects: Subject[], next: () => void) {
  const origin = useRef<DOMRect | undefined>(undefined)
  const tray = useRef<HTMLDivElement>(null)
  function remember(source?: Element) {
    origin.current = source?.getBoundingClientRect() ?? document.querySelector('.onb-drop .file-glyph, .onb-paste')?.getBoundingClientRect()
  }

  function fileInto(id?: string | string[]) {
    const ids = id === undefined ? null : [id].flat()
    const layer = tray.current
    if (!layer || reduced()) return next()
    const step = layer.previousElementSibling as HTMLElement
    step.inert = true
    layer.hidden = false
    const folders = Array.from(layer.children) as HTMLElement[]
    for (const folder of folders) folder.hidden = !!ids && !ids.includes(folder.dataset.id!)
    const visible = folders.filter(folder => !folder.hidden)
    visible.forEach((folder, i) => {
      const svg = folder.querySelector('svg')!
      const paper = svg.querySelector('.filing-paper')!
      const lid = folder.querySelector('.filing-lid')!
      const end = paper.getBoundingClientRect()
      const units = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width
      const from = offset(origin.current ?? end, end, units)
      const delay = i * stagger
      const appear = { transform: `${from} scale(.92) rotate(-7deg)`, opacity: 1 }
      const above = { transform: 'translateY(-98px) scale(1.25) rotate(-4deg)' }
      // Sample sheets start as one crisp outline, then fan out to their subjects.
      sceneMove(paper, [
        { transform: `${from} scale(.55) rotate(-7deg)`, opacity: 0 }, appear,
      ], 320, 100, 'both')
      sceneMove(paper, [appear, above], 550, delay + 420, 'forwards')
      sceneMove(paper, [above, { transform: 'none' }], 420, delay + 1070, 'forwards')
      for (const part of folder.querySelectorAll('.filing-back, b')) {
        sceneMove(part, [{ opacity: 0 }, { opacity: 1 }], 360, delay + 530)
      }
      // Only show the lid once the back is opaque so they read as one flat shape.
      sceneMove(lid, [{ opacity: 0 }, { opacity: 1 }], 100, delay + 890)
      sceneMove(lid, [{ transform: 'scaleY(.32)' }, { transform: 'none' }], 360, delay + 1430)
      sceneMove(folder, [{ transform: 'none' }, { transform: 'translateY(5px)' }], 320, delay + 1490, 'forwards')
    })
    const fade = sceneMove(layer, [{ opacity: 1 }, { opacity: 0 }], 180, 2010 + (visible.length - 1) * stagger, 'forwards')
    fade.onfinish = () => {
      if (layer.isConnected) next()
    }
  }

  const animation = (
    <div ref={tray} className="filing" hidden aria-hidden>
      {subjects.map(subject => (
        <div key={subject.id} data-id={subject.id} style={{ color: accent(subject.color) }}>
          <FileGlyph kind="folder" />
          <b>{subject.name}</b>
        </div>
      ))}
    </div>
  )
  return { remember, fileInto, animation }
}
