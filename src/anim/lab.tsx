import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatedLogo } from './AnimatedLogo'
import { GooeyPill, MotionPaused } from './Gooey'
import { LiquidBlob } from './LiquidBlob'

const icons = {
  idle: 'M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M5 16h9a3 3 0 1 1-3 3',
  listening: 'M4 11a8 8 0 1 1 14 5.3c-2 1.8-2.2 5.7-6 5.7a4 4 0 0 1-4-4M8 11a4 4 0 0 1 8 0M8 11a2.5 2.5 0 0 1 2.5 2.5',
  thinking: 'M21 11a9 8 0 0 1-9 8 10 10 0 0 1-3-.5L4 21l1.3-5A8 8 0 0 1 3 11a9 8 0 0 1 18 0ZM8 11h.25M12 11h.25M16 11h.25',
  talking: 'M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4',
  happy: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 5 8 0M8.5 9h.2M15.3 9h.2',
  intro: 'M4 10a8.5 8.5 0 1 1 .6 6M4 4v6h6',
  loop: 'M12 12C9 7 8 6.5 6 6.5c-6 0-6 11 0 11 2 0 3-1 6-5.5s4-5.5 6-5.5c6 0 6 11 0 11-2 0-3-.5-6-5.5Z',
  still: 'M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  white: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
  black: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  pause: 'M9 5v14M15 5v14',
  play: 'M7 4v16l12-8Z',
  expand: 'M14 4h6v6M20 4l-6 6M4 14v6h6M4 20l6-6',
  shrink: 'M20 10h-6V4M14 10l6-6M10 20v-6H4M4 20l6-6',
  pointer: 'M4 4l6 17 2-7 7-2Z M12 14l7 7',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={name === 'pause' ? 3 : 1.8}>
    <path d={icons[name]} />
  </svg>
}

const moods = ['idle', 'listening', 'thinking', 'talking', 'happy'] as const
const modes = ['intro', 'loop', 'still'] as const

function Switch<T extends keyof typeof icons>({ options, selected, select, label }: {
  options: readonly T[]; selected: T; select: (value: T) => void; label: string
}) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(name => {
        const title = name[0].toUpperCase() + name.slice(1)
        return <button key={name} aria-label={title} aria-pressed={selected === name}
          onClick={() => select(name)}>
          <Icon name={name} /><span>{title}</span>
        </button>
      })}
    </div>
  )
}

function Lab() {
  const [mood, setMood] = useState<typeof moods[number]>('idle')
  const [mode, setMode] = useState<typeof modes[number]>('intro')
  const [replay, setReplay] = useState(0)
  const [turn, setTurn] = useState(0)
  const [theme, setTheme] = useState<'white' | 'black'>('white')
  const [expanded, setExpanded] = useState('')
  const [paused, setPaused] = useState(false)
  const [follow, setFollow] = useState(true)
  const [size, setSize] = useState<number>()
  const [limit, setLimit] = useState(480)
  const stageRef = useRef<HTMLDivElement>(null)
  const width = Math.min(size ?? limit, limit)

  useEffect(() => {
    // The slider reports rendered SVG pixels, even after expanding the panel.
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width) {
        setLimit(Math.max(52, Math.floor(Math.min(contentRect.width, contentRect.height / .64))))
      }
    })
    observer.observe(stageRef.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setExpanded('')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function panel(number: string, title: string, stage: ReactNode, controls: ReactNode, toolbar?: ReactNode) {
    const full = expanded === title
    const action = full ? 'Collapse' : 'Expand'
    return (
      <section className={full ? 'expanded' : ''} aria-label={title}>
        <div className="panel-head">
          <h2><small>{number}</small>{title}</h2>
          {toolbar}
        </div>
        <button className="expand" aria-label={`${action} ${title}`} title={action}
          onClick={() => setExpanded(full ? '' : title)}>
          <Icon name={full ? 'shrink' : 'expand'} />
        </button>
        <div className="stage" ref={title === 'Blob' ? stageRef : undefined}>{stage}</div>
        <footer>{controls}</footer>
      </section>
    )
  }

  return (
    <div className={`lab ${theme}`}>
      <header>
        <div className="brand">
          <AnimatedLogo play="still" size={36} color="currentColor" />
          alar<h1>Motion lab</h1>
        </div>
        <nav aria-label="Preview settings">
          <Switch options={['white', 'black'] as const} label="Background" selected={theme} select={setTheme} />
          <button className="circle" aria-label={paused ? 'Resume motion' : 'Pause motion'}
            title={paused ? 'Resume motion' : 'Pause motion'} onClick={() => setPaused(!paused)}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        </nav>
      </header>
      <main>
        <MotionPaused value={paused}>
          {panel('01', 'Blob', <LiquidBlob mood={mood} size={width} followPointer={follow} />,
            <Switch options={moods} label="Blob mood" selected={mood}
              select={value => { setMood(value); setPaused(false) }} />,
            <>
              <div className="capsule" title="Compact · 52 × 34 px">
                <LiquidBlob compact mood={mood} followPointer={follow} />
              </div>
              <div className="blob-controls">
                <button role="switch" aria-checked={follow} onClick={() => setFollow(!follow)}>
                  Follow pointer <span />
                </button>
                <label>Size
                  <input type="range" min="52" max={limit} value={width} aria-label="Blob size"
                    aria-valuetext={`${width} pixels`} onChange={e => {
                      const value = e.currentTarget.valueAsNumber
                      setSize(value === limit ? undefined : value)
                    }} />
                  <output>{width} px</output>
                </label>
              </div>
            </>)}
          {panel('02', 'Logo', <AnimatedLogo key={replay} play={mode} turn={turn} size={180} color="currentColor" />,
            <Switch options={modes} label="Logo playback" selected={mode} select={value => {
              setMode(value)
              if (value === 'intro') setReplay(n => n + 1)
              setPaused(false)
            }} />,
            <button className="switch" style={{ padding: '5px 13px', fontSize: 14 }}
              onClick={() => { setTurn(n => n + 1); setPaused(false) }}>3D turn</button>)}
          {panel('03', 'Gooey pill', <GooeyPill />,
            <div className="hint"><Icon name="pointer" />Hover or tap to split</div>)}
        </MotionPaused>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Lab />)
