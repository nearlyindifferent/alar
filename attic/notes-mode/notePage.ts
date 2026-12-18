import { getCommonBounds, newElementWith, restoreElements } from '@excalidraw/excalidraw'
import type { ExcalidrawElement as Element, ExcalidrawTextElement } from '@excalidraw/excalidraw/element/types'

export const pageWidth = (width: number) => Math.min(700, Math.max(1, width - (width < 600 ? 40 : 80)))
export const pageTop = (width: number) => width <= 730 ? 84 : 36
export const bottom = (els: readonly Element[]) => els.length ? getCommonBounds(els)[3] : 0
export const nextLine = (els: readonly Element[]) => els.length ? bottom(els) + 16 : 0

// Use the editor's own line breaking, including when a desktop paragraph opens on a phone.
export function paragraph(e: ExcalidrawTextElement, width: number, y: number, source = e.originalText) {
  const [measured] = restoreElements([{ ...e, text: source, originalText: source, textAlign: 'left',
    x: 0, y, width, autoResize: false }], null, { repairBindings: true, refreshDimensions: true })
  return newElementWith(e, { x: 0, y, width, autoResize: false, textAlign: 'left',
    originalText: source, text: measured?.type === 'text' ? measured.text : source, height: measured?.height ?? e.height })
}

// A diagram, quiz or picture moves as one piece. Keep local points (including negative ones)
// in the same coordinate system as the boxes, labels and arrows.
function transform(e: Element, scale: number, dx: number, dy: number) {
  return newElementWith(e, {
    x: e.x * scale + dx, y: e.y * scale + dy, width: e.width * scale, height: e.height * scale,
    ...(e.type === 'text' && { fontSize: e.fontSize * scale }),
    ...('points' in e && { points: e.points.map(([x, y]) => [x * scale, y * scale]) }),
  } as Partial<Element>)
}

export function fitArtwork(els: readonly Element[], width: number, y: number) {
  if (!els.length) return []
  const [left, top, right] = getCommonBounds(els)
  const k = Math.min(1, width / Math.max(1, right - left))
  return els.map(e => transform(e, k, -left * k, y - top * k))
}

export function pageAnswer(block: readonly Element[], width: number, y: number, prose?: string) {
  const [first, ...art] = block
  if (prose === undefined || first?.type !== 'text') return fitArtwork(block, width, y)
  const text = paragraph(first, width, y, prose)
  return [text, ...fitArtwork(art, width, y + text.height + 20).map(e =>
    newElementWith(e, { customData: { ...e.customData, pageDrawing: first.id } }))]
}

// Preserve grouping and stacking order. Standalone writing flows independently, while
// nearby ink and labels stay together, including work written on a quiz.
function blocks(els: readonly Element[]) {
  const rows = els.map(e => ({ e, box: getCommonBounds([e]) }))
    .sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0])
  const groups = new Map<string, number>()
  const key = (e: Element) => e.customData?.pageDrawing ?? e.groupIds.at(-1) ?? e.frameId
  for (const { e, box } of rows) if (key(e)) groups.set(key(e), Math.max(groups.get(key(e)) ?? -Infinity, box[3]))
  const result: Element[][] = []
  let edge = -Infinity
  for (const { e, box } of rows) {
    const standalone = e.type === 'text' && !e.containerId && !key(e) && !e.angle
    const prev = result.at(-1)
    const inSheet = prev?.[0].customData?.quizId && box[1] < edge
    if (!prev || (standalone && !inSheet) || box[1] > edge + 12) {
      result.push([e])
      edge = standalone ? -Infinity : box[3]
    } else {
      prev.push(e)
      edge = Math.max(edge, box[3])
    }
    edge = Math.max(edge, groups.get(key(e)) ?? -Infinity)
  }
  return result
}

// Only Board coordinates are persisted. Each projection has a reversible transform for
// existing ink, so viewing a page at a different width never rewrites the original board.
export class NotePage {
  width: number
  private pairs = new Map<string, { board: Element; page: Element; scale: number }>()
  private left = 0
  private offset = 0
  elements: Element[]

  constructor(board: readonly Element[], width: number) {
    this.width = width
    let y = 0
    for (const group of blocks(board)) {
      const first = group[0]
      const line = group.length === 1 && first.type === 'text' && !first.containerId && !first.angle && !first.customData?.pageDrawing
      const placed = line ? [paragraph(first, width, y)] : fitArtwork(group, width, y)
      const [l, , r] = getCommonBounds(group)
      const scale = line ? 1 : Math.min(1, width / Math.max(1, r - l))
      placed.forEach((e, i) => this.pairs.set(e.id, { board: group[i], page: { ...e }, scale }))
      y = nextLine(placed)
    }
    this.elements = board.map(e => this.pairs.get(e.id)!.page).map(e => ({ ...e }))
    if (board.length) {
      this.left = getCommonBounds(board)[0]
      this.offset = bottom(board) - bottom(this.elements)
    }
  }

  toBoard(els: readonly Element[]) {
    return els.map(e => {
      const pair = this.pairs.get(e.id)
      if (!pair) {
        // Annotations (notably quiz answers) belong to the object beneath them.
        const anchor = [...this.pairs.values()].find(({ page: p }) =>
          e.y >= p.y && e.y < p.y + p.height && e.x >= p.x && e.x <= p.x + p.width)
        return anchor ? transform(e, 1 / anchor.scale, anchor.board.x - anchor.page.x / anchor.scale,
          anchor.board.y - anchor.page.y / anchor.scale) : transform(e, 1, this.left, this.offset)
      }
      const { board, page, scale } = pair
      if (e.versionNonce === page.versionNonce) return board
      if (board.type === 'text' && e.type === 'text' && page.type === 'text' && !page.autoResize && !board.containerId) {
        if (e.originalText === page.originalText && e.fontSize === page.fontSize) {
          return newElementWith(e, { x: board.x, y: board.y, width: board.width, height: board.height,
            text: board.text, autoResize: board.autoResize, textAlign: board.textAlign })
        }
        return newElementWith(e, { x: board.x, y: board.y })
      }
      return transform(e, 1 / scale, board.x - page.x / scale, board.y - page.y / scale)
    })
  }
}
