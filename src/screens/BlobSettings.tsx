import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { MotionPaused } from '../anim/Gooey'
import { useReducedMotion } from '../anim/useReducedMotion'
import { pinchAt, releaseAt } from '../anim/thought'
import { BlobPreview, LiquidBlob } from '../anim/LiquidBlob'
import { useBlobMotion } from '../anim/blobMotion'
import { COSMETICS, DEFAULT_LOOK, itemFor, type BlobLook } from '../lib/blobLook'
import { getState, setState, useAlar } from '../lib/store'
import { THEMES, accent, applyTheme } from '../lib/theme'
import type { Settings, ThemeName } from '../lib/types'
import { Check, Close } from '../components/icons'
import '../anim/blob.css'

const STYLES: [Settings['answerStyle'], string][] = [
  ['socratic', 'Hints first, answer when you ask'],
  ['concise', 'Short and direct'],
  ['friendly', 'Warm, with encouragement'],
  ['critique', 'Checks your work and points out mistakes'],
]
export type Tab = keyof BlobLook | 'about' | 'thinking'
const tabs: [Tab, string][] = [
  ['eyes', 'Eyes'], ['glasses', 'Glasses'], ['hair', 'Hair'],
  ['hat', 'Hats'], ['extra', 'Extras'], ['thinking', 'Thinking'], ['about', 'About'],
]
// The six ways Blob can look while he thinks
const THINKING: [NonNullable<Settings['thinking']>, string][] = [
  ['classic', 'Bubbles'], ['rings', 'Rings'], ['orbit', 'Orbit'], ['sparks', 'Sparks'], ['comet', 'Comet'], ['blackhole', 'Black hole'],
]
const themes = (Object.keys(THEMES) as ThemeName[]).filter((t) => t !== 'black') // Blob is never black: his glasses would vanish

