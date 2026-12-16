import { useLayoutEffect, useRef } from 'react'
import { exportToSvg, getCommonBounds } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import { centre, play, reduced } from './motion'
import { smooth, useMotionFrame } from './Gooey'
import { drawWithPen } from './boardPen'
import { margin, returnToIdle } from './boardHand'

type Flight = { api: ExcalidrawImperativeAPI; x: number; y: number; start: number; animations?: Animation[] }
const padding = 8

function reveal(svg: SVGSVGElement, blob: SVGSVGElement, anchor: DOMPoint, delay: number) {
  const groups = Array.from(svg.querySelectorAll<SVGGElement>(':scope > g'))
  const lines = Array.from(groups[0].querySelectorAll('text'))
  const widths = lines.map(line => Math.max(24, line.getComputedTextLength()))
  const total = widths.reduce((sum, w) => sum + w, 0)
  const duration = Math.min(2000, 1050 + total * .32)
  lines.forEach((line, i) => {
    const time = duration * widths[i] / total
    line.animate([
      { clipPath: 'inset(-30% 100% -30% -5%) fill-box' },
      { clipPath: 'inset(-30% -5% -30% -5%) fill-box' },
    ], { delay, duration: time, fill: 'backwards' })
    delay += time
  })

  drawWithPen(svg, groups.slice(1), delay, blob, anchor)
}

export function useBoardMotion() {
  const home = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const flight = useRef<Flight | null>(null)

  // Leave space for Blob and the selected shape's formatting panel. Keep the
  // student's zoom unless the new content would run off the visible board.
  function focus(api: ExcalidrawImperativeAPI, elements: ExcalidrawElement[]) {
    const { zoom, height, width } = api.getAppState()
    const panel = layer.current?.parentElement?.querySelector<HTMLElement>('.App-menu__left')
    const side = panel?.offsetWidth ?? 0
    const narrow = width - side < 700
    const [, top, , bottom] = getCommonBounds(elements)
    const tall = (bottom - top) * zoom.value > height - 300
    api.scrollToContent(elements, {
      animate: !reduced(), duration: 720, fitToViewport: true, maxZoom: zoom.value,
      canvasOffsets: {
        left: side + (narrow ? 52 : 60), right: narrow ? 10 : side ? 32 : 60,
        top: 20, bottom: tall ? 150 : 20,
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
    const from = centre(home.current.getBoundingClientRect())
    const board = layer.current.getBoundingClientRect()
    const p = smooth((performance.now() - trip.start) / 900)
    const dx = board.left + (trip.x + scrollX) * zoom.value + margin.x - from.x
    const dy = board.top + (trip.y + scrollY) * zoom.value + margin.y - from.y
    const blob = home.current.firstElementChild as SVGElement
    blob.style.transform = `translate(${dx * p}px, ${dy * p - 32 * Math.sin(Math.PI * p)}px)`
  }, null)

  function think(api: ExcalidrawImperativeAPI, x: number, y: number) {
    if (reduced() || !home.current) return
    home.current.firstElementChild?.getAnimations({ subtree: true }).forEach(a => a.cancel())
    flight.current = { api, x, y, start: performance.now() }
    wake.current()
  }

  function finish(instant = false) {
    flight.current?.animations?.forEach(a => a.cancel())
    flight.current = null
    const blob = home.current?.firstElementChild as SVGSVGElement | null
    if (blob?.style.transform) {
      const transform = blob.style.transform
      blob.style.removeProperty('transform')
      if (!instant && !reduced()) {
        if (layer.current?.querySelector('.board-pen')) returnToIdle(blob)
        play(blob, [{ transform }, { transform: 'none' }], 760)
      }
    }
    layer.current?.replaceChildren()
  }

  useLayoutEffect(() => {
    const blob = home.current?.firstElementChild
    return () => {
      flight.current?.animations?.forEach(a => a.cancel())
      flight.current = null
      blob?.getAnimations({ subtree: true }).forEach(a => a.cancel())
    }
  }, [])

  // The complete, editable answer is already on the board. Only this temporary
  // copy animates, so neither autosave nor undo can capture a partial sentence.
  async function write(answer: readonly ExcalidrawElement[]) {
    const trip = flight.current
    if (!trip || reduced()) return finish()
    const events = new AbortController()
    let unsubscribe: (() => void) | undefined
    const skip = () => finish(true)
    const { signal } = events
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', skip, { signal })
    window.addEventListener('pointerdown', skip, { signal, capture: true })
    window.addEventListener('keydown', skip, { signal, capture: true })
    try {
      const svg = await exportToSvg({
        elements: answer, files: null, exportPadding: padding, skipInliningFonts: true,
        // Keep SVG units in scene pixels even on a high-DPI display.
        appState: { exportScale: 1, exportBackground: true, viewBackgroundColor: '#fff' },
      })
      if (!layer.current || !home.current || reduced() || trip !== flight.current) return
      const [left, top] = getCommonBounds(answer)
      trip.x = answer[0].x
      trip.y = answer[0].y
      const anchor = new DOMPoint(trip.x - left + padding, trip.y - top + padding)
      const position = () => {
        const { scrollX, scrollY, zoom } = trip.api.getAppState()
        svg.style.setProperty('--pen-scale', String(1 / zoom.value))
        svg.style.transform = `scale(${zoom.value}) translate(${left - padding + scrollX}px, ${top - padding + scrollY}px)`
      }
      position()
      unsubscribe = trip.api.onScrollChange(position)
      layer.current.append(svg)
      // Even an instant offline reply gives Blob time to arrive and settle.
      const blob = home.current.firstElementChild as SVGSVGElement
      reveal(svg, blob, anchor, Math.max(380, trip.start + 1120 - performance.now()))
      trip.animations = [...svg.getAnimations({ subtree: true }), ...blob.getAnimations({ subtree: true })]
      await Promise.allSettled(trip.animations.map(a => a.finished))
    } catch {
      // If SVG export or animation isn't available, show the real canvas immediately.
    } finally {
      events.abort()
      unsubscribe?.()
      if (flight.current === trip) finish()
    }
  }

  return { layer, home, focus, think, write }
}
