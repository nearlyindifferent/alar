import { useState, type CSSProperties } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { useBlobMotion } from '../anim/blobMotion'
import { setState, useAlar } from '../lib/store'
import { THEMES, accent } from '../lib/theme'
import type { Settings, ThemeName } from '../lib/types'
import { Check, Close } from '../components/icons'

const STYLES: [Settings['answerStyle'], string][] = [
  ['socratic', 'Hints first, answer when you ask'],
  ['concise', 'Short and direct'],
  ['friendly', 'Warm, with encouragement'],
  ['critique', 'Checks your work and points out mistakes'],
]
const tint = (t: ThemeName) => ({ '--accent': accent(t) }) as CSSProperties

/** Tap Blob: it grows, and you change its name, colour, how it answers and its voice. Nothing saves until the tick. */
export function BlobSettings({ onClose }: { onClose: () => void }) {
  const saved = useAlar((s) => s.settings)
  const [d, setD] = useState(saved)
  const { ref, dismiss, fillColour } = useBlobMotion()
  const save = () => { setState((s) => ({ ...s, settings: { ...s.settings, ...d, blobName: d.blobName.trim() || 'Blob' } })); onClose() }

  return (
    <div ref={ref} className="bs" role="dialog" aria-label="Customise Blob" style={tint(d.theme)}>
      <button className="bs-btn" onClick={() => dismiss(onClose)} aria-label="Cancel"><Close /></button>
      <button className="bs-btn bs-ok" onClick={() => dismiss(save, saved.theme !== d.theme)} aria-label="Save"><Check /></button>

      <div className="bs-hero">
        <LiquidBlob mood="happy" size={300} />
        <input className="bs-name" value={d.blobName} maxLength={20} onChange={(e) => setD({ ...d, blobName: e.target.value })} aria-label="Name" />
      </div>

      <div className="bs-opts">
        <h2>Colour</h2>
        <div className="bs-grid">
          {(Object.keys(THEMES) as ThemeName[]).map((t) => (
            <button key={t} className={`bs-tile ${d.theme === t ? 'on' : ''}`} style={tint(t)}
              onClick={e => { if (d.theme !== t) fillColour(e, () => setD({ ...d, theme: t })) }}
              aria-label={THEMES[t].label} aria-pressed={d.theme === t}>
              <LiquidBlob mood="idle" size={92} followPointer={false} />
            </button>
          ))}
        </div>

        <h2>How {d.blobName.trim() || 'Blob'} answers</h2>
        <div className="bs-list">
          {STYLES.map(([k, why]) => (
            <button key={k} className={`bs-row ${d.answerStyle === k ? 'on' : ''}`} onClick={() => setD({ ...d, answerStyle: k })} aria-pressed={d.answerStyle === k}>
              <b>{k[0].toUpperCase() + k.slice(1)}</b><span>{why}</span>
            </button>
          ))}
        </div>

        <h2>Voice</h2>
        <button className={`bs-row ${d.voice ? 'on' : ''}`} onClick={() => setD({ ...d, voice: !d.voice })} aria-pressed={d.voice}>
          <b>{d.voice ? 'On' : 'Off'}</b><span>Reads answers out loud</span>
        </button>
      </div>
    </div>
  )
}
