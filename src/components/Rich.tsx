import { Fragment, useEffect, useState } from 'react'
import { getState } from '../lib/store'
import { sourcesFor } from '../lib/blob'

// katex is big, so it loads beside the app instead of inside it; maths shows as plain text for that moment.
let katex: typeof import('katex').default | null = null
const katexReady = import('katex').then((m) => { katex = m.default })

function tex(src: string, key: string | number) {
  if (!katex) return <code key={key}>{src}</code>
  try {
    return <span key={key} dangerouslySetInnerHTML={{ __html: katex.renderToString(src, { throwOnError: false }) }} />
  } catch {
    return <code key={key}>{src}</code>
  }
}

/** Open the cited source as a tab. */
export function openCitation(n: number, subjectId: string | undefined) {
  const src = sourcesFor(getState(), subjectId).filter((x) => x.text.trim().length > 20)[n - 1] // numbered like the prompt: empty boards are skipped
  if (!src) return
  window.dispatchEvent(new CustomEvent('alar:open', { detail: src.id })) // Home opens the source as a tab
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
            <button key={i} className="cite" title="Open this source" onClick={() => openCitation(+c[1], subjectId)}>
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
export function Rich({ text, subjectId, inline }: { text: string; subjectId?: string; inline?: boolean }) {
  const [, loaded] = useState(!!katex)
  useEffect(() => { if (!katex) void katexReady.then(() => loaded(true)) }, [])
  if (inline) return <Line text={text} subjectId={subjectId} />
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
