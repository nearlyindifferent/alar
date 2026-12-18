import { useLayoutEffect, useRef, type RefObject } from 'react'
import { CaptureUpdateAction, convertToExcalidrawElements, getCommonBounds, newElementWith } from '@excalidraw/excalidraw'
import type { AppState, ExcalidrawImperativeAPI as API } from '@excalidraw/excalidraw/types'
import type { ExcalidrawElement as Element } from '@excalidraw/excalidraw/element/types'
import { bottom, nextLine, NotePage, pageTop, pageWidth } from './notePage'

const floor = (st: AppState) => Math.max(pageTop(st.width) + 30, st.height - (st.width <= 1240 ? 210 : 154))
function clamp(st: AppState, end: number, y: number) {
  const top = pageTop(st.width)
  return Math.min(top, Math.max(Math.min(top, floor(st) - end - 62), y))
}

export function useNotePage(api: RefObject<API | null>, notes: boolean) {
  const root = useRef<HTMLDivElement>(null)
  const page = useRef<NotePage | null>(null)
  const camera = useRef<Pick<AppState, 'zoom' | 'scrollX' | 'scrollY'> | null>(null)
  const editing = useRef<string | null>(null)
  const canvas = () => root.current?.querySelector<HTMLCanvasElement>('canvas.interactive')

  // Reuse the editor and its undo stack. A view change itself is never an edit.
  function sync(a: API, els: readonly Element[], st: AppState) {
    if (st.isLoading || !st.width) return
    if (!notes) {
      if (page.current) {
        const elements = page.current.toBoard(els)
        page.current = null
        a.updateScene({ elements, appState: { ...(camera.current ?? { zoom: st.zoom, scrollX: st.scrollX, scrollY: st.scrollY }), selectedElementIds: {}, selectedGroupIds: {} }, captureUpdate: CaptureUpdateAction.NEVER })
      }
      return
    }
    const width = pageWidth(st.width)
    const first = !page.current
    if (first) camera.current = els.length ? { zoom: st.zoom, scrollX: st.scrollX, scrollY: st.scrollY } : null // a blank board keeps the page's view, so nothing jumps
    let elements: Element[] | undefined
    let y = st.scrollY
    if (first || page.current!.width !== width) {
      const board = page.current?.toBoard(els) ?? els
      page.current = new NotePage(board, width)
      elements = page.current.elements
      if (first) y = pageTop(st.width)
    }
    const edit = st.editingTextElement
    if (edit && editing.current !== edit.id) editing.current = edit.id
    const done = !!editing.current && !edit // finishing a line leaves nothing selected, like a notes app
    if (done) {
      const id = editing.current!
      editing.current = null
      const line = els.find(e => e.id === id)
      const after = line && els.filter(e => e.y > line.y && e.id !== id)
      if (line && after?.length && line.type === 'text' && !line.containerId && !line.autoResize) {
        const dy = line.y + line.height + 16 - getCommonBounds(after)[1]
        if (dy > 0) elements = els.map(e => e.y > line.y ? newElementWith(e, { y: e.y + dy }) : e)
      }
    }
    if (edit) {
      const live = els.find(e => e.id === edit.id)
      if (live && !live.isDeleted) y = Math.min(y, floor(st) - live.y - live.height)
    }
    y = clamp(st, bottom(elements ?? els), y)
    const x = (st.width - width) / 2
    if (st.activeTool.type === 'hand' || first && st.activeTool.type === 'text') a.setActiveTool({ type: 'selection' })
    const clear = first || done
    if (elements || clear || st.scrollX !== x || y !== st.scrollY || st.zoom.value !== 1) {
      a.updateScene({ elements, appState: { zoom: { value: 1 as never }, scrollX: x, scrollY: y,
        selectedElementIds: clear ? {} : st.selectedElementIds, selectedGroupIds: clear ? {} : st.selectedGroupIds }, captureUpdate: CaptureUpdateAction.NEVER })
    }
  }

  function focus(a: API, els: readonly Element[]) {
    const st = a.getAppState()
    const [, top, , end] = getCommonBounds(els)
    const y = Math.max(pageTop(st.width) - top, Math.min(st.scrollY, floor(st) - end))
    a.updateScene({ appState: { scrollY: clamp(st, bottom(a.getSceneElements()), y) }, captureUpdate: CaptureUpdateAction.NEVER })
  }

  useLayoutEffect(() => {
    const a = api.current
    if (a) sync(a, a.getSceneElements(), a.getAppState())
    const host = root.current
    if (!notes || !host) return
    const abort = new AbortController()
    const options = { signal: abort.signal, capture: true }
    function scroll(delta: number) {
      const a = api.current
      if (!a) return
      const st = a.getAppState()
      const scrollY = clamp(st, bottom(a.getSceneElements()), st.scrollY - delta)
      if (scrollY !== st.scrollY) a.updateScene({ appState: { scrollY }, captureUpdate: CaptureUpdateAction.NEVER })
    }

    // Enter on one selected text element opens Excalidraw's native, wrapping editor.
    function write() {
      const a = api.current, target = canvas()
      if (!a || !target || !page.current) return
      const st = a.getAppState(), els = a.getSceneElements()
      const y = nextLine(els)
      const [line] = convertToExcalidrawElements([{ type: 'text', x: 0, y, text: ' ',
        fontSize: st.currentItemFontSize, strokeColor: st.currentItemStrokeColor }])
      if (line.type !== 'text') return
      const text = newElementWith(line, { width: page.current.width, autoResize: false })
      a.setActiveTool({ type: 'selection' })
      a.updateScene({ elements: [...els, text], appState: {
        selectedElementIds: { [line.id]: true }, selectedGroupIds: {}, editingGroupId: null,
        scrollY: Math.min(st.scrollY, floor(st) - y - text.height),
      }, captureUpdate: CaptureUpdateAction.EVENTUALLY })
      requestAnimationFrame(() => {
        if (!page.current || !target.isConnected) return
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
      })
    }
    host.addEventListener('wheel', e => {
      if ((e.target as HTMLElement).closest('.board-ask, .toolbox, .ink, .context-menu')) return
      e.preventDefault()
      e.stopPropagation()
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) scroll(e.deltaY * (e.deltaMode ? 20 : 1))
    }, { ...options, passive: false })

    let tap: { id: number; start: number; last: number; append: boolean } | null = null
    host.addEventListener('pointerdown', e => {
      const a = api.current
      if (!a || e.target !== canvas()) return
      const st = a.getAppState()
      if (e.button === 1 || !e.isPrimary) { e.preventDefault(); e.stopPropagation(); return }
      if (e.button !== 0 || !['selection', 'text'].includes(st.activeTool.type)) return
      const y = e.clientY - st.offsetTop - st.scrollY
      const els = a.getSceneElements()
      const append = !els.length || y > bottom(els) + 2
      if (!append && (e.pointerType !== 'touch' || st.activeTool.type === 'text' ||
        els.some(el => !el.locked && y >= el.y && y <= el.y + el.height))) return
      e.stopPropagation()
      tap = { id: e.pointerId, start: e.clientY, last: e.clientY, append }
      host.setPointerCapture(e.pointerId)
    }, options)
    host.addEventListener('pointermove', e => {
      if (!tap || e.pointerId !== tap.id) return
      if (Math.abs(e.clientY - tap.start) > 5) tap.append = false
      if (!tap.append) scroll(tap.last - e.clientY)
      tap.last = e.clientY
    }, options)
    host.addEventListener('pointerup', e => {
      if (!tap || e.pointerId !== tap.id) return
      if (tap.append) write()
      tap = null
    }, options)
    host.addEventListener('pointercancel', () => { tap = null }, options)
    host.addEventListener('keydown', e => {
      if (!e.isTrusted || !(e.target as HTMLElement).closest('.excalidraw') || (e.target as HTMLElement).matches('textarea,input,button')) return
      if (e.key === 'Enter' && !Object.keys(api.current?.getAppState().selectedElementIds ?? {}).length) write()
      else if (e.key === 'PageDown' || e.key === 'PageUp') scroll((e.key === 'PageDown' ? 1 : -1) * host.clientHeight * .6)
      else if (!(e.key === ' ' || (e.ctrlKey || e.metaKey) && ['-', '=', '+', '0'].includes(e.key) || e.shiftKey && ['Digit1', 'Digit2', 'Digit3'].includes(e.code))) return
      e.preventDefault()
      e.stopPropagation()
    }, options)
    return () => abort.abort()
  }, [notes]) // eslint-disable-line react-hooks/exhaustive-deps

  return { page, root, sync, focus }
}
