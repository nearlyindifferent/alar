import { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { THEMES, accent } from '../lib/theme'
import type { ThemeName } from '../lib/types'
import { AnimatedLogo } from './AnimatedLogo'
import { LiquidBlob } from './LiquidBlob'
import type { TipStyle } from './tips'
import './tipsLab.css'

const styles = [
  ['classic', 'Classic', 'From the start'],
  ['rings', 'Rings', '10 Learn stars'],
  ['orbit', 'Orbit', 'Silver card'],
  ['sparks', 'Sparks', '7-day streak'],
  ['comet', 'Comet', 'Gold card'],
  ['blackhole', 'Black hole', 'Special card'],
] as const

const icons = {
  light: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  dark: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  replay: 'M4 10a8.2 8.2 0 1 1 .8 6M4 4v6h6',
  expand: 'M14 4h6v6M20 4l-6 6M4 14v6h6M4 20l6-6',
  shrink: 'M20 10h-6V4M14 10l6-6M10 20v-6H4M4 20l6-6',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
    <path d={icons[name]} />
  </svg>
}

export function TipsLab() {
  const [theme, setTheme] = useState<ThemeName>('blue')
  const [dark, setDark] = useState(false)
  const [thinking, setThinking] = useState(true)
  const [expanded, setExpanded] = useState<TipStyle>()

  useEffect(() => {
    if (thinking) return
    const timer = window.setTimeout(() => setThinking(true), 1150)
    return () => window.clearTimeout(timer)
  }, [thinking])

  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') setExpanded(undefined)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  return (
    <div className={dark ? 'lab dark' : 'lab'} style={{ '--accent': accent(theme) } as CSSProperties}>
      <header>
        <div className="brand"><AnimatedLogo size={36} play="still" color="currentColor" />alar<h1>Tips</h1></div>
        <div role="group" aria-label="Blob colour" className="palette">
          {(Object.keys(THEMES) as ThemeName[]).map(t =>
            <button key={t} aria-label={THEMES[t].label} title={THEMES[t].label}
              aria-pressed={t === theme} onClick={() => setTheme(t)}>
              <span style={{ background: accent(t) }} />
            </button>)}
        </div>
        <div className="controls">
          <div role="group" aria-label="Background" className="scheme">
            <button aria-pressed={!dark} aria-label="Light" title="Light" onClick={() => setDark(false)}><Icon name="light" /></button>
            <button aria-pressed={dark} aria-label="Dark" title="Dark" onClick={() => setDark(true)}><Icon name="dark" /></button>
          </div>
          <button className="replay" onClick={() => setThinking(false)} disabled={!thinking}>
            <Icon name="replay" />Replay
          </button>
        </div>
      </header>
      <main>
        {styles.map(([id, name, earn], i) => {
          const big = expanded === id
          return <button key={id} className="card" hidden={!!expanded && !big}
            aria-expanded={big} aria-label={`${big ? 'Collapse' : 'Expand'} ${name}, ${earn}`}
            onClick={() => setExpanded(big ? undefined : id)}>
            <Icon name={big ? 'shrink' : 'expand'} />
            <span className="stage">
              <LiquidBlob tips={id} mood={thinking ? 'thinking' : 'idle'} initialThought={1.4 + i * .37} />
            </span>
            <span className="name">{name}</span>
            <small>{earn}</small>
          </button>
        })}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<TipsLab />)
