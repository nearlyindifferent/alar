import { useState } from 'react'
import { FileGlyph } from '../anim/FileGlyph'
import { addSubject } from '../lib/subjects'
import { useAlar } from '../lib/store'
import { THEMES, accent } from '../lib/theme'
import type { ThemeName } from '../lib/types'
import { Widgets } from '../widgets/Widgets'

/** My subjects: a card per subject, + New subject. Organise first; studying happens inside a subject. */
export function Subjects({ onOpen }: { onOpen: (id: string, card: HTMLElement) => void }) {
  const s = useAlar((x) => x)
  const [make, setMake] = useState<{ name: string; color: ThemeName } | null>(null)

  return (
    <div className="subjects">
      <h1>My subjects</h1>
      <div className="subjects-grid">
        {s.subjects.map((x) => {
          return (
            <button key={x.id} data-subject={x.id} className="subject-card" style={{ ["--subj" as string]: accent(x.color) }} onClick={(e) => onOpen(x.id, e.currentTarget)}>
              <span className="subject-icon" style={{ color: accent(x.color) }}><FileGlyph kind="folder" /></span>
              <b>{x.name}</b>
            </button>
          )
        })}
        {make ? (
          <form onKeyDown={(e) => { if (e.key === 'Escape') setMake(null) }} className="subject-card subject-make" style={{ ["--subj" as string]: accent(make.color) }} onSubmit={(e) => { e.preventDefault(); if (make.name.trim()) { onOpen(addSubject(make.name, make.color), e.currentTarget); setMake(null) } }}>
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
      <Widgets />
    </div>
  )
}
