import type { DuelDef, DuelSession } from '../types/duel.ts'
import { resolveDuelWinner, scoreDuelAnswer, selectDuelRoundIds } from '../game/duel.ts'
import type { UserProfile } from '../types/index.ts'

// Pure duel timing and scoring. database.rules.json enforces the same numbers.
export const INVITE_MS = 15_000
/** Whole seconds left to answer; never more than the full time, whatever the clock estimate says. */
export const inviteSecondsLeft = (expiresAt: number, now: number) =>
  Math.ceil(Math.min(INVITE_MS, Math.max(0, expiresAt - now)) / 1000)
export const COUNTDOWN_MS = 3_000
export const REVEAL_MS = 1_500
export const LATE_MS = 2_000
export const FORFEIT_MS = 10_000
export const INVITES_PER_MINUTE = 5
export const DUEL_ROUNDS = 5

export type DuelStep = { type: 'expire' | 'start' | 'advance' | 'finish' | 'forfeit'; at: number }

export const opponentOf = (duel: Pick<DuelSession, 'hostUid' | 'guestUid'>, uid: string) =>
  duel.hostUid === uid ? duel.guestUid : duel.hostUid
export const isOver = (duel: Pick<DuelSession, 'status'>) =>
  !['invited', 'countdown', 'active'].includes(duel.status)

/** Realtime Database drops nulls, empty maps and may return arrays as maps. */
export function normalizeDuel(id: string, value: Partial<DuelSession>): DuelSession {
  return {
    ...(value as DuelSession),
    id,
    roundIds: Object.values(value.roundIds ?? {}),
    round: value.round ?? 0,
    answers: value.answers ?? {},
    scores: value.scores ?? {},
    winnerUid: value.winnerUid ?? null,
  }
}

/** The database rules refuse to close a chat duel earlier than this. */
export const CHAT_MIN_MS = 30_000
/** Time limit of a chat duel: enough for ten messages in turn, whatever the role card says. */
export const chatSeconds = (cardSec = 60) => Math.max(240, cardSec)

function roundSeconds(duel: DuelSession, def: DuelDef) {
  const id = duel.roundIds[duel.round]
  return duel.mode === 'chat'
    ? chatSeconds(def.roleCards.find((card) => card.id === id)?.durationSec)
    : (def.rounds.find((round) => round.id === id)?.timeLimitSec ?? 15)
}

/** The next thing this client is responsible for, and when (server time). Null means: just wait. */
export function nextStep(duel: DuelSession, uid: string, def: DuelDef): DuelStep | null {
  const host = duel.hostUid === uid
  if (duel.status === 'invited') return host ? { type: 'expire', at: duel.expiresAt } : null
  if (isOver(duel)) return null
  const started = duel.roundStartedAt ?? 0
  const gone = duel.gone?.[opponentOf(duel, uid)]
  const forfeit: DuelStep | null = gone ? { type: 'forfeit', at: gone + FORFEIT_MS } : null
  if (!host) return forfeit
  let step: DuelStep
  if (duel.status === 'countdown') step = { type: 'start', at: started + COUNTDOWN_MS }
  else {
    const id = duel.roundIds[duel.round]
    const given = [duel.hostUid, duel.guestUid].map((who) => duel.answers[who]?.[id]?.ms)
    const limit = roundSeconds(duel, def) * 1000
    const both = given.every((ms) => ms !== undefined)
    step = {
      type: duel.round + 1 < duel.roundCount ? 'advance' : 'finish',
      at: started + (both ? Math.min(Math.max(...(given as number[])), limit) + REVEAL_MS : limit + LATE_MS),
    }
  }
  return forfeit && forfeit.at < step.at ? forfeit : step
}

/** Both clients run this on the raw answers, so neither has to trust the stored totals. */
export function tallyDuel(duel: DuelSession, def: DuelDef): Record<string, number> {
  const total = (uid: string) =>
    duel.roundIds.reduce((sum, id) => {
      const answer = duel.answers[uid]?.[id]
      const round = def.rounds.find((item) => item.id === id)
      const option = answer && round?.options[answer.choice]
      if (!answer || !round || !option) return sum
      return sum + scoreDuelAnswer(option.quality, round.timeLimitSec - answer.ms / 1000, round.timeLimitSec)
    }, 0)
  return { [duel.hostUid]: total(duel.hostUid), [duel.guestUid]: total(duel.guestUid) }
}

export function winnerOf(duel: DuelSession, scores: Record<string, number>): string | null {
  const side = resolveDuelWinner(scores[duel.hostUid] ?? 0, scores[duel.guestUid] ?? 0)
  if (side !== 'draw') return side === 'host' ? duel.hostUid : duel.guestUid
  // Equal points: the shorter total answering time wins; a missed round counts as a full one.
  const time = (uid: string) =>
    duel.roundIds.reduce((sum, id) => sum + Math.min(duel.answers[uid]?.[id]?.ms ?? 15_000, 15_000), 0)
  const gap = duel.mode === 'chat' ? 0 : time(duel.hostUid) - time(duel.guestUid)
  return gap === 0 ? null : gap < 0 ? duel.hostUid : duel.guestUid
}

const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const
type Level = UserProfile['level'] | undefined
/** Fairness: rounds (or the role card) sit as close as possible to the weaker player's level. */
export function pickRounds(def: DuelDef, mode: DuelSession['mode'], seed: string, a: Level, b: Level): string[] {
  const rank = (level: Level) => (level ? LEVELS.indexOf(level) : 0)
  const target = Math.min(rank(a), rank(b))
  const pool = mode === 'chat' ? def.roleCards : def.rounds
  const distance = new Map(pool.map((item) => [item.id, Math.abs(rank(item.level) - target)]))
  return selectDuelRoundIds({ rounds: pool as DuelDef['rounds'] }, seed, pool.length)
    .sort((x, y) => distance.get(x)! - distance.get(y)!)
    .slice(0, mode === 'chat' ? 1 : DUEL_ROUNDS)
}
