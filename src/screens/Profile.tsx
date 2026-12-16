import { useEffect, useRef, useState } from 'react'
import { useMotionFrame } from '../anim/Gooey'
import { LiquidBlob } from '../anim/LiquidBlob'
import { addMark, grade, gradeAdvice, parseMark, predict, removeMark } from '../lib/actions'
import { DEFAULT_RATING, formatDelta } from '../lib/journey'
import { cardTier, overallFromRating, profileStats, tierLabel, tierRank, type CardTier } from '../lib/profile'
import { useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { Subject } from '../lib/types'
import { BlobSettings } from './BlobSettings'
import '../styles/game.css'
import '../anim/card.css'

const WEEK = 7 * 86_400_000
const TIER_KEY = 'alar.card.tier'

function readStoredTier(): CardTier | null {
  try {
    const v = localStorage.getItem(TIER_KEY)
    if (v === 'bronze' || v === 'silver' || v === 'gold' || v === 'special') return v
  } catch {
    /* ignore storage issues */
  }
  return null
}

function writeStoredTier(tier: CardTier) {
  try {
    localStorage.setItem(TIER_KEY, tier)
  } catch {
    /* ignore storage issues */
  }
}

const tiers: CardTier[] = ['bronze', 'silver', 'gold', 'special']
const ranges = ['1–64', '65–74', '75–84', '85+']

function TierEmblem({ tier }: { tier: CardTier }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden>
      {tier === 'bronze' && <circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="6" />}
      {tier === 'silver' && <path d="M16 0 29 16 16 32 3 16Z" />}
      {tier === 'gold' && <path d="m16 0 4.5 10.5L32 12l-8.5 7.6L26 31l-10-6-10 6 2.5-11.4L0 12l11.5-1.5Z" />}
      {tier === 'special' && <path d="M13 4Q15 16 26 18Q15 20 13 32Q11 20 0 18Q11 16 13 4M25 0Q26 6 32 7Q26 8 25 14Q24 8 18 7Q24 6 25 0" />}
    </svg>
  )
}

function Overall({ value }: { value: number }) {
  const number = useRef<HTMLElement>(null)
  const elapsed = useRef(0)
  useMotionFrame((dt, reduced) => {
    elapsed.current += dt
    const t = reduced ? 1 : Math.min(1, elapsed.current / .85)
    number.current!.textContent = String(Math.round(value * (1 - (1 - t) ** 3)))
    return t < 1
  }, value)
  return <strong ref={number} className="player-card-ovr" aria-hidden>{value}</strong>
}

function PosterBlob({ name, tierUp }: { name: string; tierUp: boolean }) {
  const look = useAlar(s => s.settings.look)
  const [hover, setHover] = useState(false)
  const [cheer, setCheer] = useState(false)
  const timeout = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timeout.current), [])

  // Leave room above the glasses for hats/headphones, and around them for extras.
  const headwear = !!(look && (look.hat !== 'none' || look.hair !== 'none' || look.extra === 'headphones'))
  const accessory = !!(look && ['bow', 'scarf', 'book', 'pencil'].includes(look.extra))
  const celebrating = cheer || tierUp
  return (
    <button
      type="button"
      className="player-card-art"
      data-headwear={headwear}
      data-accessory={accessory}
      data-cheer={celebrating}
      aria-label={`Cheer with ${name}`}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true) }}
      onPointerLeave={() => setHover(false)}
      onClick={() => {
        if (celebrating) return
        setCheer(true)
        timeout.current = window.setTimeout(() => setCheer(false), 1050)
      }}
    >
      <LiquidBlob mood={celebrating ? 'happy' : 'idle'} followPointer={hover}
        lookAt={hover ? undefined : { x: -.32, y: -.22 }} />
    </button>
  )
}

