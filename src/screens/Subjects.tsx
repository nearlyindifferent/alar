import { useEffect, useRef, useState } from 'react'
import { FileGlyph } from '../anim/FileGlyph'
import { HomeShapes } from '../anim/HomeShapes'
import { shiftSubjects } from '../anim/subjectMotion'
import { holdPosition } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'
import { addSubject, deleteSubject, restoreSubject, type SubjectUndo } from '../lib/subjects'
import { useAlar } from '../lib/store'
import { THEMES, accent } from '../lib/theme'
import type { AppState, ThemeName } from '../lib/types'
import { Widgets } from '../widgets/Widgets'

/** Where Learn picks up: a unit already started, else the subject with the nearest exam, else the first subject. */
export function jumpBack(s: AppState, now = Date.now()) {
  const going = Object.values(s.journeys ?? {}).find((j) => !j.completedAt && (j.xp > 0 || j.start) && s.subjects.some((x) => x.id === j.subjectId))
  const exam = s.tasks.filter((t) => !t.done && (t.kind === 'exam' || t.kind === 'test') && t.due > now && s.subjects.some((x) => x.id === t.subjectId)).sort((a, b) => a.due - b.due)[0]
  const subjectId = going?.subjectId ?? exam?.subjectId ?? s.subjects[0]?.id
  if (!subjectId) return null
  const days = exam && exam.subjectId === subjectId ? Math.ceil((exam.due - now) / 86_400_000) : null
  return { subjectId, chapter: going?.chapter, level: going?.unlocked, days, name: s.subjects.find((x) => x.id === subjectId)!.name }
}

/** My subjects: a card per subject, + New subject. Organise first; studying happens inside a subject. */
export function Subjects({ onOpen, onLearn }: { onOpen: (id: string, card: HTMLElement) => void; onLearn: (id: string, chapter?: string) => void }) {
  const s = useAlar((x) => x)
  const jump = jumpBack(s)
  const [make, setMake] = useState<{ name: string; color: ThemeName } | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [undo, setUndo] = useState<SubjectUndo[]>([])
  const [holding, setHolding] = useState(false)
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!undo.length || holding) return
    const timer = window.setTimeout(() => setUndo([]), 6000)
    return () => clearTimeout(timer)
  }, [undo, holding])

  function remove(id: string) {
    cue('done')
    shiftSubjects(page.current!, () => {
      const gone = deleteSubject(id)
      if (gone) setUndo(previous => [gone, ...previous])
      setConfirm(null)
    })
  }

  function restore() {
    cue('back')
    shiftSubjects(page.current!, () => {
      undo.forEach(restoreSubject)
      setUndo([])
      setHolding(false)
    })
    page.current!.querySelector<HTMLElement>(`[data-subject="${CSS.escape(undo[0].subject.id)}"]`)?.focus({ preventScroll: true })
  }

  return (<>
    <div className="subjects" ref={page} onPointerDownCapture={e => { if (e.currentTarget.dataset.shifting) holdPosition(e) }}>
      <HomeShapes subjects={s.subjects} />
      {jump && (
        <button type="button" className="jump-back" onClick={() => onLearn(jump.subjectId, jump.chapter)}>
          <b>{jump.level ? 'Jump back in' : 'Start learning'}</b>
          <span>{jump.chapter ?? jump.name}{jump.level ? ` · Level ${jump.level} of 5` : ''}{jump.days != null ? ` · exam in ${jump.days} day${jump.days === 1 ? '' : 's'}` : ''}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      )}
      <h1>My subjects</h1>
      <div className="subjects-grid">
        {s.subjects.map((x) => (
          <div className="subject-tile" key={x.id} style={{ ['--subj' as string]: accent(x.color) }}>
            <button data-subject={x.id} className="subject-card" inert={confirm === x.id} onClick={(e) => onOpen(x.id, e.currentTarget)}>
              <span className="subject-icon" style={{ color: accent(x.color) }}><FileGlyph kind="folder" /></span>
              <b>{x.name}</b>
            </button>
            {confirm === x.id ? (
              <div className="subject-confirm" role="group" aria-label={`Delete ${x.name} and its notes?`}
                onKeyDown={e => { if (e.key === 'Escape') e.currentTarget.querySelector('button')!.click() }}>
                <strong>Delete {x.name} and its notes?</strong>
                <div>
                  <button type="button" autoFocus onClick={e => {
                    cue('back')
                    const tile = e.currentTarget.closest('.subject-tile')!
                    setConfirm(null)
                    requestAnimationFrame(() => tile.querySelector<HTMLElement>('.subject-remove')?.focus({ preventScroll: true }))
                  }}>Cancel</button>
                  <button type="button" onClick={() => remove(x.id)}>Delete</button>
                </div>
              </div>
            ) : (
              <button className="subject-remove" type="button" aria-label={`Delete ${x.name}`} title="Delete subject"
                onClick={() => { cue('tap'); setConfirm(x.id) }}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3.5 3.5l9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            )}
          </div>
        ))}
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
            {!s.subjects.length && <span className="empty-shapes" aria-hidden><i /></span>}
            <span className="subject-plus">+</span><b>New subject</b>
          </button>
        )}
      </div>
      <Widgets />
    </div>
    {!!undo.length && (
      <div className="sb-undo subject-undo" role="status"
        onFocus={() => setHolding(true)} onBlur={() => setHolding(false)}
        onPointerEnter={() => setHolding(true)} onPointerLeave={() => setHolding(false)}>
        <span>Deleted <b>{undo.length === 1 ? undo[0].subject.name : `${undo.length} subjects`}</b></span>
        <button type="button" onClick={restore}>Undo</button>
      </div>
    )}
  </>)
}
