import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LIBRARY, libraryPdf } from '../src/lib/library.ts'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/Areeb/animation/node_modules/playwright-core')

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const PUBLIC_DIR = resolve(ROOT, 'public')

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Render the body lines of a section (everything after the heading line).
 * Preserves every word and symbol of the source text verbatim.
 */
function renderSectionBody(lines, isWorkedExample) {
  const out = []
  let listType = null // 'ul' | 'ol' | null
  let hasOpenLi = false
  let hasOpenSubUl = false

  const closeLists = () => {
    if (hasOpenSubUl) {
      out.push('</ul>')
      hasOpenSubUl = false
    }
    if (hasOpenLi) {
      out.push('</li>')
      hasOpenLi = false
    }
    if (listType) {
      out.push(`</${listType}>`)
      listType = null
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const subBulletMatch = line.match(/^\s{2,}-\s+(.*)$/)
    const bulletMatch = !subBulletMatch && line.match(/^-\s+(.*)$/)
    const orderedMatch = !subBulletMatch && !bulletMatch && line.match(/^\d+\.\s+(.*)$/)

    if (subBulletMatch) {
      if (listType !== 'ul' || !hasOpenLi) {
        closeLists()
        out.push('<ul>')
        listType = 'ul'
        out.push(`<li>${escapeHtml(subBulletMatch[1])}`)
        hasOpenLi = true
      } else {
        if (!hasOpenSubUl) {
          out.push('<ul>')
          hasOpenSubUl = true
        }
        out.push(`<li>${escapeHtml(subBulletMatch[1])}</li>`)
      }
      continue
    }

    if (bulletMatch) {
      if (listType !== 'ul') {
        closeLists()
        out.push('<ul>')
        listType = 'ul'
      } else {
        if (hasOpenSubUl) {
          out.push('</ul>')
          hasOpenSubUl = false
        }
        if (hasOpenLi) {
          out.push('</li>')
          hasOpenLi = false
        }
      }
      out.push(`<li>${escapeHtml(bulletMatch[1])}`)
      hasOpenLi = true
      continue
    }

    if (orderedMatch) {
      if (listType !== 'ol') {
        closeLists()
        out.push('<ol>')
        listType = 'ol'
      } else if (hasOpenLi) {
        out.push('</li>')
        hasOpenLi = false
      }
      out.push(`<li>${escapeHtml(orderedMatch[1])}`)
      hasOpenLi = true
      continue
    }

    // Plain paragraph / step / equation line
    closeLists()
    if (isWorkedExample) {
      if (i === 0) {
        out.push(`<p class="example-prompt">${escapeHtml(line)}</p>`)
      } else if (/^(Step\s+\d+:|\([a-z]\)\s)/.test(line)) {
        out.push(`<p class="example-step">${escapeHtml(line)}</p>`)
      } else {
        out.push(`<p class="example-equation">${escapeHtml(line)}</p>`)
      }
    } else {
      out.push(`<p>${escapeHtml(line)}</p>`)
    }
  }

  closeLists()
  return out.join('\n')
}

function buildHtml(note) {
  const blocks = note.text.trim().split(/\r?\n\r?\n/)
  const intro = blocks[0] ?? ''
  const sectionsHtml = blocks.slice(1).map((block) => {
    const lines = block.split(/\r?\n/)
    const heading = lines[0].trim()
    const bodyLines = lines.slice(1)

    const lower = heading.toLowerCase()
    const isAnswers = lower === 'answers'
    const isPractice = lower === 'practice questions'
    const isWorkedExample = lower.startsWith('worked example')

    const classes = ['section']
    if (isAnswers) classes.push('answers-section')
    if (isPractice) classes.push('practice-section')
    if (isWorkedExample) classes.push('worked-example')

    const bodyHtml = renderSectionBody(bodyLines, isWorkedExample)
    return `<section class="${classes.join(' ')}">
      <h2>${escapeHtml(heading)}</h2>
      ${bodyHtml}
    </section>`
  }).join('\n')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(note.title)}</title>
<style>
  @page {
    size: A4;
  }

  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
    font-family: 'Segoe UI', 'Cambria Math', 'Segoe UI Symbol', sans-serif;
    font-size: 9.8pt;
    line-height: 1.5;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .doc-header {
    padding-bottom: 9pt;
    margin-bottom: 11pt;
    border-bottom: 1.25pt solid #000000;
  }

  .kicker {
    font-variant: small-caps;
    font-size: 9.5pt;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #111111;
    margin: 0 0 4pt 0;
  }

  h1 {
    font-size: 20pt;
    font-weight: 700;
    line-height: 1.18;
    letter-spacing: -0.015em;
    color: #000000;
    margin: 0;
  }

  .intro {
    font-size: 10.1pt;
    line-height: 1.55;
    margin: 0 0 13pt 0;
    color: #000000;
  }

  .section {
    margin-top: 13pt;
  }

  h2 {
    font-size: 11.2pt;
    font-weight: 700;
    line-height: 1.25;
    color: #000000;
    margin: 0 0 5pt 0;
    padding-bottom: 2.5pt;
    border-bottom: 0.5pt solid #bbbbbb;
    break-after: avoid;
    page-break-after: avoid;
  }

  p {
    margin: 0 0 4pt 0;
    orphans: 3;
    widows: 3;
  }

  ul, ol {
    margin: 4pt 0 0 0;
    padding-left: 16pt;
  }

  ol {
    padding-left: 18pt;
  }

  ul ul {
    margin: 3pt 0 2pt 0;
    padding-left: 15pt;
    list-style-type: circle;
  }

  li {
    margin-bottom: 3.5pt;
    line-height: 1.48;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  li:last-child {
    margin-bottom: 0;
  }

  .worked-example {
    border-left: 1.5pt solid #000000;
    padding-left: 10pt;
    margin-top: 13pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .worked-example h2 {
    border-bottom: none;
    padding-bottom: 0;
    margin-bottom: 4pt;
    font-size: 10.6pt;
  }

  .example-prompt {
    font-weight: 600;
    margin-bottom: 4.5pt;
  }

  .example-equation {
    margin: 2pt 0 4.5pt 10pt;
  }

  .example-step {
    margin: 0 0 3.2pt 10pt;
  }

  .example-step:last-child {
    margin-bottom: 0;
  }

  .worked-example .example-step + ul {
    margin: 2pt 0 3.5pt 12pt;
  }

  .practice-section li,
  .answers-section li {
    margin-bottom: 5.5pt;
  }

  .answers-section {
    break-before: page;
    page-break-before: always;
    margin-top: 0;
  }

  .answers-section h2 {
    font-size: 12.5pt;
    border-bottom: 1pt solid #000000;
    padding-bottom: 4pt;
    margin-bottom: 9pt;
  }
</style>
</head>
<body>
  <header class="doc-header">
    <div class="kicker">Alar sample notes &middot; ${escapeHtml(note.subject)}</div>
    <h1>${escapeHtml(note.title)}</h1>
  </header>
  <p class="intro">${escapeHtml(intro)}</p>
  ${sectionsHtml}
</body>
</html>`
}

function buildFooterTemplate(title) {
  return `<div style="width: 100%; padding: 0 20mm; box-sizing: border-box; font-family: 'Segoe UI', 'Cambria Math', 'Segoe UI Symbol', sans-serif; font-size: 8.2pt; color: #333333;">
    <div style="border-top: 0.5pt solid #bbbbbb; padding-top: 4pt; display: flex; justify-content: space-between; align-items: baseline; width: 100%;">
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 78%;">${escapeHtml(title)}</span>
      <span style="white-space: nowrap;">page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
    </div>
  </div>`
}

async function main() {
  const outDir = resolve(PUBLIC_DIR, 'library')
  mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    for (const note of LIBRARY) {
      const relPdf = libraryPdf(note).replace(/^\/+/, '')
      const pdfPath = resolve(PUBLIC_DIR, relPdf)
      mkdirSync(dirname(pdfPath), { recursive: true })

      const html = buildHtml(note)
      await page.setContent(html, { waitUntil: 'load' })
      await page.pdf({
        path: pdfPath,
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: buildFooterTemplate(note.title),
        margin: {
          top: '20mm',
          right: '20mm',
          bottom: '22mm',
          left: '20mm',
        },
      })
      console.log(`Wrote ${relPdf}`)
    }
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