/** Profile: Blob's FIFA-style player card, core game stats, Customise Blob, and the grade tracker. */
export function Profile() {
  const s = useAlar((x) => x)
  const [custom, setCustom] = useState(false)
  const [tierUp, setTierUp] = useState(false)

  const rating = typeof s.rating === 'number' && Number.isFinite(s.rating) ? s.rating : DEFAULT_RATING
  const overall = overallFromRating(rating)
  const tier = cardTier(overall)
  const stats = profileStats(s)
  useEffect(() => {
    const prev = readStoredTier()
    if (prev && tierRank(tier) > tierRank(prev)) setTierUp(true)
    writeStoredTier(tier)
  }, [tier])

  useEffect(() => {
    if (!tierUp) return
    const id = window.setTimeout(() => setTierUp(false), 1800)
    return () => window.clearTimeout(id)
  }, [tierUp, tier])

  const stars = Object.values(s.journeys ?? {}).reduce((n, j) => n + j.levels.reduce((m, l) => m + l.stars, 0), 0)
  const doneThisWeek = s.tasks.filter((t) => t.done && (t.doneAt ?? 0) > Date.now() - WEEK).length
  const advice = gradeAdvice(s)

  const lastDelta =
    typeof s.lastRatingDelta === 'number' && Number.isFinite(s.lastRatingDelta)
      ? s.lastRatingDelta
      : rating !== DEFAULT_RATING
        ? rating - DEFAULT_RATING
        : 0

  const studentName = s.settings.studentName.trim() || 'Student'
  const blobName = s.settings.blobName.trim() || 'Blob'

  return (
    <div className="profile progress">
      <div className="profile-hero" data-tier={tier} data-theme={s.settings.theme} data-tier-up={tierUp || undefined}>
        <section
          className={`player-card tier-${tier} ${tierUp ? 'tier-up' : ''}`}
          aria-label={`${blobName} player card, overall ${overall}, ${tierLabel(tier)} tier`}
        >
          <div className="player-card-stage">
            <Overall key={overall} value={overall} />
            <div className="player-card-tier">
              <div className="player-card-crest">
                <svg viewBox="0 0 100 62" fill="currentColor" aria-hidden>
                  {[1, -1].map(side => (
                    <path key={side} transform={`translate(50 0) scale(${side} 1)`}
                      d="M-4 59Q-17 61-25 53Q-14 51-4 59M-17 51Q-32 52-40 40Q-26 41-17 51M-30 39Q-44 35-48 21Q-34 26-30 39M-38 24Q-46 13-40 1Q-31 11-38 24M-35 32Q-36 18-25 13Q-24 24-35 32M-25 44Q-31 33-23 24Q-18 35-25 44M-12 52Q-23 49-21 37Q-10 42-12 52" />
                  ))}
                </svg>
                <TierEmblem tier={tier} />
              </div>
              {tierLabel(tier)}
            </div>
            <PosterBlob name={blobName} tierUp={tierUp} />
            {tierUp && <span className="player-card-event" role="status">Tier up · {tierLabel(tier)}</span>}
          </div>
          <ul className="player-card-stats" aria-label="Player stats">
            {stats.map(st => (
              <li key={st.code} title={st.detail}>
                <b>{st.value}</b>
                <span>{st.code}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="profile-intro">
          <span className="label">Profile</span>
          <h1>{studentName}</h1>
          <p className="profile-sub">
            Studying with <b>{blobName}</b>. Play Learn levels to raise your overall rating.
          </p>
          <ol className="profile-tiers" aria-label="Card tiers">
            {tiers.map((item, i) => (
              <li key={item} aria-current={item === tier ? 'step' : undefined}>
                <TierEmblem tier={item} />
                <b>{tierLabel(item)}</b>
                <span>{ranges[i]}</span>
              </li>
            ))}
          </ol>
          <button className="cap blue profile-customise-btn" onClick={() => setCustom(true)}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
              <circle cx="9" cy="7" r="3" />
              <circle cx="15" cy="17" r="3" />
            </svg>
            Customise {blobName}
          </button>
        </div>
      </div>

      <dl className="stats profile-stats">
        <div>
          <dt>XP</dt>
          <dd>{s.xp ?? 0}</dd>
        </div>
        <div>
          <dt>Rating</dt>
          <dd className="profile-rating-dd">
            <span>{rating}</span>
            <em className={`profile-delta ${lastDelta > 0 ? 'up' : lastDelta < 0 ? 'down' : ''}`}>
              {lastDelta === 0 ? '0' : formatDelta(lastDelta)}
            </em>
          </dd>
        </div>
        <div>
          <dt>Stars</dt>
          <dd>{stars}</dd>
        </div>
        <div>
          <dt>Work done this week</dt>
          <dd>{doneThisWeek}</dd>
        </div>
      </dl>

      <h2>Grades</h2>
      {advice && (
        <p className="advice">
          <b>{blobName}:</b> {advice}
        </p>
      )}
      <div className="grades">
        {s.subjects.map((sub) => (
          <GradeRow key={sub.id} sub={sub} />
        ))}
      </div>
      <p className="warn">The next mark is a guess from the trend of your last three marks, not a promise.</p>

      {custom && <BlobSettings onClose={() => setCustom(false)} />}
    </div>
  )
}

function GradeRow({ sub }: { sub: Subject }) {
  const marks = useAlar((x) => x.marks)
    .filter((m) => m.subjectId === sub.id)
    .sort((a, b) => a.at - b.at)
  const [text, setText] = useState('')
  const next = predict(marks.map((m) => m.percent))
  const ok = !!parseMark(text)
  return (
    <section className="grade-row" style={{ ['--sub' as string]: accent(sub.color) }}>
      <h3>{sub.name}</h3>
      <ol>
        {marks.map((m) => (
          <li key={m.id}>
            <span>{m.label}</span>
            <b>{m.percent}%</b>
            <button
              className="mark-x"
              onClick={() => removeMark(m.id)}
              aria-label={`Remove ${m.label} ${m.percent}%`}
            >
              ×
            </button>
          </li>
        ))}
        {next !== null && (
          <li className="next">
            <span>Next, about</span>
            <b>{next}%</b>
            <em>{grade(next)}</em>
          </li>
        )}
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (addMark(sub.id, text)) setText('')
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={marks.length ? 'Add a mark, e.g. Mock 72' : 'Your first mark, e.g. Term 1 65'}
          aria-label={`Add a ${sub.name} mark`}
        />
        <button className="chip" disabled={!ok}>
          Add
        </button>
      </form>
    </section>
  )
}
