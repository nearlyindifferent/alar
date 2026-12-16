import { useState, type ReactNode } from 'react'
import { FileGlyph } from '../anim/FileGlyph'
import { addSubject } from '../lib/subjects'
import { dragKey } from '../lib/nav'
import { useAlar } from '../lib/store'
import { THEMES, accent } from '../lib/theme'
import type { ThemeName } from '../lib/types'

/** The first tab: organise first. Blob and the next thing on top, a card per subject below, + New subject. */
export function Subjects({ top, onOpen }: { top: ReactNode; onOpen: (id: string) => void }) {
  const s = useAlar((x) => x)
  const [make, setMake] = useState<{ name: string; color: ThemeName } | null>(null)

  return (
    <div className="subjects">
      {top}
      <h1>My subjects</h1>
      <div className="subjects-grid">
        {s.subjects.map((x) => {
          const due = s.tasks.filter((t) => t.subjectId === x.id && !t.done).sort((a, b) => a.due - b.due)[0]
          const n = s.sources.filter((y) => y.subjectId === x.id).length
          return (
            <button key={x.id} {...dragKey('s:' + x.id)} className="subject-card" onClick={() => onOpen(x.id)}>
              <span className="subject-icon" style={{ color: accent(x.color) }}><FileGlyph kind="folder" /></span>
              <b>{x.name}</b>
              <span>{n} note{n === 1 ? '' : 's'}{due ? ` · ${due.title}` : ''}</span>
            </button>
          )
        })}
        {make ? (
          <form className="subject-card subject-make" onSubmit={(e) => { e.preventDefault(); if (make.name.trim()) { onOpen(addSubject(make.name, make.color)); setMake(null) } }}>
            <span className="subject-icon" style={{ color: accent(make.color) }}><FileGlyph kind="folder" /></span>
            <input autoFocus value={make.name} onChange={(e) => setMake({ ...make, name: e.target.value })} placeholder="Subject name" aria-label="Subject name" maxLength={30} />
            <div className="subj-colors">
              {(Object.keys(THEMES) as ThemeName[]).map((t) => (
                <button type="button" key={t} aria-label={THEMES[t].label} aria-pressed={make.color === t} className={make.color === t ? 'on' : ''} style={{ background: accent(t) }} onClick={() => setMake({ ...make, color: t })} />
              ))}
            </div>
            <div className="subj-new-actions">
              <button type="button" className="chip" onClick={() => setMake(null)}>Cancel</button>
              <button className="chip on" disabled={!make.name.trim()}>Create</button>
            </div>
          </form>
        ) : (
          <button className="subject-card subject-add" onClick={() => setMake({ name: '', color: 'blue' })}>
            <span className="subject-plus">+</span><b>New subject</b>
          </button>
        )}
      </div>
    </div>
  )
}
