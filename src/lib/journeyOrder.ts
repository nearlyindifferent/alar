import type { QuizQuestion, Source } from './types'

export type OrderQuestion = Pick<QuizQuestion, 'id' | 'topic' | 'subjectId' | 'q' | 'why' | 'hard'> & {
  origin: 'notes'
  steps: string[]
}

export type JourneyQuestion = QuizQuestion | OrderQuestion

// Items keep their original index as a stable identity while the student moves them.
export function checkOrder(order: number[]) {
  return order.length === 4 && order.every((item, slot) => item === slot)
}

export function shuffledOrder() {
  const order = [0, 1, 2, 3]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (checkOrder(order)) order.push(order.shift()!)
  return order
}

export function orderQuestions(source: Source): OrderQuestion[] {
  const questions: OrderQuestion[] = []
  const seen = new Set<string>()
  function add(prompt: string, items: string[]) {
    const steps = items.slice(0, 4).map(s => s.trim().replace(/[.,;:]+$/, '').trim())
    // A step needs a real word; calculations and half-bracketed fragments are not steps.
    if (steps.length !== 4 || steps.some(s => !/\p{L}{3}/u.test(s) || s.length > 115 || /[?=÷]|\[\d+\]|_{3}/.test(s)
      || (s.match(/\(/g) ?? []).length !== (s.match(/\)/g) ?? []).length)) return
    const keys = steps.map(s => s.toLowerCase())
    const key = keys.join('\n')
    if (new Set(keys).size !== 4 || seen.has(key)) return
    seen.add(key)
    questions.push({
      id: 'order-' + source.id + '-' + questions.length, origin: 'notes', subjectId: source.subjectId,
      topic: source.title, q: prompt, steps, why: steps.join(' → ') + '.',
    })
  }

  // Only use named processes when the note actually teaches the four stages.
  const text = source.text
  const context = source.title + '\n' + text
  const water = ['Evaporation', 'Condensation', 'Precipitation', 'Collection']
  if (/\bwater cycle\b/i.test(context) && water.every(step => text.toLowerCase().includes(step.toLowerCase()))) {
    add('Trace the water cycle starting with water leaving the surface.', water)
  }
  if (/\bdigest(?:ion|ive)\b/i.test(context)) {
    const tract = ['Mouth', 'Oesophagus', 'Stomach', 'Duodenum', 'Ileum', 'Large intestine']
    if (/\besophagus\b/i.test(text)) tract[1] = 'Esophagus'
    if (!/\b(duodenum|ileum)\b/i.test(text)) tract.splice(3, 2, 'Small intestine')
    add('Trace the path of food during digestion.', tract.filter(name => new RegExp('\\b' + name + '\\b', 'i').test(text)))
  }

  const prompt = 'Follow the steps in ' + source.title + '.'
  const lines = text.split(/\r?\n/).map(line => line.trim().replace(/^[-•]\s+/, ''))
  let numbered: string[] = []
  let heading = ''
  for (const line of lines) {
    const match = /^(?:step\s+)?(\d+)[.):\-]\s+(.+)$/i.exec(line)
    if (!match && line) heading = line
    if (!match || Number(match[1]) !== numbered.length + 1) numbered = []
    // Practice questions, answers and lists of facts are numbered too, but are not steps.
    if (match && Number(match[1]) === numbered.length + 1 && !/answer|question|practice|theorem|rule|law|fact|definition/i.test(heading)) {
      numbered.push(match[2])
      if (numbered.length === 4) add(prompt, numbered)
    }
    // Keep separate reactions and unrelated facts out of arrow chains.
    for (const clause of line.split(/;|(?<=[.!?])\s+(?=[A-Z])/)) {
      if (!/^(?:\d+[.)]|step \d)/i.test(clause.trim()) && /→|->/.test(clause)) {
        add(prompt, clause.slice(clause.lastIndexOf(':') + 1).split(/→|->/))
      }
    }
  }

  for (const paragraph of text.split(/\n\s*\n/)) {
    const sequence = paragraph.match(/\bfirst[,:]?\s+(.+?)(?:[,;]?\s+and)?[,;]?\s+finally[,:]?\s+([^.!?\n]+)/is)
    if (!sequence) continue
    const before = sequence[1].split(/(?:[,.;]\s*|\s+)(?:and\s+)?(?:then|next|after that)[,:]?\s+/i)
    if (before.length === 3) add(prompt, [...before, sequence[2]])
  }
  return questions
}
