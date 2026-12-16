import { useSyncExternalStore } from 'react'
import { getState, setState, uid } from './store'
import { makePlan, topicScores } from './planner'
import { checkMaths } from './check'
import type { AppState, QuizQuestion } from './types'
import { cleanDrawing, svgDrawing, type Drawing } from './sketch'

// ---------- Blob's UI state (one character: chat + status + mood) ----------
export type Mood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy'
export interface Msg {
  id: string
  role: 'user' | 'assistant'
  content: string
  brain?: 'openrouter' | 'codex' | 'rules'
  subjectId?: string
}
interface BlobUI {
  open: boolean
  mood: Mood
  status: string // background work line, '' when idle
  msgs: Msg[]
}
let ui: BlobUI = { open: false, mood: 'idle', status: '', msgs: [] }
const subs = new Set<() => void>()
export function setBlob(p: Partial<BlobUI>) {
  ui = { ...ui, ...p }
  subs.forEach((f) => f())
}
export const useBlob = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => ui,
  )

// ---------- prompt ----------
const STYLE: Record<AppState['settings']['answerStyle'], string> = {
  socratic: 'Teach Socratically: do not give the final answer at first. Ask ONE short guiding question or give one hint. Only if the student says "show me" or asks for the full working, give the full step-by-step working.',
  concise: 'Be concise: answer directly in as few words as possible, then stop.',
  friendly: 'Be warm and encouraging, like a kind older student. Explain simply.',
  critique: 'Act as a strict examiner: point out mistakes and missing marks precisely, then say how to fix them.',
}

export function sourcesFor(s: AppState, subjectId?: string, chapter?: string) {
  return s.sources.filter((x) => (!subjectId || x.subjectId === subjectId) && (!chapter || x.chapter === chapter))
}

export function systemPrompt(s: AppState, subjectId?: string, chapter?: string) {
  const srcs = sourcesFor(s, subjectId, chapter).filter((x) => x.text.trim().length > 20).slice(0, 8) // empty boards are not sources
  const plan = makePlan(s, Date.now())
  const subj = s.subjects.find((x) => x.id === subjectId)
  return [
    `You are ${s.settings.blobName}, the study companion inside Alar, a study app for an O Level student.`,
    STYLE[s.settings.answerStyle],
    'Rules: keep replies under 120 words unless showing full working. Write maths in LaTeX between $ signs, e.g. $x^2+3x=10$. When showing working, put each step on its own line.',
    'When you use a fact from the SOURCES, cite it as [n] using the source number. If the sources do not cover it, say so briefly and answer from general knowledge.',
    'Never claim to be a doctor or give medical advice. No emoji.',
    subj ? `The student is in the subject: ${subj.name}${chapter ? `, ${chapter}. Only talk about ${chapter}; if asked about something else, say it is outside this chapter` : ''}.` : `Subjects: ${s.subjects.map((x) => x.name).join(', ')}.`,
    `Today's plan (made by rules, explain it if asked): ${plan.map((b) => `${b.title} (${b.reason})`).join('; ') || 'nothing urgent'}.`,
    'SOURCES:',
    ...srcs.map((x, i) => `[${i + 1}] ${x.title}\n${x.text.slice(0, 3000)}`),
  ].join('\n')
}

// ---------- calling the brain ----------
export class BrainDown extends Error {
  limit = false
}

async function callBrain(system: string, messages: { role: string; content: string }[], json = false, slow = false, image?: string) {
  const r = await fetch('/api/blob', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, messages, json, slow, image }),
  }).catch(() => null)
  if (!r || !r.ok) {
    const e = new BrainDown('brain unavailable')
    try {
      e.limit = !!(await r?.json())?.limit
    } catch { /* ignore */ }
    throw e
  }
  return (await r.json()) as { text: string; brain: 'openrouter' | 'codex' }
}

/** Write out everything in a scanned page or photo of notes as plain text. Throws BrainDown when offline. */
export async function readImage(image: string): Promise<string> {
  const r = await callBrain(
    'You read scanned pages and photos of school notes. Write out all the text exactly as it appears, in reading order, as plain text. Write maths in plain form like x^2 and sqrt(x). Describe any diagram in one short line in square brackets. Output only the text.',
    [{ role: 'user', content: 'Read this page.' }], false, true, image)
  return r.text.trim()
}

