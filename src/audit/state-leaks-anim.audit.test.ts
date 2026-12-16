import { describe, expect, it, vi } from 'vitest'
vi.mock('@excalidraw/excalidraw', () => ({
  convertToExcalidrawElements: (els: unknown[]) => els,
  exportToBlob: vi.fn(),
  exportToSvg: vi.fn(),
  getCommonBounds: () => [0, 0, 100, 100],
  Excalidraw: () => null,
}))
vi.mock('@excalidraw/excalidraw/index.css', () => ({}))

import { spring } from '../anim/Gooey'
import { fold } from '../anim/startMotion'
import { openCitation } from '../components/Rich'
import { cleanDiagram, systemPrompt } from '../lib/blob'
import { profileStats } from '../lib/profile'
import { emptyState, sampleState } from '../lib/sample'
import { cleanDrawing, drawingSkeleton } from '../lib/sketch'
import { setState } from '../lib/store'
import { accent } from '../lib/theme'
import type { ThemeName } from '../lib/types'
import { say } from '../lib/voice'
import { answerElements } from '../screens/Draw'

describe('state resilience, resource leaks, geometry, and animation audit reproductions', () => {
  it('BUG-23: store.ts load() rejects partial {"version":1} JSON and accent() safely handles unknown ThemeName', async () => {
    const origStorage = globalThis.localStorage
    try {
      const map = new Map<string, string>([['alar.state.v1', '{"version":1}']])
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
          getItem: (k: string) => map.get(k) ?? null,
          setItem: (k: string, v: string) => map.set(k, v),
          removeItem: (k: string) => map.delete(k),
        },
      })
      vi.resetModules()
      const freshStore = await import('../lib/store')
      const loaded = freshStore.getState()
      expect(Array.isArray(loaded.subjects), `load() returned subjects=${String(loaded.subjects)} for {"version":1}`).toBe(true)
      expect(loaded.settings && typeof loaded.settings.blobName === 'string').toBe(true)
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origStorage })
      vi.resetModules()
    }

    expect(() => accent('unknown-theme' as ThemeName)).not.toThrow()
  })

  it('BUG-24: voice.ts say() revokes object URLs and stops prior audio to prevent overlapping speech', async () => {
    const origFetch = globalThis.fetch
    const origAudio = globalThis.Audio
    const origCreate = URL.createObjectURL
    const origRevoke = URL.revokeObjectURL

    const createdUrls: string[] = []
    const revokedUrls: string[] = []
    const playing: { paused: boolean; onended: (() => void) | null }[] = []

    try {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: async () => new Blob(['fake-mp3'], { type: 'audio/mpeg' }),
      }) as unknown as typeof fetch

      URL.createObjectURL = vi.fn(() => {
        const u = `blob:audit-${createdUrls.length}`
        createdUrls.push(u)
        return u
      })
      URL.revokeObjectURL = vi.fn((u: string) => {
        revokedUrls.push(u)
      })

      class MockAudio {
        paused = false
        currentTime = 0
        duration = 1
        ontimeupdate: (() => void) | null = null
        onended: (() => void) | null = null
        onerror: (() => void) | null = null
        src: string
        constructor(src: string) {
          this.src = src
          playing.push(this)
        }
        async play() {
          this.paused = false
        }
        pause() {
          this.paused = true
        }
      }
      globalThis.Audio = MockAudio as unknown as typeof Audio

      for (let i = 0; i < 5; i++) {
        say(`Unique sentence ${i}.`, () => {}, () => {})
      }
      await new Promise((r) => setTimeout(r, 30))

      // Trigger end on all instances
      playing.forEach((a) => a.onended?.())

      const simultaneous = playing.filter((a) => !a.paused).length
      expect(simultaneous, `${simultaneous} Audio elements played simultaneously without stopping previous voice`).toBeLessThanOrEqual(1)
      expect(revokedUrls.length, `created ${createdUrls.length} blob URLs but revoked ${revokedUrls.length}`).toBe(createdUrls.length)
    } finally {
      globalThis.fetch = origFetch
      globalThis.Audio = origAudio
      URL.createObjectURL = origCreate
      URL.revokeObjectURL = origRevoke
    }
  })

  it('BUG-25a: sketch.ts cleanDrawing handles null parts and rejects prototype keys like color:"toString"', () => {
    expect(() => cleanDrawing({ parts: [null, { kind: 'circle', x: 50, y: 50, r: 10 }] })).not.toThrow()
    const d = cleanDrawing({ parts: [{ kind: 'circle', x: 50, y: 50, r: 10, color: 'toString' }] })
    expect(d).toBeDefined()
    const sk = drawingSkeleton(d!, 0, 0)
    expect(typeof sk[0].strokeColor, `strokeColor became ${typeof sk[0].strokeColor} via prototype lookup`).toBe('string')
  })

  it('BUG-25b: answerElements produces finite arrow geometry when cleanDiagram emits a self-loop edge', () => {
    const diagram = cleanDiagram({
      nodes: [
        { id: 'a', label: 'Evaporation' },
        { id: 'b', label: 'Condensation' },
      ],
      edges: [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'a', label: 'repeats' },
      ],
    })
    expect(diagram).toBeDefined()
    const origDoc = globalThis.document
    let els: Array<Record<string, unknown>> = []
    try {
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: { createElement: () => ({ getContext: () => null }) },
      })
      els = answerElements('Water cycle', diagram, 0, 0) as unknown as Array<Record<string, unknown>>
    } finally {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: origDoc })
    }
    const arrows = els.filter((e) => e.type === 'arrow')
    for (const arrow of arrows) {
      expect(Number.isFinite(arrow.x as number), `self-loop arrow.x is ${String(arrow.x)}`).toBe(true)
      expect(Number.isFinite(arrow.y as number), `self-loop arrow.y is ${String(arrow.y)}`).toBe(true)
      expect(Number.isFinite(arrow.width as number), `self-loop arrow.width is ${String(arrow.width)}`).toBe(true)
      expect(Number.isFinite(arrow.height as number), `self-loop arrow.height is ${String(arrow.height)}`).toBe(true)
    }
  })

  it('BUG-26: openCitation(1) opens the same source that systemPrompt labels [1] (skipping empty boards)', () => {
    const s = sampleState(Date.now())
    s.sources = [
      { id: 'empty-board', subjectId: 'phy', title: 'Blank board', kind: 'text', text: '', addedAt: 1 },
      { id: 'real-notes', subjectId: 'phy', title: 'Forces notes', kind: 'text', text: 'Newton second law says force equals mass times acceleration in all inertial frames.', addedAt: 2 },
    ]
    setState(() => s)
    const prompt = systemPrompt(s, 'phy')
    expect(prompt).toContain('[1] Forces notes')

    let openedId: string | null = null
    const origWindow = globalThis.window
    try {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: {
          dispatchEvent: (ev: CustomEvent) => {
            openedId = ev.detail
            return true
          },
        },
      })
      openCitation(1, 'phy')
    } finally {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: origWindow })
    }

    expect(openedId, `systemPrompt labeled "real-notes" as [1] but openCitation(1) opened "${openedId}"`).toBe('real-notes')
  })

  it('BUG-27: profileStats reports 100% accuracy accurately and survives missing journey.levels; emptyState has 0 orphaned questions', () => {
    const s = emptyState(Date.now())
    expect(s.questions.length, `emptyState kept ${s.questions.length} orphaned sample questions for nonexistent subjects`).toBe(0)

    const s2 = sampleState(Date.now())
    s2.subjects = [] // force ACC stat to appear in top 6
    s2.attempts = [{ id: 'perf', subjectId: 'phy', topic: 'Forces', score: 3, total: 3, hard: false, at: Date.now() }]
    const stats = profileStats(s2)
    const acc = stats.find((x) => x.code === 'ACC')
    expect(acc?.detail, `perfect 3/3 quiz showed "${acc?.detail}" instead of 100%`).toBe('Quiz accuracy: 100%')

    // Corrupt journey without levels array
    s2.journeys = { 'phy::ch1': { subjectId: 'phy', unlocked: 1, ratingDelta: 0 } as never }
    expect(() => profileStats(s2)).not.toThrow()
  })

  it('BUG-28a: spring() with frequency=0 does not emit NaN', () => {
    const step = spring()
    const next = step(1, 1 / 60, 1, 0)
    expect(Number.isFinite(next), `spring()(1, 1/60, 1, 0) returned ${next}`).toBe(true)
  })

  it('BUG-28b: fold() with 0-height body does not pass { opacity: NaN } to Web Animations', () => {

    const animatedCalls: unknown[] = []
    const origDoc = globalThis.document
    const origMatchMedia = globalThis.matchMedia
    const origGetComputedStyle = globalThis.getComputedStyle
    const origElement = globalThis.Element
    try {
      const fakeAnim = () => ({ cancel: vi.fn(), finish: vi.fn(), addEventListener: vi.fn(), onfinish: null, oncancel: null })
      Object.defineProperty(globalThis, 'Element', {
        configurable: true,
        value: { prototype: { animate: fakeAnim } },
      })
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: { hidden: false, documentElement: { dataset: {} }, addEventListener: vi.fn(), removeEventListener: vi.fn() },
      })
      Object.defineProperty(globalThis, 'matchMedia', {
        configurable: true,
        value: () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
      })
      Object.defineProperty(globalThis, 'getComputedStyle', {
        configurable: true,
        value: () => ({ marginTop: '0px' }),
      })
      // startMotion now also watches the Reduce motion switch (Codex A18), so the fake browser needs these too.
      vi.stubGlobal('MutationObserver', class { observe() {} disconnect() {} })

      const body = {
        offsetHeight: 0,
        animate: (frames: unknown) => {
          animatedCalls.push(frames)
          return fakeAnim()
        },
      }
      const box = {
        dataset: {},
        classList: { contains: () => false },
        lastElementChild: body,
        nextElementSibling: null,
        parentElement: null,
        isConnected: true,
        animate: (frames: unknown) => {
          animatedCalls.push(frames)
          return fakeAnim()
        },
      }
      fold(box as unknown as HTMLElement, true, () => {})

      const bodyFrames = animatedCalls[1] as Array<{ opacity: number }>
      expect(Number.isFinite(bodyFrames[0].opacity), `fold() passed { opacity: ${bodyFrames[0].opacity} } for 0-height body`).toBe(true)
    } finally {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: origDoc })
      Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: origMatchMedia })
      Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, value: origGetComputedStyle })
      Object.defineProperty(globalThis, 'Element', { configurable: true, value: origElement })
    }
  })
})
