import { useEffect, useRef, useState } from 'react'
import { HomeShapes } from '../anim/HomeShapes'
import { freeShape, shapeOf, SHAPES, SubjectShape, type ShapeName } from '../components/SubjectShape'
import { shiftSubjects } from '../anim/subjectMotion'
import { holdPosition } from '../anim/startMotion'
import { cue } from '../anim/onboardingSound'
import { addSubject, deleteSubject, restoreSubject, updateSubject, type SubjectUndo } from '../lib/subjects'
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
  // The form for a new subject, or for changing one (id): name, shape and colour.
  const [make, setMake] = useState<{ id?: string; name: string; color: ThemeName; shape: ShapeName } | null>(null)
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

  /** Open or close the form with the cards sliding to their new places (an open form takes two slots). */
  const shift = (change: () => void) => shiftSubjects(page.current!, change)

  const form = make && (
    <form key={make.id ? 'edit-' + make.id : 'make'} onKeyDown={(e) => { if (e.key === 'Escape') shift(() => setMake(null)) }} className="subject-card subject-make" style={{ ['--subj' as string]: accent(make.color) }}
      onSubmit={(e) => {
        e.preventDefault()
        if (!make.name.trim()) return
        cue('done')
        if (make.id) { updateSubject(make.id, { name: make.name, color: make.color, shape: make.shape }); shift(() => setMake(null)) }
        else { onOpen(addSubject(make.name, make.color, make.shape), e.currentTarget); setMake(null) }
      }}>
      <span className="subject-icon"><SubjectShape shape={make.shape} /></span>
      <input autoFocus value={make.name} onChange={(e) => setMake({ ...make, name: e.target.value })} placeholder="Subject name" aria-label="Subject name" maxLength={30} />
      <div className="subj-shapes" role="group" aria-label="Shape">
        {SHAPES.map((sh) => (
          <button type="button" key={sh} aria-label={sh} aria-pressed={make.shape === sh} className={make.shape === sh ? 'on' : ''} onClick={() => { cue('pick'); setMake({ ...make, shape: sh }) }}>
            <SubjectShape shape={sh} />
          </button>
        ))}
      </div>
      <div className="subj-colors" role="group" aria-label="Colour">
        {(Object.keys(THEMES) as ThemeName[]).map((t) => (
          <button type="button" key={t} aria-label={THEMES[t].label} aria-pressed={make.color === t} className={make.color === t ? 'on' : ''} style={{ background: accent(t) }} onClick={() => setMake({ ...make, color: t })} />
        ))}
      </div>
      <div className="subj-new-actions">
        {make.id && <button type="button" className="chip subj-delete" onClick={() => { const id = make.id!; cue('tap'); shift(() => { setMake(null); setConfirm(id) }) }}>Delete</button>}
        <button type="button" className="chip" onClick={() => shift(() => setMake(null))}>Cancel</button>
        <button className="chip on" disabled={!make.name.trim()}>{make.id ? 'Save' : 'Create'}</button>
      </div>
    </form>
  )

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
        {s.subjects.map((x) => make?.id === x.id ? form : (
          <div className="subject-tile" key={x.id} style={{ ['--subj' as string]: accent(x.color) }}>
            <button data-subject={x.id} className="subject-card" inert={confirm === x.id} onClick={(e) => onOpen(x.id, e.currentTarget)}>
              <span className="subject-icon"><SubjectShape shape={shapeOf(x, s.subjects)} /></span>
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
                    requestAnimationFrame(() => tile.querySelector<HTMLElement>('.subject-edit')?.focus({ preventScroll: true }))
                  }}>Cancel</button>
                  <button type="button" onClick={() => remove(x.id)}>Delete</button>
                </div>
              </div>
            ) : (
              <button className="subject-edit" type="button" aria-label={`Change ${x.name}`} title="Name, shape and colour"
                onClick={() => { cue('tap'); shift(() => setMake({ id: x.id, name: x.name, color: x.color, shape: shapeOf(x, s.subjects) })) }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z" /><path d="m15 5 4 4" /></svg>
              </button>
            )}
          </div>
        ))}
        {make && !make.id ? form : (
          <button className="subject-card subject-add" onClick={() => setMake({ name: '', color: 'blue', shape: freeShape(s.subjects) })}>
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
