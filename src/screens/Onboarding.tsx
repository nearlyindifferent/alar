import { useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { FileGlyph } from '../anim/FileGlyph'
import { useFiling } from '../anim/Filing'
import { setState, uid } from '../lib/store'
import { emptyState, sampleState } from '../lib/sample'
import { readFile } from '../lib/readFile'
import { THEMES, accent } from '../lib/theme'
import type { Subject, ThemeName } from '../lib/types'

const SUBJECTS = sampleState(0).subjects

/** First run: meet Blob, name it, make your first subject, give it notes, learn the two moves. */
export function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('Blob')
  const [file, setFile] = useState<Awaited<ReturnType<typeof readFile>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [paste, setPaste] = useState<string | null>(null)
  const [subName, setSubName] = useState('')
  const [subColor, setSubColor] = useState<ThemeName>('blue')
  const blobName = name.trim() || 'Blob'
  const mine: Subject = { id: 'first', name: subName.trim() || 'My subject', color: subColor, mode: 'notes', chapters: [] }
  const filing = useFiling([...SUBJECTS, mine], () => setStep(4))

  const take = async (f?: File) => {
    if (!f) return
    filing.remember()
    setBusy(true)
    try { const got = await readFile(f); setFile(got); addFile(got) } catch { setFile(null) } finally { setBusy(false) }
  }
  const useSample = () => {
    filing.remember()
    setState((s) => ({ ...sampleState(Date.now()), settings: { ...s.settings, blobName } }))
    filing.fileInto(SUBJECTS.map((x) => x.id))
  }
  const addFile = (f: NonNullable<typeof file>) => {
    setState((s) => {
      const e = emptyState(Date.now())
      return { ...e, settings: { ...s.settings, blobName }, subjects: [mine], sources: [{ id: uid(), subjectId: mine.id, title: f.title, kind: f.kind, text: f.text, addedAt: Date.now() }] }
    })
    filing.fileInto(mine.id)
  }
  const skip = () => {
    setState((s) => ({ ...emptyState(Date.now()), settings: { ...s.settings, blobName }, subjects: [mine] }))
    setStep(4)
  }
  const finish = () => setState((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))

  return (
    <div className="onb">
      <div className="onb-step" key={step}>
        <LiquidBlob mood={step === 1 && name.trim() ? 'happy' : busy ? 'thinking' : 'idle'} size={step === 0 ? 260 : 150} />

        {step === 0 && <>
          <h1>Hi. I help you study.</h1>
          <button className="cap blue onb-go" onClick={() => setStep(1)}>Begin</button>
          <button type="button" className="onb-link" onClick={() => { location.hash = 'parent=enter' }}>I'm a parent</button>
        </>}

        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); setStep(2) }}>
          <h1>First, give me a name.</h1>
          <input className="onb-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoFocus aria-label="Tutor name" />
          <button className="cap blue onb-go">Next</button>
        </form>}

        {step === 2 && <form onSubmit={(e) => { e.preventDefault(); if (subName.trim()) setStep(3) }}>
          <h1>Make your first subject.</h1>
          <span className="onb-folder" style={{ color: accent(subColor) }}><FileGlyph kind="folder" /></span>
          <input className="onb-name" value={subName} onChange={(e) => setSubName(e.target.value)} maxLength={30} autoFocus placeholder="e.g. Physics" aria-label="Subject name" />
          <div className="subj-colors onb-colors">
            {(Object.keys(THEMES) as ThemeName[]).map((t) => (
              <button type="button" key={t} aria-label={THEMES[t].label} aria-pressed={subColor === t} className={subColor === t ? 'on' : ''} style={{ background: accent(t) }} onClick={() => setSubColor(t)} />
            ))}
          </div>
          <button className="cap blue onb-go" disabled={!subName.trim()}>Next</button>
        </form>}

        {step === 3 && !file && paste === null && <>
          <h1>Now give me something to study in {mine.name}.</h1>
          <label className={`onb-drop ${busy ? 'busy' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files[0]) }}>
            <input type="file" accept=".pdf,.txt,.md" hidden onChange={(e) => void take(e.target.files?.[0])} />
            <FileGlyph kind="file" height={40} />
            <b>{busy ? `${blobName} is reading...` : 'Drop a file here'}</b>
            <span>or click to choose</span>
          </label>
          <div className="onb-opts">
            <span className="onb-opt"><b>PDF</b>textbook, worksheet</span>
            <span className="onb-opt"><b>TXT / MD</b>typed notes</span>
            <button className="onb-opt" onClick={() => setPaste('')}><b>Paste</b>copy from anywhere</button>
          </div>
          <button className="onb-link" onClick={skip}>Skip for now</button>
          <button className="onb-link" onClick={useSample}>Use the sample student instead</button>
        </>}

        {step === 3 && !file && paste !== null && <form onSubmit={(e) => { e.preventDefault(); filing.remember(); if (paste.trim()) { const got = { title: paste.trim().split('\n')[0].slice(0, 40), kind: 'text' as const, text: paste }; setFile(got); addFile(got) } }}>
          <h1>Paste your notes.</h1>
          <textarea className="onb-paste" value={paste} onChange={(e) => setPaste(e.target.value)} autoFocus rows={7} aria-label="Notes" />
          <button className="cap blue onb-go" disabled={!paste.trim()}>Next</button>
        </form>}

        {step === 4 && <>
          <h1>{blobName} is ready.</h1>
          <ul className="onb-how">
            <li><b>My subjects</b> holds your notes. Open a subject to study it.</li>
            <li><b>My work</b> keeps homework and tests in one list, and I plan what to do first.</li>
            <li>Inside a subject, <b>ask</b> me anything, or play the <b>Learn</b> levels.</li>
            <li>I can make mistakes. Check important answers.</li>
          </ul>
          <button className="cap blue onb-go" onClick={finish}>Start studying</button>
        </>}
      </div>
      {step === 3 && filing.animation}
      <div className="onb-dots" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
