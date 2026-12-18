import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { useJourneyMotion } from '../anim/journeyMotion'
import { LearnCompanion } from '../anim/learnCompanion'
import { useLearnCompanion } from '../anim/learnMotion'
import { reduced } from '../anim/motion'
import '../anim/learn.css'
import '../styles/lesson.css'
import { AnswerFeedback, BlankSentence, GettingStarted, ReadingCard } from './JourneyLesson'
import { OrderSteps } from './OrderSteps'
import { Rich } from '../components/Rich'
import { ArrowRight, Check } from '../components/icons'
import {
  ALL_NOTES_LABEL,
  answerXp,
  blankParts,
  buildJourneyLevels,
  buildWarmUp,
  chapterSources,
  currentLevelIndex,
  DEFAULT_RATING,
  formatDelta,
  getJourney,
  HARD_QUESTION_SECONDS,
  HARD_XP_MULTIPLIER,
  hardModeXp,
  LEVEL_COUNT,
  levelXpLimit,
  PASS_SCORE,
  playJourneySound,
  questionTimerState,
  recordLevelFinish,
  resetChapterJourney,
  saveUnitStart,
  startsHard,
  STARTING_HEARTS,
  totalStars,
  type LevelFinishResult,
} from '../lib/journey'
import { useAlar } from '../lib/store'
import { play, type VoiceLine } from '../lib/sound'

// Blob cheers in its ElevenLabs voice: fixed lines recorded once (public/sounds/voice), a beat after the game sound.
const CHEERS = { 3: 'stars-3', 2: 'stars-2', 1: 'stars-1', 0: 'stars-0' } as const
const cheer = (line: VoiceLine, delay = 0) => window.setTimeout(() => play(`voice/${line}`, 0.9), delay)

type Props = {
  subjectId: string
  chapter?: string
  onClose: () => void
}

type View = 'start' | 'warm-up' | 'path' | 'read' | 'play' | 'level-done' | 'destination'
type Picked = number | 'right' | 'wrong'

const warmUpLines = {
  exam: "Let's practise for your exam.",
  homework: "Let's get ready for your homework.",
  learning: "Let's see what you already know.",
  other: "Let's try a few together.",
}

