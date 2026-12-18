import { useLayoutEffect, useRef } from 'react'
import { exportToSvg, getCommonBounds } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import { centre, play, reduced } from './motion'
import { still } from './startMotion'
import { smooth, useMotionFrame } from './Gooey'
import { writeInk } from './boardPen'
import { isPaper } from './boardHand'
import { jobMargin, jobScale } from './jobMotion'

type Flight = { api: ExcalidrawImperativeAPI; x: number; y: number; start: number; planAt?: number; ink?: ReturnType<typeof writeInk> }
const padding = 8
const margin = { x: -30, y: 12 }

export function useBoardMotion() {
  const home = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const flight = useRef<Flight | null>(null)

  // Leave space for Blob and the selected shape's formatting panel. Keep the
  // student's zoom unless the new content would run off the visible board.
  function focus(api: ExcalidrawImperativeAPI, elements: readonly ExcalidrawElement[]) {
    const { zoom, height, width } = api.getAppState()
    const panel = layer.current?.parentElement?.querySelector<HTMLElement>('.App-menu__left')
    const side = panel?.offsetWidth ?? 0
    const narrow = width - side < 700
    if (elements[0]?.customData?.questions) {
      // Fit as many complete questions as remain legible. A ten-question
      // overview can be as small as 10%. Start at the top, finish at the score.
      const mobile = width <= 730
      const offsets = { left: mobile ? 32 : 60, right: mobile ? 12 : 60, top: 28, bottom: mobile ? 260 : 160 }
      const [left, top, right, bottom] = getCommonBounds(elements)
      const available = height - offsets.top - offsets.bottom
      const scale = Math.min(.65, (width - offsets.left - offsets.right) / (right - left))
      let visible = elements
      if ((bottom - top) * scale > available) {
        const span = available / scale
        if (elements.at(-1)?.customData?.feedback) {
          const prompts = elements.filter(e => e.customData?.prompt != null)
          const first = prompts.find(e => e.y >= bottom - span) ?? prompts.at(-1)
          if (first) visible = elements.filter(e => e.y >= first.y)
        } else {
          const boxes = elements.filter(e => e.customData?.working != null)
          const last = boxes.findLast(e => e.y + e.height <= top + span) ?? boxes[0]
          if (last) visible = elements.filter(e => e.y < last.y + last.height)
        }
      }
      api.scrollToContent(visible, {
        animate: !reduced(), duration: 580, fitToViewport: true, maxZoom: Math.max(1, zoom.value), canvasOffsets: offsets,
      })
      return
    }
    const [left, top, right, bottom] = getCommonBounds(elements)
    const tall = (bottom - top) * zoom.value > height - 300
    // Keep answers readable: never shrink below 70% to fit a long answer. Show its start at the top instead,
    // so the student scrolls down for the rest (a tiny whole answer is worse than a readable first part).
    const offsetsX = side + (narrow ? 52 : 60) + (narrow ? 10 : side ? 32 : 60)
    const fits = Math.min((width - offsetsX) / Math.max(1, right - left), (height - 40 - (tall ? 150 : 20)) / Math.max(1, bottom - top))
    const MIN_READABLE = 0.7
    const target = fits >= MIN_READABLE ? elements : (() => {
      const span = (height - 40 - 150) / MIN_READABLE
      const head = elements.filter((e) => e.y < top + span)
      return head.length ? head : elements.slice(0, 1)
    })()
    api.scrollToContent(target, {
      animate: !reduced(), duration: 720, fitToViewport: true, maxZoom: zoom.value,
      canvasOffsets: {
        left: side + (narrow ? 52 : 60), right: narrow ? 10 : side ? 32 : 60,
        top: 32, bottom: tall ? 150 : 20,
      },
    })
  }

  // The camera can move during the trip. Aim at the live answer margin in
  // scene coordinates, keeping Blob the same size at every zoom.
  const wake = useMotionFrame((_, still) => {
    const trip = flight.current
    if (!trip || !home.current || !layer.current) return false
    if (still) { finish(); return false }
    const { scrollX, scrollY, zoom } = trip.api.getAppState()
    const board = layer.current.getBoundingClientRect()
    const blob = home.current.firstElementChild as SVGSVGElement
    const calling = home.current.closest('[data-calling]')
    const from = centre((calling ? blob : home.current).getBoundingClientRect())
    const p = smooth((performance.now() - trip.start) / 520)
    const edge = (trip.x + scrollX) * zoom.value
    const settle = trip.planAt ? smooth((performance.now() - trip.planAt) / 550) : 0
    const target = jobMargin(edge)
    const dx = board.left + edge + margin.x - from.x + settle * (target.x - margin.x)
    const dy = board.top + (trip.y + scrollY) * zoom.value + margin.y - from.y + settle * (target.y - margin.y)
    const tx = calling ? 0 : dx * p, ty = calling ? 0 : dy * p - 32 * Math.sin(Math.PI * p)
    const scale = 1 + (jobScale - 1) * settle
    trip.ink?.paint?.({ x: from.x + tx - board.left, y: from.y + ty - board.top }, scale,
      edge, (trip.y + scrollY) * zoom.value, zoom.value, board.width)
    if (!calling) blob.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`
  }, null)

  function think(api: ExcalidrawImperativeAPI, x: number, y: number) {
    if (still() || !home.current) return
    home.current.firstElementChild?.getAnimations({ subtree: true }).forEach(a => a.cancel())
    flight.current = { api, x, y, start: performance.now() }
    // During calls the stage owns Blob, but the pen still writes line by line.
    if (!home.current.closest('[data-calling]')) wake.current()
  }

  function finish(instant = false) {
    const waiting = flight.current?.planAt
    flight.current?.ink?.animations.forEach(a => a.cancel())
    flight.current = null
    const blob = home.current?.firstElementChild as SVGSVGElement | null
    if (blob?.style.transform) {
      const transform = blob.style.transform
      blob.style.removeProperty('transform')
      if (!instant && !waiting && !reduced()) {
        play(blob, [{ transform }, { transform: 'none' }], 760)
      }
    }
    layer.current?.replaceChildren()
  }

  useLayoutEffect(() => {
    const blob = home.current?.firstElementChild
    return () => {
      flight.current?.ink?.animations.forEach(a => a.cancel())
      flight.current = null
      blob?.getAnimations({ subtree: true }).forEach(a => a.cancel())
    }
  }, [])

  // The complete, editable answer is already on the board. Only this temporary
  // copy animates, so neither autosave nor undo can capture a partial sentence.
  async function write(answer: readonly ExcalidrawElement[]) {
    const trip = flight.current
    if (!trip || still()) return finish()
    if (answer[0].customData?.jobId) trip.planAt = performance.now()
    const events = new AbortController()
    let unsubscribe: (() => void) | undefined
    const skip = () => finish(true)
    const { signal } = events
    // Writing on the board ends the animation at once; moving around the board does not (the copy follows the camera).
    const edits = (e: PointerEvent) => {
      const onBoard = (e.target as Element | null)?.closest?.('.excalidraw canvas')
      if (onBoard && e.button === 0 && trip.api.getAppState().activeTool.type !== 'hand') skip()
    }
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', skip, { signal })
    window.addEventListener('pointerdown', edits, { signal, capture: true })
    window.addEventListener('keydown', (e) => { if (e.key !== ' ') skip() }, { signal, capture: true })
    document.addEventListener('visibilitychange', skip, { signal })
    try {
      const [left, top, right, bottom] = getCommonBounds(answer)
      trip.x = answer[0].x
      trip.y = answer[0].y
      // Cover the committed ink synchronously, before the first await. For
      // feedback only cover each mark, leaving the student's working visible.
      const page = document.createElement('div')
      page.className = 'board-ink-page'
      const ruled = isPaper()
      const cover = (x: number, y: number, r: number, b: number) => {
        const paper = document.createElement('div')
        // On the paper board the cover is the same lined page, lined up with the real one, so nothing flashes white
        if (ruled) { paper.className = 'board-paper-cover'; paper.style.backgroundPosition = `0 0, 0 ${padding - y}px` }
        Object.assign(paper.style, { position: 'absolute', ...(ruled ? {} : { background: 'white' }),
          left: `${x - left}px`, top: `${y - top}px`,
          width: `${r - x + 2 * padding}px`, height: `${b - y + 2 * padding}px` })
        page.append(paper)
      }
      if (answer[0].customData?.feedback) {
        for (const e of answer) cover(...getCommonBounds([e]))
      } else cover(left, top, right, bottom)
      const position = () => {
        const { scrollX, scrollY, zoom } = trip.api.getAppState()
        if (ruled) page.style.setProperty('--paper-pixel', `${1 / zoom.value}px`)
        page.style.transform = `scale(${zoom.value}) translate(${left - padding + scrollX}px, ${top - padding + scrollY}px)`
      }
      position()
      unsubscribe = trip.api.onScrollChange(position)
      layer.current?.append(page)
      const svg = await exportToSvg({
        elements: answer, files: null, exportPadding: padding, skipInliningFonts: true,
        appState: { exportScale: 1, exportBackground: false },
      })
      if (!layer.current || !home.current || still() || trip !== flight.current) return
      page.append(svg)
      trip.ink = writeInk(svg, {
        layer: layer.current, blob: home.current.firstElementChild as SVGSVGElement, paper: ruled,
        x: trip.x - left + padding, y: trip.y - top + padding, arrival: trip.start + 520 - performance.now(),
      })
      if (trip.ink) {
        wake.current()
        await Promise.allSettled(trip.ink.animations.map(a => a.finished))
        if (trip === flight.current && !still()) trip.ink.settle?.()
      }
    } catch {
      // If SVG export or animation isn't available, show the real canvas immediately.
    } finally {
      events.abort()
      unsubscribe?.()
      if (flight.current === trip) finish()
    }
  }

  return { layer, home, focus, think, write, finish }
}
