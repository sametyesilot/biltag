import type { UserDuelStats } from '../types/duel.ts'
import { DUEL_PAIR_FULL_REWARD_LIMIT, type DuelOutcome } from './duelRewards.ts'

export const DUEL_START_RATING = 1000
/** firestore.rules holds the same limits. */
export const DUEL_RATING_CHANGE: Record<DuelOutcome, number> = { win: 16, draw: 0, loss: -8 }
export const DUEL_BADGE_WINS = [5, 25, 100] as const

export const emptyDuelStats = (): UserDuelStats => ({
  rating: DUEL_START_RATING,
  wins: 0,
  losses: 0,
  streak: 0,
  dayKey: '',
  dayCount: 0,
  pairCounts: {},
})

/** UTC day, the same boundary the Firestore rules use. */
export const duelDay = (now: number) => new Date(now).toISOString().slice(0, 10)

/** Counters belong to one day; on a new day they start from zero. */
export function duelStatsToday(stats: UserDuelStats, day: string): UserDuelStats {
  return stats.dayKey === day ? stats : { ...stats, dayKey: day, dayCount: 0, pairCounts: {} }
}

/** Null when the pair limit is reached: repeating one opponent must not raise the rating. */
export function applyDuelResult(
  stats: UserDuelStats,
  outcome: DuelOutcome,
  opponentUid: string,
  day: string,
): UserDuelStats | null {
  const today = duelStatsToday(stats, day)
  const pair = today.pairCounts[opponentUid] ?? 0
  if (pair >= DUEL_PAIR_FULL_REWARD_LIMIT) return null
  return {
    ...today,
    rating: Math.max(0, today.rating + DUEL_RATING_CHANGE[outcome]),
    wins: today.wins + Number(outcome === 'win'),
    losses: today.losses + Number(outcome === 'loss'),
    streak: outcome === 'win' ? today.streak + 1 : outcome === 'loss' ? 0 : today.streak,
    dayCount: today.dayCount + 1,
    pairCounts: { ...today.pairCounts, [opponentUid]: pair + 1 },
  }
}

export interface DuelBadge { wins: number; earned: boolean; progress: number }
export const duelBadges = (wins: number): DuelBadge[] =>
  DUEL_BADGE_WINS.map((target) => ({
    wins: target,
    earned: wins >= target,
    progress: Math.min(1, wins / target),
  }))