export function BlobPalette({ theme, onPick, withBlack }: {
  theme: ThemeName
  withBlack?: boolean // a subject's colour may be black; Blob's may not
  onPick: (theme: ThemeName, event: React.MouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <div className="bs-palette" role="group" aria-label="Colour">
      {(withBlack ? [...themes, 'black' as ThemeName] : themes).map(t => (
        <button type="button" key={t} className="bs-swatch" style={{ backgroundColor: accent(t) }}
          onClick={e => onPick(t, e)}
          aria-label={THEMES[t].label} title={THEMES[t].label} aria-pressed={theme === t}>
          {theme === t && <Check size={19} />}
        </button>
      ))}
    </div>
  )
}

export function BlobOptions({ look, onPick, tab, setTab, children, thinking, onThinking }: {
  look: BlobLook
  onPick: (look: BlobLook) => void
  thinking?: Settings['thinking']
  onThinking?: (t: NonNullable<Settings['thinking']>) => void
  tab: Tab
  setTab: (tab: Tab) => void
  children?: React.ReactNode
}) {
  const choices = tabs.filter(([id]) => (id !== 'about' || children) && (id !== 'thinking' || onThinking))
  function switchTab(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: choices.length - 1 }
    if (!Object.hasOwn(next, event.key)) return
    event.preventDefault()
    const index = (next[event.key as keyof typeof next] + choices.length) % choices.length
    setTab(choices[index][0])
    event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index].focus()
  }

  return (
    <>
      <div className="bs-tabs" role="tablist" aria-label="Customise Blob">
        {choices.map(([id, label], i) => (
          <button type="button" key={id} id={`bs-${id}`} role="tab" aria-selected={tab === id} aria-controls="bs-panel"
            tabIndex={tab === id ? 0 : -1} onKeyDown={e => switchTab(e, i)} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="bs-panel" aria-labelledby={`bs-${tab}`}>
        {tab === 'thinking' ? onThinking && (
          <div className="bs-grid" key="thinking">
            {THINKING.map(([id, label]) => { // each preview starts mid-thought, like the old gallery
              const selected = (thinking ?? 'classic') === id
              return (
                <button type="button" key={id} className={`bs-tile ${selected ? 'on' : ''}`} aria-pressed={selected} onClick={() => onThinking(id)}>
                  <LiquidBlob mood="thinking" tips={id} size={96} look={look} initialThought={1.4} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        ) : tab === 'about' ? children : (
          <div className="bs-grid" key={tab}>
            {COSMETICS[tab].map(item => {
              const selected = item === itemFor(tab, look[tab])
              const preview = { ...DEFAULT_LOOK, [tab]: item.id }
              if (tab === 'eyes') preview.glasses = 'none'
              return (
                <button type="button" key={item.id} className={`bs-tile ${selected ? 'on' : ''}`} aria-pressed={selected}
                  onClick={() => onPick({ ...look, [tab]: item.id })}>
                  <BlobPreview look={preview} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}

export function BlobSettings({ onClose }: { onClose: () => void }) {
  const saved = useAlar(s => s.settings)
  const [draft, setDraft] = useState(() => ({ ...saved, look: { ...DEFAULT_LOOK, ...saved.look } }))
  const [tab, setTab] = useState<Tab>('eyes')
  const calm = useReducedMotion()
  const { ref, dismiss, fillColour } = useBlobMotion()
  const name = useRef<HTMLInputElement>(null)
  const displayName = draft.blobName.trim() || 'Blob'

  // Preview the app palette immediately. The store changes only on Save.
  useLayoutEffect(() => {
    applyTheme(draft.theme)
    return () => applyTheme(getState().settings.theme)
  }, [draft.theme])
  useLayoutEffect(() => {
    const previous = document.activeElement
    ref.current!.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [ref])

  function save() {
    setState(s => ({ ...s, settings: { ...s.settings, ...draft, blobName: displayName } }))
    onClose()
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') dismiss(onClose)
    if (event.key !== 'Tab') return
    const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), input')
    const first = controls[0], last = controls[controls.length - 1]
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const destination = event.shiftKey ? last : first
      destination.focus()
    }
  }

  // The subject workspace and the navigation rail have separate stacking contexts.
  const dialog = (
    <div ref={ref} className="bs wardrobe" role="dialog" aria-modal="true" aria-label="Customise Blob"
      onKeyDown={keyDown} style={{ '--accent': accent(draft.theme) } as CSSProperties}>
      <button className="bs-btn" onClick={() => dismiss(onClose)} aria-label="Cancel"><Close size={20} /></button>
      <button className="bs-btn bs-ok" onClick={() => dismiss(save)} aria-label="Save"><Check size={22} /></button>

      <div className="bs-hero">
        {tab === 'thinking'
          ? <LiquidBlob key={`${draft.thinking ?? 'classic'}/${calm}`} mood="thinking" tips={draft.thinking ?? 'classic'}
              look={draft.look} size={400} initialThought={calm ? 1.4 : pinchAt - releaseAt} />
          : <LiquidBlob mood="idle" look={draft.look} size={400} expressive />}
        <button className="bs-caption" aria-label="Edit name" onClick={() => {
          setTab('about')
          requestAnimationFrame(() => name.current?.select())
        }}>
          <span>{displayName}</span>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M4 16L16 4Q18 2 20 4T20 8L8 20 3 21ZM14 6L18 10" />
          </svg>
        </button>
      </div>

      <div className="bs-opts">
        <BlobPalette theme={draft.theme} onPick={(theme, event) => {
          if (draft.theme !== theme) fillColour(event, () => setDraft({ ...draft, theme }))
        }} />
        <BlobOptions tab={tab} setTab={setTab} look={draft.look} onPick={look => setDraft({ ...draft, look })} thinking={draft.thinking} onThinking={t => setDraft({ ...draft, thinking: t })}>
          <div className="bs-about">
            <label>Name
              <input ref={name} className="bs-name" value={draft.blobName} maxLength={20} placeholder="Blob"
                onChange={e => setDraft({ ...draft, blobName: e.target.value })} />
            </label>
            <h2>How {displayName} answers</h2>
            <div className="bs-list">
              {STYLES.map(([key, why]) => (
                <button key={key} className={`bs-row ${draft.answerStyle === key ? 'on' : ''}`}
                  onClick={() => setDraft({ ...draft, answerStyle: key })} aria-pressed={draft.answerStyle === key}>
                  <b>{key[0].toUpperCase() + key.slice(1)}</b><span>{why}</span>
                </button>
              ))}
            </div>
            <h2>Voice</h2>
            <button className={`bs-row ${draft.voice ? 'on' : ''}`} onClick={() => setDraft({ ...draft, voice: !draft.voice })} aria-pressed={draft.voice}>
              <b>{draft.voice ? 'On' : 'Off'}</b><span>Reads answers out loud</span>
            </button>
          </div>
        </BlobOptions>
      </div>
    </div>
  )
  return createPortal(<MotionPaused value={false}>{dialog}</MotionPaused>, document.body)
}
