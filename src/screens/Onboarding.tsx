import { useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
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
  const blobName = name.trim() || 'Blob'

  const take = async (f?: File) => {
    if (!f) return
    setBusy(true)
    try { setFile(await readFile(f)) } catch { setFile(null) } finally { setBusy(false) }
  }
  const useSample = () => { setState((s) => ({ ...sampleState(Date.now()), settings: { ...s.settings, blobName } })); setStep(3) }
  const useFile = (subjectId: string) => {
    if (!file) return
    const subject = SUBJECTS.find((x) => x.id === subjectId)!
    setState((s) => {
      const e = emptyState(Date.now())
      return { ...e, settings: { ...s.settings, blobName }, subjects: [subject], sources: [{ id: uid(), subjectId, title: file.title, kind: file.kind, text: file.text, addedAt: Date.now() }] }
    })
    setStep(3)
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

        {step === 2 && !file && <>
          <h1>Now give me something to study.</h1>
          <label className={`onb-drop ${busy ? 'busy' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files[0]) }}>
            <input type="file" accept=".pdf,.txt,.md" hidden onChange={(e) => void take(e.target.files?.[0])} />
            {busy ? `${blobName} is reading...` : 'Drop notes or a PDF here, or click to choose'}
          </label>
          <button className="onb-link" onClick={useSample}>Use sample notes instead</button>
        </>}

        {step === 2 && file && <>
          <h1>Which subject is “{file.title}”?</h1>
          <div className="onb-chips">
            {SUBJECTS.map((x) => <button key={x.id} className="cap" onClick={() => useFile(x.id)}>{x.name}</button>)}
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
      <div className="onb-dots" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