function StarIcon({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg
      className={`journey-star ${filled ? 'on' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2z" />
    </svg>
  )
}

function HeartIcon({ alive }: { alive: boolean }) {
  return (
    <svg
      className={`journey-heart ${alive ? 'on' : 'lost'}`}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={alive ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 20.5s-7.5-4.7-9.2-9.2C1.7 8.4 3.6 5.5 6.8 5.5c2 0 3.7 1.1 5.2 2.8 1.5-1.7 3.2-2.8 5.2-2.8 3.2 0 5.1 2.9 4 5.8-1.7 4.5-9.2 9.2-9.2 9.2z" />
    </svg>
  )
}

function FlagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      className="journey-flag"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 21V4" />
      <path d="M5 5h12l-2.5 4L17 13H5" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg
      className="journey-lock"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function StarsRow({ count, size = 18, big = false }: { count: number; size?: number; big?: boolean }) {
  return (
    <div className={`journey-stars ${big ? 'big' : ''}`} aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className="journey-star-slot"><StarIcon filled={count >= n} size={size} /></span>
      ))}
    </div>
  )
}

/** Gamified 5-level chapter journey with reading cards, Duolingo-style play, and rating updates. */
export function Journey({ subjectId, chapter, onClose }: Props) {
  const s = useAlar((x) => x)
  const sub = s.subjects.find((x) => x.id === subjectId)
  const chapterLabel = chapter ?? ALL_NOTES_LABEL
  const soundEnabled = s.settings.voice !== false
  const rating = typeof s.rating === 'number' ? s.rating : DEFAULT_RATING
  const totalXp = typeof s.xp === 'number' ? s.xp : 0
  const journey = getJourney(s, subjectId, chapter)

  const [hardMode, setHardMode] = useState(() => startsHard(journey.start?.familiarity))
  const [elapsedMs, setElapsedMs] = useState(0)

  const levels = useMemo(
    () => buildJourneyLevels(s, subjectId, chapter, hardMode),
    // Rebuild only when notes, question bank, or mode change, not on every progress tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subjectId, chapter, hardMode, s.sources, s.questions],
  )

  const needsIntro = journey.start?.warmUpScore === undefined && !journey.levels.some(l => l.attempts > 0)
  const warmUp = useMemo(
    () => needsIntro ? buildWarmUp(s, subjectId, chapter, levels[0], hardMode) : [],
    [needsIntro, subjectId, chapter, levels, hardMode],
  )
  const [view, setView] = useState<View>(() => {
    if (!warmUp.length) return 'path'
    return journey.start ? 'warm-up' : 'start'
  })
  const warming = view === 'warm-up'
  const [levelIdx, setLevelIdx] = useState(() => currentLevelIndex(journey))
  const [qIdx, setQIdx] = useState(0)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [pending, setPending] = useState<number | null>(null)
  const blob = useLearnCompanion()
  const [hearts, setHearts] = useState(STARTING_HEARTS)
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [misses, setMisses] = useState(0)
  const [earnedXp, setEarnedXp] = useState(0)
  const [lastXp, setLastXp] = useState(0)
  const [firstTry, setFirstTry] = useState(true)
  const [result, setResult] = useState<LevelFinishResult | null>(null)
  const [unlocked, setUnlocked] = useState(false)

  const activeIdx = currentLevelIndex(journey)
  const allDone = journey.levels.every((l) => l.done)
  const earnedStarsTotal = totalStars(journey)
  const level = levels[levelIdx]
  const titles = view === 'start' ? chapterSources(s, subjectId, chapter).map(src => src.title).filter(Boolean) : []
  const questions = warming ? warmUp : level.questions
  const currentQ = questions[qIdx]
  const parts = currentQ && !('steps' in currentQ) && blankParts(currentQ.q)
  const isRight = (choice: Picked) => 'steps' in currentQ ? choice === 'right' : choice === currentQ.answer
  const right = picked !== null && isRight(picked)
  const screen = useJourneyMotion({ view, qIdx, picked, right, combo, unlocked, result })
  const timer = questionTimerState(elapsedMs)
  const shownEarnedXp = hardModeXp(earnedXp, hardMode)
  const limit = levelXpLimit(questions.length, hardMode)
  // Two misses in a three-question level put a pass out of reach.
  // A recovery still brings the sun back, even on the last question.
  const rainAt = Math.min(2, Math.max(1, level.questions.length - PASS_SCORE + 1))
  const raining = combo === 0 && misses >= rainAt
  const prompt = (hard?: boolean) => hardMode || hard ? 'hard' : 'question'

  const resolveAnswer = (optIdx: Picked) => {
    if (picked !== null || !currentQ) return
    setPending(null)
    setPicked(optIdx)
    if (warming) {
      const right = isRight(optIdx)
      if (right) setCorrect(c => c + 1)
      blob.react(right ? 'right' : 'wrong')
      playJourneySound(right ? 'correct' : 'wrong', soundEnabled)
      return
    }
    if (isRight(optIdx)) {
      const nextCombo = combo + 1
      const gain = answerXp(nextCombo)
      const prevShown = hardModeXp(earnedXp, hardMode)
      const nextBase = earnedXp + gain
      const nextShown = hardModeXp(nextBase, hardMode)
      setCombo(nextCombo)
      setMaxCombo((m) => Math.max(m, nextCombo))
      setCorrect((c) => c + 1)
      setEarnedXp(nextBase)
      setLastXp(nextShown - prevShown)
      blob.react(nextCombo >= 3 ? 'streak' : 'right')
      playJourneySound('correct', soundEnabled)
      if (soundEnabled && (nextCombo === 3 || nextCombo === 5)) cheer(nextCombo === 3 ? 'streak-3' : 'streak-5', 350)
    } else {
      setCombo(0)
      setMisses((m) => m + 1)
      setHearts((h) => Math.max(0, h - 1))
      setLastXp(0)
      blob.react(misses + 1 >= rainAt ? 'rain' : 'wrong')
      playJourneySound('wrong', soundEnabled)
      if (soundEnabled && hearts === 2) cheer('last-heart', 450)
    }
  }
  const settle = useEffectEvent(resolveAnswer)

  useEffect(() => {
    if ((view !== 'play' && !warming) || pending === null) return
    const id = window.setTimeout(() => settle(pending), 280)
    return () => window.clearTimeout(id)
  }, [view, warming, pending])

  useEffect(() => {
    if (!hardMode || view !== 'play' || pending !== null || picked !== null || !currentQ) return
    const startedAt = Date.now()
    let timedOut = false
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startedAt
      const snap = questionTimerState(elapsed)
      setElapsedMs(elapsed)
      if (snap.expired && !timedOut) {
        timedOut = true
        window.clearInterval(id)
        settle(-1)
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [hardMode, view, levelIdx, qIdx, picked, pending, currentQ])

  const beginLevel = (idx: number, isFirstTry = true, skipRead = false) => {
    if (view === 'path') setUnlocked(false)
    setLevelIdx(idx)
    setQIdx(0)
    setPicked(null)
    setPending(null)
    blob.react(skipRead ? prompt(levels[idx].questions[0]?.hard) : 'read')
    setElapsedMs(0)
    setHearts(STARTING_HEARTS)
    setCombo(0)
    setMaxCombo(0)
    setCorrect(0)
    setMisses(0)
    setEarnedXp(0)
    setLastXp(0)
    setFirstTry(isFirstTry)
    setResult(null)
    setView(skipRead ? 'play' : 'read')
  }

  const finishLevel = () => {
    if (!level) return
    const topic = chapter ?? level.questions[0]?.topic ?? ALL_NOTES_LABEL
    const res = recordLevelFinish({
      subjectId,
      chapter,
      levelIndex: level.index,
      topic,
      correct,
      total: level.questions.length,
      misses,
      maxCombo,
      earnedXp,
      firstTry,
      hard: hardMode,
    })
    setResult(res)
    blob.react(res.passed ? 'passed' : 'failed')
    if (res.journey.unlocked > journey.unlocked) setUnlocked(true)
    if (res.passed) {
      playJourneySound('done', soundEnabled)
    }
    if (soundEnabled) {
      cheer(res.passed && level.isDestination ? 'destination'
        : res.passed ? CHEERS[res.stars] : hearts <= 0 ? 'no-hearts' : 'so-close')
    }
    if (res.passed && level.isDestination) {
      setUnlocked(false)
      setView('destination')
    } else {
      setView('level-done')
    }
  }

  const advance = () => {
    if (!level) return
    if (warming && qIdx + 1 >= questions.length && journey.start) {
      saveUnitStart(subjectId, chapter, { ...journey.start, warmUpScore: correct })
      beginLevel(activeIdx)
    } else if (hearts <= 0 || qIdx + 1 >= questions.length) {
      finishLevel()
    } else {
      blob.react(prompt(questions[qIdx + 1].hard))
      setQIdx((i) => i + 1)
      setPicked(null)
      setElapsedMs(0)
      setLastXp(0)
    }
  }

  const handlePlayAgain = () => {
    resetChapterJourney(subjectId, chapter)
    setUnlocked(false)
    setResult(null)
    setLevelIdx(0)
    setView('path')
  }

  return (
    <div ref={screen} className="journey" data-view={view}
      >
      {view === 'start' && (
        <GettingStarted subject={sub?.name ?? 'subject'} unit={chapter ?? sub?.name ?? ALL_NOTES_LABEL}
          topics={titles.length ? [...new Set(titles)].slice(0, LEVEL_COUNT) : levels.map(l => l.title)}
          onClose={onClose} onStart={start => {
            saveUnitStart(subjectId, chapter, start)
            setHardMode(startsHard(start.familiarity))
            setView('warm-up')
          }} />
      )}
      {view === 'path' && (
        <div className="journey-path-screen">
          <button className="quiz-x" onClick={onClose}>Back to {sub?.name ?? 'subject'}</button>
          <header className="journey-head">
            <div className="note-sub">{sub?.name}</div>
            <h1>{chapterLabel}</h1>
            <div className="journey-stats">
              <span className="journey-pill">
                <StarIcon filled size={14} /> {earnedStarsTotal} / {LEVEL_COUNT * 3} stars
              </span>
              <span className="journey-pill">Rating {rating}</span>
              <span className="journey-pill">{totalXp} XP</span>
            </div>
            <div className={`journey-hard-row ${hardMode ? 'on' : ''}`}>
              <div className="journey-hard-copy">
                <b>Hard mode</b>
                <span>Hard questions first · {HARD_QUESTION_SECONDS}s timer · {HARD_XP_MULTIPLIER}x XP</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={hardMode}
                aria-label="Hard mode"
                className={`journey-hard-switch ${hardMode ? 'on' : ''}`}
                onClick={() => setHardMode((v) => !v)}
              >
                <span className="journey-hard-knob" aria-hidden />
              </button>
            </div>
          </header>

          {!levels[0]?.questions.length ? (
            <div className="journey-card journey-empty">
              <h2>Not enough notes yet</h2>
              <p className="quiz-why">Add a few sentences to your notes in {chapterLabel} so Blob can build questions for this journey.</p>
              <button className="cap blue onb-go" onClick={onClose}>Back to {sub?.name ?? 'subject'}</button>
            </div>
          ) : (
            <>
              <ol className="journey-path" aria-label={`${chapterLabel} journey levels`}>
                {levels.map((lvl, idx) => {
                  const prog = journey.levels[idx]
                  const status: 'done' | 'open' | 'locked' = prog.done
                    ? 'done'
                    : idx < journey.unlocked
                      ? 'open'
                      : 'locked'
                  const isCurrent = idx === activeIdx
                  const nodeClasses = [
                    'journey-node',
                    `step-${idx}`,
                    status,
                    isCurrent ? 'current' : '',
                    lvl.isDestination ? 'destination' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')

                  return (
                    <li key={lvl.number} className={nodeClasses}>
                      {idx < levels.length - 1 && (
                        <span className={`journey-connector ${prog.done ? 'done' : ''}`} aria-hidden />
                      )}
                      {isCurrent && (
                        <div className="journey-blob" aria-hidden>
                          <LiquidBlob mood={allDone ? 'happy' : 'idle'} size={66} />
                        </div>
                      )}
                      <button
                        type="button"
                        className="journey-node-btn"
                        disabled={status === 'locked'}
                        onClick={() => beginLevel(idx, true, false)}
                        aria-label={`Level ${lvl.number}: ${lvl.title}, ${status}${prog.done ? `, ${prog.stars} of 3 stars` : ''}`}
                      >
                        <span className="journey-badge">
                          <span className="journey-badge-face">
                            {status === 'locked' ? <LockIcon /> : lvl.isDestination ? (
                              <FlagIcon size={20} />
                            ) : status === 'done' ? <Check size={18} /> : lvl.number}
                          </span>
                          {isCurrent && unlocked && status === 'open' && (
                            <span className="journey-falling-lock" aria-hidden><LockIcon /></span>
                          )}
                        </span>
                        <span className="journey-node-info">
                          <span className="journey-node-title">
                            Level {lvl.number} · {lvl.title}
                          </span>
                          <span className="journey-node-sub">
                            {lvl.isDestination && status !== 'done'
                              ? 'Destination · finish to earn your chapter rating'
                              : status === 'done'
                                ? 'Completed · tap to replay'
                                : status === 'open'
                                  ? 'Ready to play'
                                  : 'Locked'}
                          </span>
                        </span>
                        <StarsRow count={prog.stars} size={16} />
                      </button>
                    </li>
                  )
                })}
              </ol>

              <div className="journey-actions">
                <button
                  type="button"
                  className="cap blue onb-go"
                  onClick={() => beginLevel(activeIdx, true, false)}
                >
                  {allDone ? `Replay Level ${activeIdx + 1}` : `Play Level ${activeIdx + 1}`}
                </button>
                {allDone && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => { setResult(null); blob.react('passed'); setView('destination') }}
                  >
                    View destination
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {(view === 'read' || view === 'play' || warming) && level && (
        <div className="journey-stage learn-stage">
          <div className="journey-hud">
            <button type="button" className="quiz-x journey-exit" onClick={warming ? onClose : () => setView('path')}
              aria-label={warming ? undefined : 'Back to path'}>
              {warming ? `Back to ${sub?.name ?? 'subject'}` : <ArrowRight />}
            </button>
            {!warming && <>
              <div className="journey-bar" role="progressbar" aria-label="Level XP" aria-valuenow={shownEarnedXp}
                aria-valuemin={0} aria-valuemax={limit} aria-valuetext={`${shownEarnedXp} of ${limit} XP`}>
                <span className="journey-bar-fill" style={{ width: `${100 * shownEarnedXp / limit}%` }} />
              </div>
              <span className="journey-xp">{shownEarnedXp} / {limit} XP</span>
              {lastXp > 0 && <span className="journey-gain" aria-hidden>+{lastXp} XP</span>}
            </>}
            {warming ? <span className="lesson-safe">Practice round, no hearts lost</span> : (
              <div className="journey-hearts" aria-label={`${hearts} of ${STARTING_HEARTS} hearts left`}>
                {Array.from({ length: STARTING_HEARTS }, (_, i) => (
                  <span key={i} className="journey-heart-slot">
                    <HeartIcon alive={i < hearts} />
                    {i === hearts && picked !== null && !lastXp && (
                      <span className="journey-break" aria-hidden><HeartIcon alive /><HeartIcon alive /></span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          <LearnCompanion {...blob.props} raining={raining} locking={pending !== null}
            line={warming && qIdx === 0 && picked === null && journey.start
              ? warmUpLines[journey.start.purpose] : blob.props.line} />

          <div className="lesson-deck">
          {view === 'read' ? (
            <ReadingCard level={level} subjectId={subjectId} onPlay={() => {
              blob.react(prompt(currentQ?.hard))
              setElapsedMs(0)
              setView('play')
            }} />
          ) : currentQ ? (
            <div key={view + qIdx} className="journey-card journey-question">
              <div className="journey-counters">
                <span>
                  {warming ? 'Quick warm-up' : `Level ${level.number}`} · Question {qIdx + 1} of {questions.length}
                </span>
                <span className="grow" />
                {!warming && <>
                  <span className={`journey-combo ${combo >= 2 ? 'hot' : ''}`}>Combo {combo}x</span>
                </>}
              </div>

              {hardMode && !warming && (
                <div
                  className={`journey-timer ${timer.secondsLeft <= 5 ? 'low' : ''}`}
                  aria-label={`Time left: ${timer.secondsLeft} seconds`}
                >
                  <div className="journey-timer-head">
                    <span>Hard mode · {HARD_XP_MULTIPLIER}x XP</span>
                    <span>{timer.expired ? 'Time up' : `${timer.secondsLeft}s`}</span>
                  </div>
                  <div className="journey-timer-bar">
                    <span className="journey-timer-fill" style={{ transform: `scaleX(${timer.fraction})` }} />
                  </div>
                </div>
              )}

              {currentQ.origin === 'ai' && <p className="ai-made">Made by AI from your notes. AI can make mistakes.</p>}
              {'steps' in currentQ ? <>
                <h2>Put in order</h2>
                <b className="order-prompt">{currentQ.q}</b>
                <OrderSteps steps={currentQ.steps} checked={picked !== null}
                  onCheck={ok => resolveAnswer(ok ? 'right' : 'wrong')} />
              </> : <>
              {parts ? <>
                <b className="lesson-instruction">Fill in the blank</b>
                <BlankSentence parts={parts} subjectId={subjectId} correct={picked === currentQ.answer}
                  word={picked !== null ? currentQ.options[currentQ.answer] : pending !== null ? currentQ.options[pending] : undefined} />
              </> : (
                <h2><Rich text={currentQ.q} subjectId={subjectId} /></h2>
              )}

              <div className={`quiz-opts journey-opts${parts ? ' lesson-chips' : ''}`}>
                {currentQ.options.map((opt, idx) => {
                  const stateClass =
                    picked === null
                      ? ''
                      : idx === currentQ.answer
                        ? 'right'
                        : idx === picked
                          ? 'wrong'
                          : 'dim'
                  return (
                    <button
                      type="button"
                      key={idx}
                      className={`quiz-opt journey-opt ${stateClass}`}
                      disabled={picked !== null || pending !== null}
                      data-locked={pending === idx || undefined}
                      onPointerEnter={e => { if (pending === null && picked === null) blob.watch(e.currentTarget) }}
                      onFocus={e => blob.watch(e.currentTarget)}
                      onClick={e => {
                        if (reduced()) return resolveAnswer(idx)
                        blob.watch(e.currentTarget, true)
                        setPending(idx)
                      }}
                    >
                      <Rich text={opt} subjectId={subjectId} />
                    </button>
                  )
                })}
              </div>

              </>}
              {picked !== null && (
                <AnswerFeedback question={currentQ} correct={right} expired={picked === -1} advance={advance}
                  status={warming ? `${correct} of ${qIdx + 1} correct`
                    : right ? `+${lastXp} XP${combo >= 2 ? ` · ${combo}x combo` : ''}`
                    : hearts === 0 ? 'No hearts left' : '-1 heart'} />
              )}

              <div className="quiz-origin">
                {currentQ.origin === 'checked'
                  ? 'Question checked by our team.'
                  : 'Made from your notes.'}
              </div>
            </div>
          ) : null}
          </div>
        </div>
      )}

      {view === 'level-done' && level && result && (
        <div className="journey-stage">
          <div className={`journey-card journey-result ${result.passed ? 'passed' : 'failed'}`}>
            <LearnCompanion {...blob.props} raining={raining} />
            <div className="note-sub">
              Level {level.number} of {LEVEL_COUNT} · {level.title}{hardMode ? ' · Hard mode' : ''}
            </div>
            <h1>
              {result.passed
                ? `Level ${level.number} complete`
                : hearts <= 0
                  ? 'Out of hearts'
                  : 'Try this level again'}
            </h1>
            {result.passed ? (
              <StarsRow count={result.stars} size={28} big />
            ) : (
              <p className="quiz-why">
                {hearts <= 0
                  ? 'You lost all 3 hearts. Give this level another go.'
                  : `${correct} of ${level.questions.length} correct. Get at least 2 of 3 to pass.`}
              </p>
            )}

            <div className="journey-summary">
              <div className="journey-metric">
                <span>Score</span>
                <b>
                  {correct} / {level.questions.length}
                </b>
              </div>
              <div className="journey-metric">
                <span>XP gained</span>
                <b>+{result.earnedXp} XP</b>
              </div>
              <div className="journey-metric">
                <span>Rating</span>
                <b>
                  {result.rating}{' '}
                  <em className={`journey-delta ${result.delta >= 0 ? 'up' : 'down'}`}>
                    {formatDelta(result.delta)}
                  </em>
                </b>
              </div>
              <div className="journey-metric">
                <span>Best combo</span>
                <b>{maxCombo}x</b>
              </div>
            </div>

            {result.passed && unlocked && level.number < LEVEL_COUNT && (
              <p className="journey-unlock-note">Level {level.number + 1} is now unlocked.</p>
            )}

            <div className="journey-actions">
              {result.passed && level.number < LEVEL_COUNT ? (
                <button
                  type="button"
                  className="cap blue onb-go"
                  onClick={() => beginLevel(level.index + 1, true, false)}
                >
                  Next level
                </button>
              ) : (
                <button
                  type="button"
                  className="cap blue onb-go"
                  onClick={() => beginLevel(level.index, false, true)}
                >
                  Try again
                </button>
              )}
              <button type="button" className="chip" onClick={() => setView('path')}>
                Back to path
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'destination' && (
        <div className="journey-stage">
          <div className="journey-card journey-destination">
            <div className="journey-confetti" aria-hidden />
            <div className="journey-dest-badge">
              <FlagIcon size={22} />
              <span>Destination</span>
            </div>
            <LearnCompanion {...blob.props} />
            <div className="note-sub">
              {sub?.name} · {chapterLabel}
            </div>
            <h1>Chapter complete</h1>
            {result && <StarsRow count={result.stars} size={28} big />}
            <p className="quiz-why">You finished all 5 levels of {chapterLabel}.</p>

            <div className="journey-summary">
              <div className="journey-metric">
                <span>Stars total</span>
                <b>
                  {totalStars(result?.journey ?? journey)} / {LEVEL_COUNT * 3}
                </b>
              </div>
              <div className="journey-metric">
                <span>XP earned</span>
                <b>+{(result?.journey ?? journey).xp} XP</b>
              </div>
              <div className="journey-metric">
                <span>Rating</span>
                <b>
                  <span className="journey-rating">{result?.rating ?? rating}</span>{' '}
                  <em
                    className={`journey-delta ${
                      (result?.journey ?? journey).ratingDelta >= 0 ? 'up' : 'down'
                    }`}
                  >
                    {formatDelta((result?.journey ?? journey).ratingDelta)}
                  </em>
                </b>
              </div>
            </div>

            <div className="journey-actions">
              <button type="button" className="cap blue onb-go" onClick={handlePlayAgain}>
                Play again
              </button>
              <button type="button" className="chip" onClick={() => setView('path')}>
                Back to path
              </button>
              <button type="button" className="chip" onClick={onClose}>
                Back to {sub?.name ?? 'subject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
