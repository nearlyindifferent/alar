// Test helpers: wrap the real functions with the sample state (no browser storage needed).
import { parseTask as pt, predict, grade } from './actions'
import { clozeQuiz } from './blob'
import { sampleState } from './sample'

export const parseTask = (text: string, now: Date) => pt(text, sampleState(now.getTime()), now)
export { predict, grade }
export const clozeTest = () => {
  const s = sampleState(Date.now())
  const src = s.sources.find((x) => x.subjectId === 'phy')!
  return clozeQuiz(src.text, 'phy', src.title)
}
