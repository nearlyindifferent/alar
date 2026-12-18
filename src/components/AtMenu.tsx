import { useEffect } from 'react'
import { holdPosition } from '../anim/startMotion'
import { useAskPopup } from '../anim/askPopup'

/** Typing @ in an ask bar opens a short menu of things Blob can do. Picking one fills the bar (or, for Learn, opens Learn). */
export const AT_ITEMS = [
  { id: 'learn', label: 'Learn', hint: 'Levels and quizzes from your notes, in a new tab', fill: '' },
  { id: 'quiz', label: 'Quiz', hint: 'Questions on this, marked by Blob', fill: 'Quiz me on ' },
  { id: 'flashcards', label: 'Flashcards', hint: 'Cards to flip and learn', fill: 'Make flashcards on ' },
  { id: 'diagram', label: 'Diagram', hint: 'A drawing that shows how it works', fill: 'Draw a diagram of ' },
  { id: 'mindmap', label: 'Mind map', hint: 'The big idea and its branches', fill: 'Make a mind map of ' },
  { id: 'check', label: 'Check my working', hint: 'Blob reads your writing and checks it', fill: 'Check my working' },
  { id: 'explain', label: 'Explain', hint: 'Step by step, in simple words', fill: 'Explain ' },
] as const

const AT = /(^|\s)@(\w*)$/

/** The items matching what follows the last @, or null when the bar is not asking for the menu. */
export function atMatches(text: string) {
  const m = text.match(AT)
  if (!m) return null
  const q = m[2].toLowerCase()
  return AT_ITEMS.filter((i) => i.label.toLowerCase().replace(/\s/g, '').startsWith(q))
}

/** Replace the "@word" at the end of the text with the item's opening words. */
export function applyAt(text: string, fill: string) {
  return text.replace(AT, (_, space: string) => space + fill)
}

export function AtMenu({ text, onPick }: { text: string; onPick: (item: (typeof AT_ITEMS)[number]) => void }) {
  const items = atMatches(text)
  const menu = useAskPopup<HTMLSpanElement>(!!items?.length)
  if (!items?.length) return null
  return (
    <span onPointerDownCapture={holdPosition} ref={menu} className="plus-menu at-menu" role="menu" aria-label="Ask Blob to">
      {AT_ITEMS.map((i) => (
        <span className="at-option" key={i.id} inert={!items.includes(i)}>
          <span>
            <button type="button" role="menuitem" className="at-item" onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(i)}>
              <b>@{i.label}</b><span>{i.hint}</span>
            </button>
          </span>
        </span>
      ))}
    </span>
  )
}

/** Learn opens in the subject's workspace as its own tab; boards and the start page ask for it with this event. */
export const openLearnTab = () => window.dispatchEvent(new CustomEvent('alar:learn'))

export type AtItem = (typeof AT_ITEMS)[number]
/** What is sent: the chosen action's opening words plus what the student typed after the tag. */
export const atPrompt = (item: AtItem | null, text: string) => (item ? (item.fill + text).trim() || item.label : text.trim())

/** The chosen @ action sits at the start of the ask bar as a bold tag in Blob's colour; × or Backspace removes it. */
export function AtToken({ item, onRemove }: { item: AtItem; onRemove: () => void }) {
  return (
    <span className="at-token">@{item.label}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onRemove} aria-label={`Remove ${item.label}`}>×</button>
    </span>
  )
}

/** A small menu closes on Escape or a tap anywhere outside it (selector: the menu and its button). */
export function useCloseOnOutside(open: boolean, close: () => void, selector: string) {
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const down = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest(selector)) close() }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', down, true)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', down, true) }
  }, [open, close, selector])
}
