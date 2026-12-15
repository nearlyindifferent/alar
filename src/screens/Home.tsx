import { useMemo, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { askBlob, useBlob } from '../lib/blob'
import { makePlan } from '../lib/planner'
import { go, setFocus } from '../lib/nav'
import { useAlar } from '../lib/store'
import { ArrowUp } from '../components/icons'

/** Home. Goal = study. Blob, the one thing to study, Start, and a way to ask. Nothing else. */
export function Home() {
  const s = useAlar((x) => x)
  const b = useBlob()
  const [text, setText] = useState('')
  const next = useMemo(() => makePlan(s, Date.now())[0], [s])

  const start = () => {
    if (!next) return
    if (next.kind === 'task') setFocus({ taskTitle: next.title, subjectId: next.subjectId, startedAt: Date.now() })
    else go({ screen: 'learning', quiz: { subjectId: next.subjectId, topic: next.topic, count: 3 } })
  }

  return (
    <div className="home">
      <div className="home-center">
        <LiquidBlob mood={b.status ? 'thinking' : b.mood} size={180} />
        <h1 className="home-line">{next ? next.title : 'All caught up.'}</h1>
        {next && <button className="cap blue home-go" onClick={start}>Start</button>}
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { void askBlob(text.trim()); setText('') } }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${s.settings.blobName}`} aria-label={`Ask ${s.settings.blobName}`} />
        <button className="round-send" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
      </form>
    </div>
  )
}
