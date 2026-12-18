import type { BlockNoteEditor } from '@blocknote/core'
import { getState } from './store'
import { addPage, updateNote } from './subjects'

/** A page's Markdown as the text Learn, search and Blob read: pictures (data URLs) taken out. */
export const pageText = (md: string) => md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\n{3,}/g, '\n\n').trim()

// One editor that is never shown, to turn Markdown into page blocks outside a page (a board making notes).
// Loaded on first use, so boards do not carry the editor until it is needed.
let headless: Promise<BlockNoteEditor> | null = null
export async function mdBlocks(md: string) {
  headless ??= import('@blocknote/core').then((m) => m.BlockNoteEditor.create() as unknown as BlockNoteEditor)
  return (await headless).tryParseMarkdownToBlocks(md)
}

/** Append to the newest notes page and return the destination for the filing motion. */
export function sendToPage(subjectId: string, chapter: string | undefined, blocks: unknown[], text: string) {
  const page = getState().sources.filter((x) => x.subjectId === subjectId && x.kind === 'page').sort((a, b) => b.addedAt - a.addedAt)[0]
  if (!page) {
    return { id: addPage(subjectId, chapter, blocks, 'Notes', text), title: 'Notes' }
  }
  const old = page.blocks ? (JSON.parse(page.blocks) as unknown[]) : []
  updateNote(page.id, { blocks: JSON.stringify([...old, ...blocks]), text: [page.text, text].filter(Boolean).join('\n\n') })
  return { id: page.id, title: page.title }
}

/** A picture as a smaller JPEG (at most 900px wide), so notes with pictures still fit in the browser's storage. */
export function jpeg(url: string): Promise<string> {
  return new Promise((done, fail) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 900 / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      const g = c.getContext('2d')!
      g.fillStyle = '#fff' // a see-through picture gets white behind it, not black
      g.fillRect(0, 0, c.width, c.height)
      g.drawImage(img, 0, 0, c.width, c.height)
      done(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = fail
    img.src = url
  })
}
