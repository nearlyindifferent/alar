import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = worker

/** Plain text from a dropped file. PDFs via pdf.js, everything else as text. */
export async function readFile(file: File): Promise<{ title: string; kind: 'pdf' | 'text'; text: string }> {
  const title = file.name.replace(/\.[^.]+$/, '')
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return { title, kind: 'text', text: await file.text() }
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent()
    pages.push(c.items.map((it) => ('str' in it ? it.str : '')).join(' '))
  }
  return { title, kind: 'pdf', text: pages.join('\n\n') }
}
