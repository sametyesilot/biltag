import type { DuelDef } from '../types/duel.ts'

export const MAX_DUEL_ROUND_SCORE = 35
export const DUEL_QUALITY_POINTS = 10
export const DUEL_MAX_SPEED_BONUS = 5

function makeRandom(seed: string): () => number {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  let state = hash >>> 0

  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Returns up to `count` unique round IDs in a seed-stable shuffle order. */
export function selectDuelRoundIds(
  duel: Pick<DuelDef, 'rounds'>,
  seed: string,
  count = 5,
): string[] {
  if (!seed.trim()) throw new Error('Duel round selection needs a non-empty seed.')
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError('Duel round count must be a non-negative integer.')
  }

  const ids = duel.rounds.map((round) => round.id)
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
    throw new Error('Duel round IDs must be non-empty and unique.')
  }

  const random = makeRandom(seed)
  for (let index = ids.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const current = ids[index]
    ids[index] = ids[other]
    ids[other] = current
  }
  return ids.slice(0, count)
}

/** Scores quality from 0–3 and a small speed bonus, capped at 35 per round. */
export function scoreDuelAnswer(
  quality: 0 | 1 | 2 | 3,
  secondsRemaining: number,
  timeLimitSec = 15,
): number {
  if (![0, 1, 2, 3].includes(quality)) {
    throw new RangeError('Duel answer quality must be between 0 and 3.')
  }
  if (!Number.isFinite(secondsRemaining) || !Number.isFinite(timeLimitSec) || timeLimitSec <= 0) {
    throw new RangeError('Duel answer timing must be finite and the time limit positive.')
  }

  const remaining = Math.max(0, Math.min(secondsRemaining, timeLimitSec))
  const speedBonus = quality >= 2
    ? Math.floor((remaining / timeLimitSec) * DUEL_MAX_SPEED_BONUS)
    : 0
  return Math.min(MAX_DUEL_ROUND_SCORE, quality * DUEL_QUALITY_POINTS + speedBonus)
}

export type DuelWinner = 'host' | 'guest' | 'draw'

/** Resolves a final score; rejects impossible negative, fractional, or infinite totals. */
export function resolveDuelWinner(hostScore: number, guestScore: number): DuelWinner {
  for (const [name, score] of [['hostScore', hostScore], ['guestScore', guestScore]] as const) {
    if (!Number.isSafeInteger(score) || score < 0) {
      throw new RangeError(`${name} must be a non-negative safe integer.`)
    }
  }

  if (hostScore === guestScore) return 'draw'
  return hostScore > guestScore ? 'host' : 'guest'
}