/** image: a PNG data URL of the student's drawing, so Blob can read it. */
export async function askBlob(text: string, subjectId?: string, chapter?: string, image?: string) {
  const s = getState()
  const user: Msg = { id: uid(), role: 'user', content: text, subjectId }
  setBlob({ open: true, msgs: [...ui.msgs, user], mood: 'thinking' })
  let reply: Msg
  try {
    const history = [...ui.msgs].slice(-10).map((m) => ({ role: m.role, content: m.content }))
    const r = await callBrain(systemPrompt(s, subjectId, chapter) + (image ? '\nThe student attached their drawing from this note. Read it (handwriting, diagrams, maths) and use it.' : ''), history, false, false, image)
    reply = { id: uid(), role: 'assistant', content: r.text, brain: r.brain, subjectId }
  } catch (e) {
    const note = e instanceof BrainDown && e.limit ? '\n\n(Live AI has hit its usage limit, so I am in offline mode for now. Try again later.)' : ''
    const earlier = ui.msgs.filter((m) => m.role === 'user').map((m) => m.content)
    reply = { id: uid(), role: 'assistant', content: rulesReply(text, s, subjectId, earlier, chapter) + note, brain: 'rules', subjectId }
  }
  setBlob({ msgs: [...ui.msgs, reply], mood: 'talking' })
  speak(reply.content)
  setTimeout(() => ui.mood === 'talking' && setBlob({ mood: 'idle' }), 2500)
}

// ---------- rules mode: reacts to the actual input, no AI service needed ----------
const words = (t: string) => t.toLowerCase().match(/[a-z0-9²]+/g) ?? []

const QUAD = /(-?\d*)x(?:\^2|²)([-+]\d*)x([-+]\d+)=0/i
const findQuad = (x: string) => x.replace(/\s/g, '').replace(/−/g, '-').match(QUAD)

export function rulesReply(input: string, s: AppState, subjectId?: string, earlier: string[] = [], chapter?: string): string {
  const t = input.toLowerCase()
  const wantsWorking = /show me|full working|answer|solve it/.test(t)
  const quad = findQuad(input) ?? (wantsWorking ? earlier.map(findQuad).reverse().find(Boolean) ?? null : null)
  if (/what should i|what do i|don.?t know how|where do i start|plan|study next|stuck on what/.test(t)) {
    const plan = makePlan(s, Date.now())
    if (!plan.length) return 'Nothing is urgent right now. A good move: take a 10-minute quiz on any subject to keep it fresh.'
    return `Here is your plan for the next ${s.settings.minutesToday} minutes:\n` + plan.map((b, i) => `${i + 1}. ${b.title} (${b.minutes} min). ${b.reason}`).join('\n') + '\nStart with number 1. You can do this.'
  }
  if (quad) {
    const a = quad[1] === '' ? 1 : quad[1] === '-' ? -1 : +quad[1]
    const b = quad[2] === '+' ? 1 : quad[2] === '-' ? -1 : +quad[2]
    const c = +quad[3]
    if (s.settings.answerStyle === 'socratic' && !wantsWorking)
      return `Let's find it together. ${a === 1 ? `What two numbers multiply to $${c}$ and add up to $${b}$?` : `Work out the discriminant first: what is $b^2 - 4ac$ here?`} Type "show me" if you want the full working.`
    const d = b * b - 4 * a * c
    if (d < 0) return `$b^2-4ac = ${d}$, which is negative, so there are no real solutions.`
    const r1 = (-b + Math.sqrt(d)) / (2 * a), r2 = (-b - Math.sqrt(d)) / (2 * a)
    const sq = (n: number) => (n < 0 ? `(${n})` : `${n}`)
    return `Use the quadratic formula with $a = ${a}$, $b = ${b}$, $c = ${c}$.\n$b^2 - 4ac = ${sq(b)}^2 - 4(${a})(${sq(c)}) = ${d}$\n$x = \\dfrac{${-b} \\pm \\sqrt{${d}}}{${2 * a}}$\n$x = ${+r1.toFixed(3)}$ or $x = ${+r2.toFixed(3)}$`
  }
  // find the best matching sentence in the student's own sources
  const srcs = sourcesFor(s, subjectId, chapter)
  const q = new Set(words(input).filter((w) => w.length > 2))
  let best = { score: 0, sentence: '', n: 0 }
  srcs.forEach((src, i) =>
    src.text.split(/(?<=[.!?])\s+|\n/).forEach((sentence) => {
      const score = words(sentence).filter((w) => q.has(w)).length
      if (score > best.score) best = { score, sentence: sentence.trim(), n: i + 1 }
    }),
  )
  if (best.score > 0) {
    const weak = topicScores(s).find((w) => w.pct < 0.7 && (!subjectId || w.subjectId === subjectId))
    return `From your notes [${best.n}]: "${best.sentence}"\n\nCan you explain that back to me in your own words?${weak ? ` Then try a quick quiz on ${weak.topic}.` : ''}`
  }
  return `I couldn't find that in your notes. Add a source for this topic and I'll answer from it, or ask "what should I study next?"`
}

