import { useEffect, useMemo, useState } from 'react'
import { makeQuizFromSource } from '../lib/blob'
import { setState, uid, useAlar } from '../lib/store'
import { Rich } from '../components/Rich'
import type { QuizQuestion } from '../lib/types'

const COUNT = 5
const HARD_SECONDS = 15

function pickQuestions(all: QuizQuestion[], hard: boolean) {
  const shuffled = [...all].sort(() => Math.random() - 0.5)
  return (hard ? [...shuffled.filter((q) => q.hard), ...shuffled.filter((q) => !q.hard)] : shuffled).slice(0, COUNT)
}

/** A short quiz for one subject (or one topic). Hard mode: harder questions first and a time limit. */
export function Quiz({ subjectId, topic, onClose }: { subjectId: string; topic?: string; onClose: () => void }) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const pool = useMemo(() => s.questions.filter((q) => q.subjectId === subjectId && (!topic || q.topic === topic)), [s.questions, subjectId, topic])
  const [hard, setHard] = useState(false)
  const [qs, setQs] = useState<QuizQuestion[] | null>(null)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(HARD_SECONDS)
  const [making, setMaking] = useState(false)
  const q = qs?.[i]
  const done = !!qs && i >= qs.length

  // Hard mode clock: running out counts as a wrong answer.
  useEffect(() => {
    if (!hard || !q || picked !== null) return
    if (left <= 0) { setPicked(-1); return }
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [hard, q, picked, left])

  useEffect(() => {
    if (!done || !qs) return
    setState((st) => ({ ...st, attempts: [...st.attempts, { id: uid(), subjectId, topic: topic ?? 'Mixed', score, total: qs.length, hard, at: Date.now() }] }))
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (k: number) => { if (picked === null) { setPicked(k); if (k === q!.answer) setScore(score + 1) } }
  const next = () => { setI(i + 1); setPicked(null); setLeft(HARD_SECONDS) }
  const make = async () => {
    const src = s.sources.find((x) => x.subjectId === subjectId && x.text.trim())
    if (!src) return
    setMaking(true)
    await makeQuizFromSource(src.id)
    setMaking(false)
  }

  return (
    <div className="quiz">
      <button className="quiz-x" onClick={onClose}>Back to {sub?.name ?? 'subject'}</button>
      {!qs ? (
        <div className="quiz-card">
          <div className="note-sub">{sub?.name}</div>
          <h1>Quiz{topic ? `: ${topic}` : ''}</h1>
          {pool.length ? (
            <>
              <p className="quiz-why">{Math.min(COUNT, pool.length)} questions from your notes.</p>
              <label className="quiz-hard"><input type="checkbox" checked={hard} onChange={(e) => setHard(e.target.checked)} /> Hard mode: harder questions, {HARD_SECONDS} seconds each</label>
              <button className="cap blue onb-go" onClick={() => setQs(pickQuestions(pool, hard))}>Begin</button>
            </>
          ) : (
            <>
              <p className="quiz-why">No questions for this subject yet.</p>
              <button className="cap blue onb-go" disabled={making || !s.sources.some((x) => x.subjectId === subjectId && x.text.trim())} onClick={make}>
                {making ? 'Making questions...' : 'Make a quiz from my notes'}
              </button>
            </>
          )}
        </div>
      ) : done ? (
        <div className="quiz-card">
          <h1>{score} out of {qs.length}</h1>
          <p className="quiz-why">{score === qs.length ? 'All correct.' : score >= qs.length / 2 ? 'Good. Go over the ones you missed.' : 'This topic needs another look. Ask Blob to explain the ones you missed.'}</p>
          <button className="cap blue onb-go" onClick={onClose}>Done</button>
        </div>
      ) : q && (
        <div className="quiz-card">
          <div className="quiz-top">
            <span>Question {i + 1} of {qs.length}</span>
            {hard && picked === null && <span className="quiz-clock">{left}s</span>}
          </div>
          <h2><Rich text={q.q} /></h2>
          <div className="quiz-opts">
            {q.options.map((o, k) => (
              <button key={k} className={`quiz-opt ${picked === null ? '' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim'}`} onClick={() => choose(k)} disabled={picked !== null}>
                <Rich text={o} />
              </button>
            ))}
          </div>
          {picked !== null && (
            <>
              <p className="quiz-why">{picked === -1 ? 'Time is up. ' : picked === q.answer ? 'Correct. ' : 'Not quite. '}<Rich text={q.why} /></p>
              <button className="cap blue onb-go" onClick={next}>{i + 1 < qs.length ? 'Next' : 'See score'}</button>
            </>
          )}
          <div className="quiz-origin">{q.origin === 'checked' ? 'Question checked by our team.' : 'Made by AI from your notes. It can make mistakes.'}</div>
        </div>
      )}
    </div>
  )
}
