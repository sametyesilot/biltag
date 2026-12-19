import type { UserProfile } from '../types/index.ts'

/** firestore.rules holds the same limits: no account can earn more than this in one UTC day. */
export const DAILY_COIN_LIMIT = 1500

type Earner = Pick<UserProfile, 'coin' | 'streak' | 'streakDay' | 'earnDay' | 'earnToday'>

const dayNumber = (day: string) => Date.parse(day + 'T00:00:00Z') / 86_400_000

/** Streak after an activity today: the same day keeps it, the next day raises it, a gap starts over. */
export function nextStreak(profile: Pick<Earner, 'streak' | 'streakDay'>, today: string, shield = 0) {
  if (profile.streakDay === today) return { streak: profile.streak, streakDay: today }
  const gap = profile.streakDay ? dayNumber(today) - dayNumber(profile.streakDay) : Infinity
  return { streak: gap <= 1 + shield ? profile.streak + 1 : 1, streakDay: today }
}

/** What to show before today's first activity: a streak whose last day is before yesterday is over. */
export function shownStreak(profile: Pick<Earner, 'streak' | 'streakDay'>, today: string) {
  if (!profile.streakDay) return 0
  return dayNumber(today) - dayNumber(profile.streakDay) <= 1 ? profile.streak : 0
}

/** Profile fields for a coin reward. `granted` is less than `amount` once the daily limit is reached. */
export function earn(profile: Earner, amount: number, today: string) {
  const before = profile.earnDay === today ? (profile.earnToday ?? 0) : 0
  const granted = Math.max(0, Math.min(amount, DAILY_COIN_LIMIT - before))
  if (!granted) return { granted, fields: {} }
  return { granted, fields: { coin: profile.coin + granted, earnDay: today, earnToday: before + granted } }
}

/** Coins lost for every wrong answer, until the task is solved. The balance never goes below zero. */
export const WRONG_ANSWER_COST = 2

/** Coins for every hint the learner opens. At zero coins hints are free, so nobody gets stuck. */
export const HINT_COST = 1

export const coinsLost = (balance: number, cost = WRONG_ANSWER_COST) => Math.max(0, Math.min(cost, balance))

/** Pay for randomly generated tasks (src/ui/randomScenario.ts). */
export const DRILL_REWARDS = {
  choice: { coin: 12, areaToken: 5 },
  listening: { coin: 14, areaToken: 6 },
  fillBlank: { coin: 15, areaToken: 6 },
  objectName: { coin: 14, areaToken: 6 },
  dialogue: { coin: 18, areaToken: 8 },
  speaking: { coin: 18, areaToken: 8 },
}
