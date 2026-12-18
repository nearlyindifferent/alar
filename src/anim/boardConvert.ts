import { convertToExcalidrawElements as convertRaw } from '@excalidraw/excalidraw'
import { BLOB_INK, boardLook, isPaper, PENCIL } from './boardHand'

// Kept apart from boardHand so light modules (and tests) never load Excalidraw itself.
const SHAPES = new Set(['rectangle', 'ellipse', 'diamond', 'line', 'arrow'])
/** Excalidraw's converter with the chosen board font and lines filled in (anything set on purpose is kept). */
export const convertToExcalidrawElements: typeof convertRaw = (els, opts) => {
  const { family, roughness } = boardLook()
  const paper = isPaper()
  const pencil = (c: unknown) => (paper && typeof c === 'string' && c.toLowerCase() === BLOB_INK ? PENCIL : c)
  return convertRaw(els?.map((e) => {
    const x = e as Record<string, unknown>
    const out: Record<string, unknown> = { ...x }
    if (paper) {
      if (x.strokeColor != null) out.strokeColor = pencil(x.strokeColor)
      if (x.label && typeof x.label === 'object') out.label = { ...(x.label as object), strokeColor: pencil((x.label as { strokeColor?: string }).strokeColor ?? BLOB_INK) }
      if (x.type === 'rectangle' && x.backgroundColor === '#eef1ff') out.backgroundColor = 'transparent' // diagram boxes: pencil outlines on the page
    }
    if (x.type === 'text' && x.fontFamily == null) out.fontFamily = family
    if (out.label && typeof out.label === 'object' && (out.label as { fontFamily?: number }).fontFamily == null) out.label = { ...(out.label as object), fontFamily: family }
    if (SHAPES.has(x.type as string) && (x.roughness == null || x.roughness === 1)) out.roughness = roughness
    return out as typeof e
  }) ?? els, opts)
}