// ---------- voice out (browser speech; Gemini TTS later) ----------
export function speak(text: string) {
  if (!getState().settings.voice || !('speechSynthesis' in window)) return
  const clean = text.replace(/\$[^$]*\$/g, ' the formula ').replace(/\[\d+\]/g, '')
  const u = new SpeechSynthesisUtterance(clean.slice(0, 600))
  u.rate = 1.05
  speechSynthesis.cancel()
  speechSynthesis.speak(u)
}

// ---------- "main course": background jobs ----------
export async function makeQuizFromSource(sourceId: string) {
  const s = getState()
  const src = s.sources.find((x) => x.id === sourceId)
  if (!src) return 0
  const subj = s.subjects.find((x) => x.id === src.subjectId)
  setBlob({ status: `Making a quiz from "${src.title}"`, mood: 'thinking' })
  let qs: QuizQuestion[] = []
  try {
    const r = await callBrain(
      'You write multiple-choice quiz questions for an O Level student, ONLY from the given notes. Reply with JSON: {"topic": string, "questions": [{"q": string, "options": [4 strings], "answer": index 0-3, "why": string}]}. Exactly 5 questions.',
      [{ role: 'user', content: `Subject: ${subj?.name}\nNotes:\n${src.text.slice(0, 6000)}` }],
      true,
      true,
    )
    qs = parseQuiz(r.text, src.subjectId)
    if (!qs.length) throw new Error('bad json')
  } catch {
    qs = clozeQuiz(src.text, src.subjectId, src.title)
  }
  setState((st) => ({ ...st, questions: [...st.questions, ...qs] }))
  setBlob({ status: '', mood: 'happy' })
  setTimeout(() => ui.mood === 'happy' && setBlob({ mood: 'idle' }), 2000)
  return qs.length
}

export function parseQuiz(text: string, subjectId: string): QuizQuestion[] {
  try {
    const j = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim())
    const topic = String(j.topic || 'Notes')
    return (j.questions || [])
      .filter((q: any) => typeof q.q === 'string' && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4)
      .map((q: any) => ({ id: uid(), subjectId, topic, q: q.q, options: q.options.map(String), answer: q.answer, why: String(q.why || ''), origin: 'ai' as const }))
  } catch {
    return []
  }
}

/** Offline fallback: fill-the-gap questions built from the student's own sentences. */
export function clozeQuiz(text: string, subjectId: string, title: string): QuizQuestion[] {
  const sentences = text.split(/(?<=[.!?])\s+|\n/).map((x) => x.trim()).filter((x) => x.split(' ').length >= 6)
  const vocab = [...new Set(words(text).filter((w) => w.length > 5))]
  const topic = title.split(/[—-]/)[0].trim() || 'Notes'
  const out: QuizQuestion[] = []
  for (const sent of sentences) {
    const key = words(sent).filter((w) => w.length > 5).sort((a, b) => b.length - a.length)[0]
    if (!key) continue
    const wrong = vocab.filter((w) => w !== key).sort(() => Math.random() - 0.5).slice(0, 3)
    if (wrong.length < 3) continue
    const options = [key, ...wrong].sort(() => Math.random() - 0.5)
    out.push({ id: uid(), subjectId, topic, q: 'Fill the gap: ' + sent.replace(new RegExp(key, 'i'), '_____'), options, answer: options.indexOf(key), why: sent, origin: 'ai' })
    if (out.length === 5) break
  }
  return out
}


// ---------- The board is the chat: Blob answers on the student's freeform board ----------
export interface Diagram { nodes: { id: string; label: string }[]; edges: { from: string; to: string; label?: string }[] }
export interface BoardReply { text: string; diagram?: Diagram; drawing?: Drawing; picture?: string; brain: 'openrouter' | 'codex' | 'rules' }

