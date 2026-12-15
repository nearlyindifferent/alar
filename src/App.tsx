import { useEffect, useRef, useState } from 'react'
import { BlobBar } from './components/BlobBar'
import { Today } from './screens/Today'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { go, setFocus, useFocus, useRoute, type Screen } from './lib/nav'
import { resetToSample, setState, useAlar } from './lib/store'
import { applyTheme } from './lib/theme'
import { useToast } from './lib/actions'
import { Mascot } from './components/Mascot'

const NAV: [Screen, string][] = [
  ['today', 'Today'],
  ['subjects', 'My Subjects'],
  ['work', 'My Work'],
  ['learning', 'My Learning'],
  ['progress', 'My Progress'],
]

function Soon({ name }: { name: string }) {
  return (
    <div className="page">
      <h1>{name}</h1>
      <p className="sub">Next screen to build, after you rate Today.</p>
    </div>
  )
}

function Focus() {
  const f = useFocus()
  const [now, setNow] = useState(Date.now())
  const [hold, setHold] = useState(0)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(i)
  }, [])
  if (!f) return null
  const secs = Math.max(0, Math.floor((now - f.startedAt) / 1000))
  const exit = () => {
    const minutes = Math.round(secs / 60)
    if (minutes > 0) setState((s) => ({ ...s, focusLog: [...s.focusLog, { subjectId: f.subjectId, minutes, at: Date.now() }] }))
    setFocus(null)
  }
  const down = () => {
    const start = Date.now()
    t.current = window.setInterval(() => {
      const p = (Date.now() - start) / 3000
      setHold(Math.min(1, p))
      if (p >= 1) { clearInterval(t.current); setHold(0); exit() }
    }, 30)
  }
  const up = () => { clearInterval(t.current); setHold(0) }
  return (
    <div className="focus">
      <Mascot mood="idle" size={90} />
      <div className="label">Focus mode</div>
      <div style={{ fontSize: 26, letterSpacing: '-0.03em' }}>{f.taskTitle}</div>
      <div className="clock">{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</div>
      <button className="hold" onPointerDown={down} onPointerUp={up} onPointerLeave={up}>
        <i style={{ transform: `scaleX(${hold})` }} />
        Hold 3 seconds to exit
      </button>
    </div>
  )
}

export default function App() {
  const onboarded = useAlar((s) => s.settings.onboarded)
  const theme = useAlar((s) => s.settings.theme)
  useEffect(() => { applyTheme(theme) }, [theme])
  // ponytail: old sidebar shell kept behind ?old until the new shell replaces it
  if (new URLSearchParams(location.search).has('old')) return <OldShell />
  return onboarded ? <><Home /><BlobBarShot /></> : <Onboarding />
}

function OldShell() {
  const r = useRoute()
  const theme = useAlar((s) => s.settings.theme)
  const toast = useToast()
  useEffect(() => { applyTheme(theme) }, [theme])

  return (
    <div className="app">
      <aside className="side">
        <div className="logo"><img src="/logo-mark.png" alt="" />alar</div>
        {NAV.map(([id, label], i) => (
          <button key={id} className={`nav ${r.screen === id || (id === 'subjects' && r.screen === 'subject') ? 'on' : ''}`} onClick={() => go({ screen: id })}>
            <span className="num">{String(i).padStart(2, '0')}</span>
            {label}
          </button>
        ))}
        <div className="side-foot">
          <button onClick={() => setFocus({ taskTitle: 'Free study', subjectId: null, startedAt: Date.now() })}>Focus mode</button>
          <button onClick={resetToSample}>Reset sample data</button>
          <span>42 · DON'T PANIC</span>
        </div>
      </aside>
      <main className="main">
        {r.screen === 'today' && <Today />}
        {r.screen === 'subjects' && <Soon name="My Subjects" />}
        {r.screen === 'subject' && <Soon name="Subject" />}
        {r.screen === 'work' && <Soon name="My Work" />}
        {r.screen === 'learning' && <Soon name="My Learning" />}
        {r.screen === 'progress' && <Soon name="My Progress" />}
      </main>
      <BlobBar subjectId={r.subjectId} />
      <Focus />
      {toast && (
        <div className="toast">
          {toast.text}
          {toast.undo && <button onClick={toast.undo}>Undo</button>}
        </div>
      )}
    </div>
  )
}

// Shot mode: Blob's panel without the top capsule (the home has its own Blob).
function BlobBarShot() {
  return <div className="shot-blob"><BlobBar /></div>
}
