import { useEffect, useState } from 'react'
import { LiquidBlob } from '../anim/LiquidBlob'
import { addMark, grade, gradeAdvice, parseMark, predict, removeMark } from '../lib/actions'
import { DEFAULT_RATING, formatDelta } from '../lib/journey'
import { cardTier, overallFromRating, profileStats, tierLabel, tierRank, type CardTier } from '../lib/profile'
import { useAlar } from '../lib/store'
import { accent } from '../lib/theme'
import type { Subject } from '../lib/types'
import { BlobSettings } from './BlobSettings'
import '../styles/game.css'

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

function TierEmblem({ tier }: { tier: CardTier }) {
  if (tier === 'special') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z" />
      </svg>
    )
  }
  if (tier === 'gold') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      </svg>
    )
  }
  if (tier === 'silver') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 3l7 9-7 9-7-9z" />
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <circle cx="12" cy="12" r="7" />
    </svg>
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
  const leftStats = stats.slice(0, 3)
  const rightStats = stats.slice(3, 6)

  useEffect(() => {
    const prev = readStoredTier()
    if (prev && tierRank(tier) > tierRank(prev)) {
      setTierUp(true)
      writeStoredTier(tier)
      const id = window.setTimeout(() => setTierUp(false), 1800)
      return () => window.clearTimeout(id)
    }
    writeStoredTier(tier)
  }, [tier])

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
      <div className="profile-hero">
        <section
          className={`player-card tier-${tier} ${tierUp ? 'tier-up' : ''}`}
          aria-label={`${blobName} player card, overall ${overall}, ${tierLabel(tier)} tier`}
        >
          <div className="player-card-shine" aria-hidden />
          {tierUp && (
            <span className="player-card-event" role="status">
              Tier up: {tierLabel(tier)}
            </span>
          )}

          <div className="player-card-top">
            <div className="player-card-ovr">
              <strong>{overall}</strong>
              <span className="player-card-tier">
                <TierEmblem tier={tier} />
                {tierLabel(tier)}
              </span>
            </div>
            <div className="player-card-art">
              <LiquidBlob mood="happy" size={136} followPointer={false} />
            </div>
          </div>

          <div className="player-card-names">
            <b>{blobName}</b>
            <span>{studentName}</span>
          </div>

          <div className="player-card-stats" aria-label="Player stats">
            <ul className="player-stat-col">
              {leftStats.map((st) => (
                <li key={st.code} title={st.detail}>
                  <b>{st.value}</b>
                  <span>{st.code}</span>
                </li>
              ))}
            </ul>
            <div className="player-stat-rule" aria-hidden />
            <ul className="player-stat-col">
              {rightStats.map((st) => (
                <li key={st.code} title={st.detail}>
                  <b>{st.value}</b>
                  <span>{st.code}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="profile-intro">
          <span className="label">Profile</span>
          <h1>{studentName}</h1>
          <p className="profile-sub">
            Studying with <b>{blobName}</b>. Play Learn levels and finish work to climb from Bronze to Special.
          </p>
          <div className="profile-tiers" aria-label="Card tiers">
            <span className={`tier-pip ${tier === 'bronze' ? 'on' : ''}`}>Bronze 1–64</span>
            <span className={`tier-pip ${tier === 'silver' ? 'on' : ''}`}>Silver 65–74</span>
            <span className={`tier-pip ${tier === 'gold' ? 'on' : ''}`}>Gold 75–84</span>
            <span className={`tier-pip ${tier === 'special' ? 'on' : ''}`}>Special 85+</span>
          </div>
          <div className="profile-actions">
            <button className="cap blue profile-customise-btn" onClick={() => setCustom(true)}>
              Customise {blobName}
            </button>
          </div>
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