/** Keep only a well-formed, small diagram from whatever the model returned. */
export function cleanDiagram(d: unknown): Diagram | undefined {
  const x = d as Partial<Diagram> | null
  if (!x || !Array.isArray(x.nodes) || !x.nodes.length) return undefined
  const nodes = x.nodes.filter((n) => n && typeof n.id === 'string' && typeof n.label === 'string').slice(0, 8)
  const ids = new Set(nodes.map((n) => n.id))
  const edges = (Array.isArray(x.edges) ? x.edges : []).filter((e) => e && ids.has(e.from) && ids.has(e.to)).slice(0, 12)
  return nodes.length ? { nodes, edges } : undefined
}

/** Ask Blob on a board. board: the text already on the board (earlier questions and answers included), so the
 * board itself is the chat history. image: the drawing, or just the part the student selected. */
export async function askBoard(question: string, board: string, subjectId?: string, chapter?: string, image?: string): Promise<BoardReply> {
  const s = getState()
  const system = systemPrompt(s, subjectId, chapter) + `
You are answering on the student's freeform board (like a whiteboard), not in a chat window.
What is already on the board:
"""${board.slice(-3000)}"""
${image ? 'The image shows their drawing (or the part they selected). Read handwriting, sums and diagrams in it.' : ''}
Reply with ONLY a JSON object: {"text": string, "diagram": null or {"nodes": [{"id": string, "label": string}], "edges": [{"from": string, "to": string, "label": string}]}, "drawing": null or {"parts": [...]}, "svg": null or string, "picture": null or string}.
text: under 90 words, plain words, no markdown, no LaTeX (write x^2, sqrt(x), a/b). No [n] citation numbers on the board: say "your notes say" instead. Do not talk about sources being empty or missing; just teach.
diagram: you are a visual tutor, so draw one whenever the answer has steps, a process, a cycle, cause and effect, a comparison, a classification or parts of something (most explanations do). Use null only for a single fact, a yes/no, a greeting or one short sum. Nodes are short labels (under 5 words) in reading order; edges show the order or the link, with a 1 to 3 word label when it helps ("leads to", "needs", "then"). Even when you teach with a guiding question instead of the full answer, still draw the diagram: it is the hint. At most 6 nodes. The text then explains the diagram in words; do not repeat every label.
drawing: you can also draw by hand, like a teacher with a pen. Draw when the student asks you to draw, sketch, plot or show something, or when a sketch explains it better than boxes: a graph (y = x^2, a speed-time graph), geometry (a triangle with its angles, a circle with its radius), a number line, a fraction bar. For real things use svg instead.
The drawing lives in a 100 by 100 box, x to the right, y DOWN (y = 0 is the top). Parts:
{"kind": "line", "points": [[x,y], ...], "closed": bool} straight segments; {"kind": "curve", "points": [...], "closed": bool} a smooth curve through the points (use 8 to 30 points for a graph);
{"kind": "circle", "x", "y", "r", "ry" optional for an oval}; {"kind": "rect", "x", "y", "w", "h"}; {"kind": "arrow", "points": [[x,y],[x,y]]}; {"kind": "text", "x", "y", "text"} a short label (under 4 words) placed beside what it names.
Every part may have "color": "blue" (default), "black", "red", "green", "orange" or "purple". At most 30 parts. For a graph: draw the axes as arrows, label them, plot the curve from real computed values scaled into the box, and mark key points with a small circle and a label.
svg: to draw a labelled real thing (a plant or animal cell, a leaf, a flower, the heart, the eye, an atom, a circuit, lab apparatus, the water cycle), write it as SVG and it is drawn by hand on the board. <svg viewBox="0 0 100 100"> using only path, circle, ellipse, rect, line, polyline, polygon and text. Keep it short: wrap everything in <g fill="none" stroke-width="0.6" font-size="4"> so shapes need no repeated attributes, and give each shape only a stroke colour from #1d3fe0, #1e1e1e, #e03131, #2f9e44, #f08c00 or #7048e8 (green for chloroplasts, red for blood, and so on). Draw the real shapes, not boxes: a rounded cell wall, bean-shaped chloroplasts with lines inside, a curved vacuole. Keep the object in the middle (x 25 to 75) and put the labels outside it, on the left (text-anchor="end", x about 22) and right (x about 78), each with a thin straight line to the part it names. Absolute path commands, at most 35 shapes. Give only one of diagram, drawing or svg.
picture: a real illustration is made from your description and placed next to your answer. Always ask for one (do not leave it null) when the topic is something you could see in real life, even in Socratic mode: living things and their parts (a plant cell, the heart, a flower), places and landforms (a volcano, a river delta), lab apparatus and experiments, materials, machines, historical scenes. Also when the student asks for a picture or image. Never for maths, graphs or flowcharts (draw those). Describe it in one sentence, naming the few parts to label, e.g. "A cross-section of a leaf with the chloroplasts, stomata and veins labelled". At most one picture, and it can come with a diagram or drawing.`
  try {
    const r = await callBrain(system, [{ role: 'user', content: question }], true, false, image)
    try {
      const j = JSON.parse(r.text.replace(/^```(?:json)?|```$/g, '').trim())
      if (typeof j.text === 'string') {
        const drawing = (typeof j.svg === 'string' ? svgDrawing(j.svg) : undefined) ?? cleanDrawing(j.drawing)
        const picture = typeof j.picture === 'string' && j.picture.trim() ? j.picture.trim().slice(0, 300) : undefined
        return { text: j.text, ...(drawing ? { drawing } : { diagram: cleanDiagram(j.diagram) }), ...(picture ? { picture } : {}), brain: r.brain }
      }
    } catch {
      // Not JSON, or cut off part way: keep just the words if they are there.
      const m = r.text.match(/"text"\s*:\s*"((?:[^"\\]|\\.)*)"/)
      if (m) return { text: JSON.parse('"' + m[1] + '"'), brain: r.brain }
    }
    return { text: r.text, brain: r.brain }
  } catch {
    return { text: boardRules(question, board, s, subjectId, chapter), brain: 'rules' }
  }
}

