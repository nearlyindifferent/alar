/// <reference types="node" />
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

describe('CSS cascade and React UI contract audit reproductions', () => {
  it('BUG-29: src/index.css must not define duplicate conflicting @keyframes ink-in', () => {
    const css = read('src/index.css')
    const matches = [...css.matchAll(/@keyframes\s+ink-in\s*\{[^}]*(?:\{[^}]*\}[^}]*)*\}/g)].map((m) => m[0])
    expect(
      matches.length,
      `Found ${matches.length} @keyframes ink-in blocks (second overwrites the board clip-path reveal):\n1) ${matches[0]}\n2) ${matches[1]}`,
    ).toBe(1)
  })

  it('BUG-30: work.css .xp-fly reduced-motion rule must not be overridden by src/index.css animation:none !important', () => {
    const indexCss = read('src/index.css')
    const workCss = read('src/styles/work.css')
    const workTsx = read('src/screens/Work.tsx')

    const removesOnAnimEnd = /className="xp-fly"[\s\S]{0,200}onAnimationEnd/.test(workTsx)
    const globalKillsAnimation = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*animation:\s*none\s*!important/.test(indexCss)
    const xpFlyHasImportant = /\.work-page\s*>\s*\.xp-fly\s*\{[^}]*animation-duration:\s*0\.01ms\s*!important/.test(workCss)

    expect(removesOnAnimEnd).toBe(true)
    expect(
      globalKillsAnimation && !xpFlyHasImportant,
      'index.css sets animation:none !important under prefers-reduced-motion:reduce, overriding work.css .xp-fly animation-duration:0.01ms so onAnimationEnd never fires and DOM nodes leak',
    ).toBe(false)
  })

  it('BUG-31: Work.tsx SheetDialog must attach its close listener when open flips false -> true (not in [] effect while returning null)', () => {
    const workTsx = read('src/screens/Work.tsx')
    const sheetStart = workTsx.indexOf('function SheetDialog(')
    const sheetEnd = workTsx.indexOf('function PlusIcon(', sheetStart)
    const sheetSrc = workTsx.slice(sheetStart, sheetEnd)

    const returnsNullWhenClosed = /if\s*\(!open\)\s*return\s+null/.test(sheetSrc)
    const listenerEffectUsesEmptyDeps = /dialog\.addEventListener\('close',\s*handleClose\)[\s\S]*?\},\s*\[\s*\]\s*\)/.test(sheetSrc)

    expect(
      returnsNullWhenClosed && listenerEffectUsesEmptyDeps,
      'SheetDialog returns null when !open (ref.current === null on mount) while attaching dialog close/backdrop listeners only in useEffect(..., []), so Escape/backdrop close never runs onClose',
    ).toBe(false)
  })

  it('BUG-32a: Draw.tsx board voice must read settings.voice controlled by BlobSettings instead of an isolated alar.voice key', () => {
    const blobSettings = read('src/screens/BlobSettings.tsx')
    const drawTsx = read('src/screens/Draw.tsx')

    expect(blobSettings).toContain('draft.voice')
    expect(blobSettings).toContain('Reads answers out loud')
    expect(drawTsx, 'Draw.tsx ignores state.settings.voice and reads only isolated localStorage "alar.voice"').toMatch(/settings\.voice/)
  })

  it('BUG-32b: Home.tsx must clear firstAsk after opening the board so returning to the tab does not re-ask', () => {
    const homeTsx = read('src/screens/Home.tsx')
    const setFirstAskCalls = [...homeTsx.matchAll(/setFirstAsk\(([^)]+)\)/g)].map((m) => m[1].trim())
    expect(
      setFirstAskCalls.some((arg) => arg === 'null'),
      `Home.tsx calls setFirstAsk with [${setFirstAskCalls.join(', ')}] and never clears it back to null`,
    ).toBe(true)
  })
})
