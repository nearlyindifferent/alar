import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { holdPosition, move, still } from '../anim/startMotion'
import { pickChoice, revealBlocks, spring, startChoices } from '../anim/pageMotion'
import { filterSuggestionItems, type BlockNoteEditor } from '@blocknote/core'
import { getDefaultReactSlashMenuItems, SuggestionMenuController, useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/ariakit'
import '@blocknote/ariakit/style.css'
import '../styles/notePage.css'
import { askPage } from '../lib/blob'
import { jpeg, pageText } from '../lib/page'
import { useAlar } from '../lib/store'
import { updateNote } from '../lib/subjects'
import { ArrowUp } from '../components/icons'
import { useCloseOnOutside } from '../components/AtMenu'
import type { Source } from '../lib/types'

// The / menu keeps what a study page needs: text, headings, lists, checklists, toggles, quotes and pictures.
const HIDDEN = new Set(['audio', 'code_block', 'divider', 'emoji', 'file', 'table', 'video', 'page_break'])
const dataUrl = (f: File) => new Promise<string>((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = fail; r.readAsDataURL(f) })
const isEmpty = (e: BlockNoteEditor) => e.document.length === 1 && e.document[0].type === 'paragraph' && !(e.document[0].content as unknown[]).length

function PageWriter({ busy }: { busy: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [leaving, setLeaving] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (still()) return setLeaving(false)
    const frames = [{ opacity: 0, transform: 'translateY(10px) scale(.65)' }, { opacity: 1, transform: 'none' }]
    const a = move(el, busy ? frames : frames.reverse(), busy ? 310 : 185, 0, spring, 'both')
    if (busy) setLeaving(true)
    else a.onfinish = () => setLeaving(false)
    return () => a.cancel()
  }, [busy])
  return busy || leaving ? <span ref={ref} className="page-writer" aria-hidden><LiquidBlob compact mood="thinking" size={40} /></span> : null
}

/** A notes page: a clean document (title, then blocks; / opens the block menu). Blob writes into it from the bar at the
 * bottom. Saves itself: the blocks as JSON, and the same as Markdown in text for Learn, search and Blob. */
export default function NotePage({ note, subjectName }: { note: Source; subjectName: string }) {
  const blobName = useAlar((s) => s.settings.blobName) || 'Blob'
  const dark = useAlar((s) => !!s.settings.dark)
  const editor = useCreateBlockNote({
    initialContent: note.blocks ? JSON.parse(note.blocks) : undefined,
    uploadFile: async (f) => jpeg(await dataUrl(f)), // pictures are kept in the page, made small enough for the browser's storage
  }) as unknown as BlockNoteEditor
  const saved = useRef(note.blocks)
  const scroll = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const save = () => {
    clearTimeout(timer.current)
    timer.current = 0
    const blocks = JSON.stringify(editor.document)
    if (blocks === saved.current) return
    saved.current = blocks
    updateNote(note.id, { blocks, text: pageText(editor.blocksToMarkdownLossy(editor.document)) })
  }
  const [empty, setEmpty] = useState(() => isEmpty(editor))
  const changed = () => {
    setEmpty(isEmpty(editor))
    clearTimeout(timer.current)
    timer.current = window.setTimeout(save, 400)
  }
  useEffect(() => () => { if (timer.current) save() }, []) // eslint-disable-line react-hooks/exhaustive-deps -- leaving the page keeps the last words
  // A board sent something here while the page is open: show it.
  useEffect(() => {
    if (!note.blocks || note.blocks === saved.current) return
    saved.current = note.blocks
    editor.replaceBlocks(editor.document, JSON.parse(note.blocks))
  }, [note.blocks, editor])

  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)
  const closePick = useCallback(() => setPicking(false), [])
  useCloseOnOutside(picking, closePick, '.plus-pick')
  const ask = async (question: string) => {
    if (!question.trim() || busy) return
    setQ(''); setPicking(false); setBusy(true); setError('')
    const md = await askPage(question.trim(), pageText(editor.blocksToMarkdownLossy(editor.document)), note.subjectId, note.chapter)
    setBusy(false)
    if (!md) return setError(`${blobName} could not be reached. Try again in a moment.`)
    try {
      const blocks = editor.tryParseMarkdownToBlocks(md)
      const added = isEmpty(editor) ? editor.replaceBlocks(editor.document, blocks).insertedBlocks
        : editor.insertBlocks(blocks, editor.document[editor.document.length - 1], 'after')
      if (scroll.current) revealBlocks(scroll.current, new Set(added.map(b => b.id)))
    } catch {
      setError(`${blobName}'s notes could not be added. Try again.`)
    }
  }

  const named = !/^(untitled page|notes)$/i.test(note.title.trim()) && note.title.trim()
  const topic = note.chapter ?? subjectName
  const starts = [
    [`Ask ${blobName} to write notes`, `Write clear study notes on ${named || topic} in ${subjectName}.`],
    [note.chapter ? 'Summary of this chapter' : 'Summary of this subject', `Summarise ${topic} in ${subjectName}: the big ideas as short bullets.`],
    ['Key terms', `List the key terms in ${topic} (${subjectName}), each with a one-line meaning.`],
    ['Practice questions', `Write 5 practice questions on ${topic} in ${subjectName}, with short answers in their own section at the end.`],
  ]

  return (
    <div className="page">
      <div ref={scroll} className="page-scroll">
        <div className="page-col">
          <BlockNoteView editor={editor} theme={dark ? 'dark' : 'light'} onChange={changed} slashMenu={false} emojiPicker={false}>
            <SuggestionMenuController triggerCharacter="/"
              getItems={async (query) => filterSuggestionItems(getDefaultReactSlashMenuItems(editor).filter((i) => !HIDDEN.has((i as { key?: string }).key ?? "")), query)} />
          </BlockNoteView>
          {empty && !busy && (
            <div ref={startChoices} onPointerDownCapture={holdPosition} className="page-starts" aria-label="Start with">
              {starts.map(([label, prompt]) => <button key={label} type="button" className="page-start" onClick={e => { pickChoice(e.currentTarget); void ask(prompt) }}>{label}</button>)}
            </div>
          )}
        </div>
      </div>
      <div className="page-ask">
        <PageWriter busy={busy} />
        <form className="composer" onSubmit={(e) => { e.preventDefault(); void ask(q) }}>
          <span className="focus-pick plus-pick">
            <button type="button" className={`board-voice ${picking ? 'on' : ''}`} onClick={() => setPicking(!picking)} aria-expanded={picking} aria-label="More" title={`Ask ${blobName} to write`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
            </button>
            {picking && (
              <span className="plus-menu" role="menu">
                <small>{blobName} writes on this page</small>
                {starts.map(([label, prompt]) => <button key={label} type="button" role="menuitem" className="plus-toggle" onClick={() => void ask(prompt)}>{label}</button>)}
              </span>
            )}
          </span>
          <input value={q} onChange={(e) => setQ(e.target.value)} disabled={busy} aria-label={`Ask ${blobName}`}
            placeholder={busy ? `${blobName} is writing...` : `Ask ${blobName} to write on this page`} />
          <button className="round-send" disabled={!q.trim() || busy} aria-label="Send"><ArrowUp /></button>
        </form>
        {error && <div className="warn" role="status">{error}</div>}
      </div>
    </div>
  )
}
