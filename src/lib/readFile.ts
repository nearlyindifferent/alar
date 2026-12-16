
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { readImage } from './blob'



export type ReadFile = { title: string; kind: 'pdf' | 'text'; text: string }

// ponytail: only the first 8 scanned pages go to the vision model; raise if students upload long scans.
const MAX_SCANS = 8
const offline = (what: string) => `[${what}: Blob can read this when it is online. Add the file again then.]`

/** A canvas as a JPEG data URL, at most 1400px wide so it stays well under the brain's 4 MB limit. */
function jpeg(c: HTMLCanvasElement) {
  if (c.width <= 1400) return c.toDataURL('image/jpeg', 0.85)
  const s = document.createElement('canvas')
  s.width = 1400
  s.height = Math.round((c.height * 1400) / c.width)
  s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height)
  return s.toDataURL('image/jpeg', 0.85)
}

async function scan(dataUrl: string, what: string) {
  try {
    return await readImage(dataUrl)
  } catch {
    return offline(what)
  }
}

/** Plain text from a dropped file. PDFs via pdf.js; pages with no text (scans) and photos are read by Blob's vision model. */
export async function readFile(file: File): Promise<ReadFile> {
  const title = file.name.replace(/\.[^.]+$/, '')
  if (file.type.startsWith('image/')) {
    const img = await createImageBitmap(file)
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
    return { title, kind: 'text', text: await scan(jpeg(c), 'Photo') }
  }
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return { title, kind: 'text', text: await file.text() }
  const pdfjs = await import('pdfjs-dist') // big: load it only when a PDF arrives
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  let scans = 0
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const text = (await page.getTextContent()).items.map((it) => ('str' in it ? it.str : '')).join(' ').trim()
    if (text.length >= 20 || scans >= MAX_SCANS) {
      pages.push(text || `[Scanned page ${i} skipped: Blob reads the first ${MAX_SCANS} scanned pages.]`)
      continue
    }
    scans++
    const view = page.getViewport({ scale: 1.5 })
    const c = document.createElement('canvas')
    c.width = view.width
    c.height = view.height
    await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: view }).promise
    pages.push(await scan(jpeg(c), `Scanned page ${i}`))
  }
  return { title, kind: 'pdf', text: pages.join('\n\n') }
}
