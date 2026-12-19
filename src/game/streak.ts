import type { UserArea } from '../types/index.ts'
import type { Reward } from '../types/index.ts'

export const DUSTY_AFTER_MS = 2 * 24 * 60 * 60 * 1000
export const RETURN_REWARD_AFTER_MS = 3 * 24 * 60 * 60 * 1000

export type ActivityTimestamp =
  | number
  | Date
  | { toMillis(): number }
  | { toDate(): Date }

export type DustyAreaState = UserArea & { dusty?: boolean }

function toEpochMilliseconds(value: ActivityTimestamp): number {
  const milliseconds = typeof value === 'number'
    ? value
    : value instanceof Date
      ? value.getTime()
      : 'toMillis' in value
        ? value.toMillis()
        : value.toDate().getTime()

  if (!Number.isFinite(milliseconds)) {
    throw new RangeError('Activity timestamp must resolve to a finite time.')
  }

  return milliseconds
}

/** Marks an area dusty after at least 48 hours without activity. */
export function isAreaDusty(
  lastVisitedAt: ActivityTimestamp,
  now: ActivityTimestamp = Date.now(),
): boolean {
  return getInactiveMilliseconds(lastVisitedAt, now) >= DUSTY_AFTER_MS
}

export function getInactiveMilliseconds(
  lastActiveAt: ActivityTimestamp,
  now: ActivityTimestamp = Date.now(),
): number {
  return Math.max(0, toEpochMilliseconds(now) - toEpochMilliseconds(lastActiveAt))
}

/** Doubles one explicitly identified first reward after a three-day absence. */
export function applyComebackBonus(
  reward: Reward,
  lastActiveAt: ActivityTimestamp,
  isFirstRewardAfterReturn: boolean,
  now: ActivityTimestamp = Date.now(),
): Reward {
  const multiplier = isFirstRewardAfterReturn
    && getInactiveMilliseconds(lastActiveAt, now) >= RETURN_REWARD_AFTER_MS
    ? 2
    : 1

  return {
    coin: reward.coin * multiplier,
    areaToken: reward.areaToken * multiplier,
  }
}

/** True once the learner reaches the third day without activity. */
export function shouldShowInactivityReminder(
  lastActiveAt: ActivityTimestamp,
  now: ActivityTimestamp = Date.now(),
): boolean {
  return getInactiveMilliseconds(lastActiveAt, now) >= RETURN_REWARD_AFTER_MS
}

/** Returns a copy of the area state with its current dusty flag. */
export function refreshAreaDustiness<T extends UserArea>(
  areaState: T,
  lastVisitedAt: ActivityTimestamp,
  now: ActivityTimestamp = Date.now(),
): T & { dusty: boolean } {
  return { ...areaState, dusty: isAreaDusty(lastVisitedAt, now) }
}

/** Clears dust after the learner completes a task, without mutating the input. */
export function clearAreaDustAfterTask<T extends DustyAreaState>(
  areaState: T,
): T & { dusty: false } {
  return { ...areaState, dusty: false }
}