/** Offline answers on a board. They work from what is on the board, so they respond to the student's own work. */
export function boardRules(question: string, board: string, s: AppState, subjectId?: string, chapter?: string): string {
  // Blocks are separated by a blank line. Drop the You/Blob talk, and rejoin lines the board wrapped mid-sentence.
  const notes = board.split(/\n{2,}/).filter((b) => !/^\s*(You|Blob):/.test(b)).join('\n')
    .replace(/([^\n.!?:])\n(?=[a-z(×=+^-])/g, '$1 ')
    .split('\n').filter((l) => l.trim() && !/^(You|Blob):/.test(l)).join('\n')
  const sentences = notes.split(/(?<=[.!?])\s+|\n/).map((x) => x.trim()).filter((x) => x.split(' ').length >= 4)
  const q = question.toLowerCase()
  if (/explain (this|the) board|summar/.test(q)) {
    if (!sentences.length) return 'Your board is empty so far. Write or draw something, then ask me again.'
    return 'Here is your board in short:\n' + sentences.slice(0, 5).map((x, i) => `${i + 1}. ${x}`).join('\n') + '\nWhich part do you want me to go deeper on?'
  }
  const quiz = clozeQuiz(notes, subjectId ?? '', 'Board')[0]
  if (/quiz me|test me/.test(q)) {
    if (!quiz) return 'Write a few full sentences on the board first, and I will quiz you on them.'
    return `Quick question: ${quiz.q}\n` + quiz.options.map((o, i) => `${'ABCD'[i]}) ${o}`).join('   ') + '\nWrite your answer, then type "answer" to see if you were right.'
  }
  if (/^\s*(answer|show answer|reveal)\s*$/.test(q) && quiz && board.includes('Quick question:')) {
    return `The answer is ${'ABCD'[quiz.answer]}) ${quiz.options[quiz.answer]}. ${quiz.why}`
  }
  if (/check (my|the) working|check my (maths|math|sums)/.test(q)) {
    const found = checkMaths('', notes)
    if (!found.length) return 'I could not find sums with numbers to check. Write them like 3 × 4 = 12, one per line.'
    return 'I checked each sum with a calculator:\n' + found.join('\n')
  }
  const earlier = board.split('\n').filter((l) => l.startsWith('You: ')).map((l) => l.slice(5))
  return rulesReply(question, { ...s, sources: [...s.sources, { id: 'board', subjectId: subjectId ?? '', title: 'This board', kind: 'text', text: notes, addedAt: 0, chapter }] }, subjectId, earlier, chapter)
}

/** A picture for an explanation, made by the brain's image model. Null when pictures are off, failed, or the daily cap is reached. */
export async function makePicture(prompt: string): Promise<string | null> {
  const r = await fetch('/api/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) }).catch(() => null)
  if (!r?.ok) return null
  return ((await r.json()) as { image?: string }).image ?? null
}
