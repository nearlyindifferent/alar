
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { readImage } from './blob'



export type ReadFile = { title: string; kind: 'pdf' | 'text'; text: string }

// Scanned pages go to an OCR model (see OCR_MODELS in server/brain.mjs), up to SCAN_AT_ONCE at a time, in the background.
// ponytail: 40 keeps one long file inside the server's 150 AI calls per hour; raise both together.
const MAX_SCANS = 40
const SCAN_AT_ONCE = 4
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

/** Plain text from a dropped file. PDFs via pdf.js; pages with no text (scans) and photos are read by Blob's vision model.
 * onPage reports the text read so far after each page, so the file can fill in while the student keeps working. */
export async function readFile(file: File, onPage?: (textSoFar: string, done: number, total: number) => void): Promise<ReadFile> {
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
  const pages: string[] = Array(doc.numPages).fill('')
  let scans = 0
  let done = 0
  const report = () => onPage?.(pages.filter(Boolean).join('\n\n'), ++done, doc.numPages)
  const reading = new Set<Promise<void>>()
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const text = (await page.getTextContent()).items.map((it) => ('str' in it ? it.str : '')).join(' ').trim()
    if (text.length >= 20 || scans >= MAX_SCANS) {
      pages[i - 1] = text || `[Scanned page ${i} not read: Blob reads up to ${MAX_SCANS} scanned pages per file. Add the rest as a second file.]`
      report()
      continue
    }
    scans++
    const view = page.getViewport({ scale: 1.5 })
    const c = document.createElement('canvas')
    c.width = view.width
    c.height = view.height
    await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: view }).promise
    // Several scans at once, each written back to its own page so the order stays right. scan() never throws.
    const job: Promise<void> = scan(jpeg(c), `Scanned page ${i}`).then((t) => { pages[i - 1] = t; report(); reading.delete(job) })
    reading.add(job)
    if (reading.size >= SCAN_AT_ONCE) await Promise.race(reading)
  }
  await Promise.all(reading)
  return { title, kind: 'pdf', text: pages.filter(Boolean).join('\n\n') }
}
