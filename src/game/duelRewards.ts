import type { ItemDef, Reward, UserArea } from '../types/index.ts'
import { applyBonuses } from './economy.ts'

export const DUEL_DAILY_FULL_REWARD_LIMIT = 8
export const DUEL_PAIR_FULL_REWARD_LIMIT = 3

export type DuelOutcome = 'win' | 'draw' | 'loss'

export interface DuelRewardInput {
  outcome: DuelOutcome
  /** Number of full-reward duels already settled by this player today. */
  fullRewardsToday: number
  /** Number of full-reward duels already settled by this player against this opponent today. */
  pairRewardsToday: number
  areaState: UserArea
  items: readonly ItemDef[]
}

export interface DuelRewardResult {
  awarded: boolean
  /** 'pair': nothing is paid. 'daily': half of the reward is paid. */
  limit: 'daily' | 'pair' | null
  baseReward: Reward
  reward: Reward
}

function assertCount(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer`)
  }
}

/**
 * Calculates one duel settlement reward. A winner receives the participation
 * reward plus the winner bonus; draws and losses receive participation only.
 * Call only after the service has validated the duel, read the current counters
 * transactionally, and reserved its idempotency receipt.
 */
export function calculateDuelReward(input: DuelRewardInput): DuelRewardResult {
  assertCount(input.fullRewardsToday, 'fullRewardsToday')
  assertCount(input.pairRewardsToday, 'pairRewardsToday')

  const baseReward: Reward = input.outcome === 'win'
    ? { coin: 25, areaToken: 10 }
    : { coin: 5, areaToken: 2 }

  // PROJE.md: at most three rewarded duels per pair, and half rewards after the first eight of the day.
  if (input.pairRewardsToday >= DUEL_PAIR_FULL_REWARD_LIMIT) {
    return { awarded: false, limit: 'pair', baseReward, reward: { coin: 0, areaToken: 0 } }
  }
  const halved = input.fullRewardsToday >= DUEL_DAILY_FULL_REWARD_LIMIT
  const earned = halved
    ? { coin: Math.floor(baseReward.coin / 2), areaToken: Math.floor(baseReward.areaToken / 2) }
    : baseReward

  return {
    awarded: true,
    limit: halved ? 'daily' : null,
    baseReward,
    reward: applyBonuses(earned, input.areaState, input.items),
  }
}
