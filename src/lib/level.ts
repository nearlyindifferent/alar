import type { CardTier } from './profile'

/** XP to go from level L to L+1. Early levels come fast (dopamine), later ones take real work. */
export const levelCost = (level: number) => 60 + 40 * (level - 1)

export function levelInfo(rawXp: number | undefined) {
  let xp = Number.isFinite(rawXp) ? Math.max(0, rawXp!) : 0
  let level = 1
  while (xp >= levelCost(level)) xp -= levelCost(level++)
  return { level, into: xp, need: levelCost(level), tier: levelTier(level) }
}

/** Bronze 1 to 4, Silver 5 to 9, Gold 10 to 19, Special 20 and up. */
export function levelTier(level: number): CardTier {
  return level >= 20 ? 'special' : level >= 10 ? 'gold' : level >= 5 ? 'silver' : 'bronze'
}
export const tierStart: Record<CardTier, number> = { bronze: 1, silver: 5, gold: 10, special: 20 }

/** Some levels hand out a booster: bonus XP on the spot. Fixed per level, so it can't be farmed by reloading. */
export function boosterFor(level: number) {
  if (level % 5 === 0) return 50
  return (level * 2654435761) % 7 === 3 ? 30 : 0
}

export type LevelUpKind = 'level' | 'big' | 'tier'
/** Three kinds of celebration: a clean level up, a big one (several levels or every fifth), and a tier transformation. */
export function levelUpKind(from: number, to: number): LevelUpKind {
  if (levelTier(to) !== levelTier(from)) return 'tier'
  return to - from >= 2 || to % 5 === 0 ? 'big' : 'level'
}
