import katex from 'katex'
import { Fragment } from 'react'
import { getState } from '../lib/store'
import { sourcesFor } from '../lib/blob'
import { go } from '../lib/nav'

function tex(src: string, key: string | number) {
  try {
    return <span key={key} dangerouslySetInnerHTML={{ __html: katex.renderToString(src, { throwOnError: false }) }} />
  } catch {
    return <code key={key}>{src}</code>
  }
}

/** Open the cited source and highlight the sentence that best matches the answer. */
export function openCitation(n: number, subjectId: string | undefined, around: string) {
  const src = sourcesFor(getState(), subjectId)[n - 1]
  if (!src) return
  const ws = new Set(around.toLowerCase().match(/[a-z]{4,}/g) ?? [])
  let best = ''
  let score = -1
  for (const s of src.text.split(/(?<=[.!?])\s+|\n/)) {
    const sc = (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => ws.has(w)).length
    if (sc > score) [best, score] = [s.trim(), sc]
  }
  go({ screen: 'subject', subjectId: src.subjectId, sourceId: src.id, highlight: best })
}

/** One line: $latex$, [n] citations, **bold**. */
function Line({ text, subjectId }: { text: string; subjectId?: string }) {
  const parts = text.split(/(\$[^$]+\$|\[\d+\]|\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) => {
        if (/^\$[^$]+\$$/.test(p)) return tex(p.slice(1, -1), i)
        const c = p.match(/^\[(\d+)\]$/)
        if (c)
          return (
            <button key={i} className="cite" title="Open this source" onClick={() => openCitation(+c[1], subjectId, text)}>
              {c[1]}
            </button>
          )
        if (/^\*\*.+\*\*$/.test(p)) return <b key={i}>{p.slice(2, -2)}</b>
        return <Fragment key={i}>{p}</Fragment>
      })}
    </>
  )
}

/** Answers with 2+ maths lines are "written out" on lined paper, line by line, in handwriting. */
export function Rich({ text, subjectId }: { text: string; subjectId?: string }) {
  const lines = text.split('\n')
  const mathy = lines.filter((l) => /\$[^$]+\$/.test(l)).length >= 2
  if (mathy)
    return (
      <div className="working">
        {lines.map((l, i) => (
          <div className="ln" key={i} style={{ animationDelay: `${i * 0.45}s` }}>
            <Line text={l} subjectId={subjectId} />
          </div>
        ))}
      </div>
    )
  return (
    <div>
      {lines.map((l, i) => (
        <div key={i} style={{ minHeight: l ? undefined : 10 }}>
          <Line text={l} subjectId={subjectId} />
        </div>
      ))}
    </div>
  )
}
