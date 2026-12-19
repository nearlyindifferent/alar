import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { setState, useAlar } from '../lib/store'
import { boosterFor, levelInfo, levelUpKind, type LevelUpKind } from '../lib/level'
import { tierLabel, type CardTier } from '../lib/profile'
import { play } from '../lib/sound'
import { move, still } from './startMotion'
import '../styles/levelUp.css'

const SEEN = 'alar.level.seen'
const BOOSTED = 'alar.level.boosted'
const spring = 'cubic-bezier(0.2, 1.15, 0.3, 1)'
type Show = { from: number; to: number; kind: LevelUpKind; tier: CardTier; booster: number; into: number; need: number }

/** Watches XP from anywhere in the app. When a level is crossed, a full screen celebration plays, in one of three kinds. */
export function LevelUp() {
  const xp = useAlar(s => s.xp ?? 0)
  const [show, setShow] = useState<Show | null>(null)

  useEffect(() => {
    if (show) return
    const now = levelInfo(xp)
    const seen = Number(localStorage.getItem(SEEN))
    if (!seen) { localStorage.setItem(SEEN, String(now.level)); return } // existing progress: no surprise party
    if (now.level <= seen) { if (now.level < seen) localStorage.setItem(SEEN, String(now.level)); return }
    localStorage.setItem(SEEN, String(now.level))
    const boosted = Number(localStorage.getItem(BOOSTED)) || 0
    let booster = 0
    for (let l = Math.max(seen + 1, boosted + 1); l <= now.level; l++) booster += boosterFor(l)
    if (booster) localStorage.setItem(BOOSTED, String(now.level))
    setShow({ from: seen, to: now.level, kind: levelUpKind(seen, now.level), tier: now.tier, booster, into: now.into, need: now.need })
  }, [xp, show])

  return show ? <Celebration key={show.to} {...show} onDone={() => {
    if (show.booster) setState(s => ({ ...s, xp: (s.xp ?? 0) + show.booster }))
    setShow(null)
  }} /> : null
}

function Celebration({ from, to, kind, tier, booster, into, need, onDone }: Show & { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const number = useRef<HTMLElement>(null)
  const done = useRef(false)
  const finish = () => { if (!done.current) { done.current = true; onDone() } }

  useLayoutEffect(() => {
    const el = root.current!
    play(kind === 'tier' ? 'logo-shine' : 'done', kind === 'level' ? .35 : .5)
    if (still()) { const t = setTimeout(finish, 2600); return () => clearTimeout(t) }
    const q = (s: string) => el.querySelector(s)!
    const big = kind !== 'level'
    move(el, [{ opacity: 0 }, { opacity: 1 }], 180)
    if (kind === 'tier') move(q('.lvl-wash'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 700, 120, 'cubic-bezier(.7,0,.2,1)', 'both')
    move(q('.lvl-core'), [{ transform: 'scale(.4) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: .7 }, { transform: 'none' }], 620, kind === 'tier' ? 520 : 80, spring)
    // Count up from the old level, ending with a squash on the new one.
    const n = number.current!
    const steps = Math.max(1, to - from)
    for (let i = 0; i <= steps; i++) setTimeout(() => { n.textContent = String(from + i) }, (kind === 'tier' ? 560 : 160) + i * (420 / steps))
    move(n, [{ transform: 'scale(1)' }, { transform: 'scale(1.35,.8)' }, { transform: 'scale(.9,1.12)' }, { transform: 'none' }], 520, (kind === 'tier' ? 560 : 160) + 440, spring)
    el.querySelectorAll<SVGElement>('.lvl-spark').forEach((s, i) => {
      const a = (i / 14) * 360 + (i % 2) * 9, far = (big ? 190 : 140) + (i % 3) * 28
      move(s, [
        { transform: `rotate(${a}deg) translateY(-40px) scaleY(.2)`, opacity: 1 },
        { transform: `rotate(${a}deg) translateY(-${far}px) scaleY(1)`, opacity: 1, offset: .55 },
        { transform: `rotate(${a}deg) translateY(-${far + 30}px) scaleY(.1)`, opacity: 0 },
      ], 760, (kind === 'tier' ? 640 : 220) + (i % 4) * 30, 'cubic-bezier(.15,.8,.3,1)', 'both')
    })
    if (big) el.querySelectorAll('.lvl-ring').forEach((r, i) => move(r, [{ transform: 'scale(.3)', opacity: .9 }, { transform: 'scale(2.6)', opacity: 0 }], 900, 260 + i * 170, 'cubic-bezier(.2,.7,.3,1)', 'both'))
    move(q('.lvl-fill'), [{ transform: 'scaleX(0)' }, { transform: `scaleX(${Math.max(.04, into / need)})` }], 700, 900, spring, 'both')
    if (booster) move(q('.lvl-boost'), [{ transform: 'translateY(16px) scale(.6)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 520, 1500, spring, 'both')
    const t = setTimeout(() => move(el, [{ opacity: 1 }, { opacity: 0 }], 260, 0, 'ease-in', 'forwards').onfinish = finish, booster ? 3400 : 2800)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const title = kind === 'tier' ? tierLabel(tier) + ' tier' : kind === 'big' ? 'Big level up' : 'Level up'
  return (
    <div ref={root} className="lvl" data-kind={kind} data-tier={tier} role="status" aria-live="polite" onClick={finish}>
      {kind === 'tier' && <div className="lvl-wash" aria-hidden />}
      <div className="lvl-core">
        <span className="lvl-rings" aria-hidden><i className="lvl-ring" /><i className="lvl-ring" /></span>
        <svg className="lvl-sparks" viewBox="-200 -200 400 400" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => <line key={i} className="lvl-spark" x1="0" y1="0" x2="0" y2={i % 2 ? -14 : -22} />)}
        </svg>
        <p className="lvl-title">{title}</p>
        <div className="lvl-badge">
          <small>Level</small>
          <strong ref={number}>{still() ? to : from}</strong>
        </div>
        <span className="lvl-bar" aria-label={`${into} of ${need} XP to level ${to + 1}`}><i className="lvl-fill" /></span>
        <p className="lvl-next">{need - into} XP to level {to + 1}</p>
        {booster > 0 && <p className="lvl-boost">Booster +{booster} XP</p>}
      </div>
      <span className="sr-only">{title}: level {to}</span>
    </div>
  )
}
