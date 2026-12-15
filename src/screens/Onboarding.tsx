import { useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { useFiling } from '../anim/Filing'
import { setState, uid } from '../lib/store'
import { emptyState, sampleState } from '../lib/sample'
import { readFile } from '../lib/readFile'

const SUBJECTS = sampleState(0).subjects

/** First run: meet Blob, name it, give it notes, learn the two moves. */
export function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('Blob')
  const [file, setFile] = useState<Awaited<ReturnType<typeof readFile>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [paste, setPaste] = useState<string | null>(null)
  const blobName = name.trim() || 'Blob'
  const filing = useFiling(SUBJECTS, () => setStep(3))

  const take = async (f?: File) => {
    if (!f) return
    filing.remember()
    setBusy(true)
    try { setFile(await readFile(f)) } catch { setFile(null) } finally { setBusy(false) }
  }
  const useSample = () => {
    filing.remember()
    setState((s) => ({ ...sampleState(Date.now()), settings: { ...s.settings, blobName } }))
    filing.fileInto()
  }
  const addFile = (subjectId: string) => {
    if (!file) return
    const subject = SUBJECTS.find((x) => x.id === subjectId)!
    setState((s) => {
      const e = emptyState(Date.now())
      return { ...e, settings: { ...s.settings, blobName }, subjects: [subject], sources: [{ id: uid(), subjectId, title: file.title, kind: file.kind, text: file.text, addedAt: Date.now() }] }
    })
    filing.fileInto(subjectId)
  }
  const finish = () => setState((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))

  return (
    <div className="onb">
      <div className="onb-step" key={step}>
        <LiquidBlob mood={step === 1 && name.trim() ? 'happy' : busy ? 'thinking' : 'idle'} size={step === 0 ? 260 : 150} />

        {step === 0 && <>
          <h1>Hi. I help you study.</h1>
          <button className="cap blue onb-go" onClick={() => setStep(1)}>Begin</button>
        </>}

        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); setStep(2) }}>
          <h1>First, give me a name.</h1>
          <input className="onb-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoFocus aria-label="Tutor name" />
          <button className="cap blue onb-go">Next</button>
        </form>}

        {step === 2 && !file && paste === null && <>
          <h1>Now give me something to study.</h1>
          <label className={`onb-drop ${busy ? 'busy' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files[0]) }}>
            <input type="file" accept=".pdf,.txt,.md" hidden onChange={(e) => void take(e.target.files?.[0])} />
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M12 17v-6m-3 3 3-3 3 3" />
            </svg>
            <b>{busy ? `${blobName} is reading...` : 'Drop a file here'}</b>
            <span>or click to choose</span>
          </label>
          <div className="onb-opts">
            <span className="onb-opt"><b>PDF</b>textbook, worksheet</span>
            <span className="onb-opt"><b>TXT / MD</b>typed notes</span>
            <button className="onb-opt" onClick={() => setPaste('')}><b>Paste</b>copy from anywhere</button>
          </div>
          <button className="onb-link" onClick={useSample}>Use sample notes instead</button>
        </>}

        {step === 2 && !file && paste !== null && <form onSubmit={(e) => { e.preventDefault(); filing.remember(); if (paste.trim()) setFile({ title: paste.trim().split('\n')[0].slice(0, 40), kind: 'text', text: paste }) }}>
          <h1>Paste your notes.</h1>
          <textarea className="onb-paste" value={paste} onChange={(e) => setPaste(e.target.value)} autoFocus rows={7} aria-label="Notes" />
          <button className="cap blue onb-go" disabled={!paste.trim()}>Next</button>
        </form>}

        {step === 2 && file && <>
          <h1>Which subject is “{file.title}”?</h1>
          <div className="onb-chips">
            {SUBJECTS.map((x) => <button key={x.id} className="cap" onClick={() => addFile(x.id)}>{x.name}</button>)}
          </div>
        </>}

        {step === 3 && <>
          <h1>{blobName} is ready.</h1>
          <ul className="onb-how">
            <li><b>Start</b> studies the next thing I pick for you.</li>
            <li><b>Ask</b> me anything. Even “I don’t know how to study.”</li>
            <li>I can make mistakes. Check important answers.</li>
          </ul>
          <button className="cap blue onb-go" onClick={finish}>Start studying</button>
        </>}
      </div>
      {step === 2 && filing.animation}
      <div className="onb-dots" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
