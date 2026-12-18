import { convertToExcalidrawElements as convertRaw } from '@excalidraw/excalidraw'
import { boardLook } from './boardHand'

// Kept apart from boardHand so light modules (and tests) never load Excalidraw itself.
const SHAPES = new Set(['rectangle', 'ellipse', 'diamond', 'line', 'arrow'])
/** Excalidraw's converter with the chosen board font and lines filled in (anything set on purpose is kept). */
export const convertToExcalidrawElements: typeof convertRaw = (els, opts) => {
  const { family, roughness } = boardLook()
  return convertRaw(els?.map((e) => {
    const x = e as Record<string, unknown>
    const out: Record<string, unknown> = { ...x }
    if (x.type === 'text' && x.fontFamily == null) out.fontFamily = family
    if (x.label && typeof x.label === 'object' && (x.label as { fontFamily?: number }).fontFamily == null) out.label = { ...(x.label as object), fontFamily: family }
    if (SHAPES.has(x.type as string) && (x.roughness == null || x.roughness === 1)) out.roughness = roughness
    return out as typeof e
  }) ?? els, opts)
}
