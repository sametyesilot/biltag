import {
  applyComebackBonus,
  clearAreaDustAfterTask,
  shouldShowInactivityReminder,
  type ActivityTimestamp,
} from './streak.ts'
import { visitArea } from '../firebase/visit.ts'
import { writeStats, commitCost, commitResult, payCost, recordTaskResult, type PendingCost, type PendingResult } from '../firebase/stats.ts'
import { ECONOMY_ERROR_TR, applyBonuses, buyItem, placeItem, computePower } from './economy.ts'
import { useEffect, useState } from 'react'
import { doc, getDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { services, useAuth, watchProfile } from '../firebase/client.ts'
import { totals } from '../firebase/leaderboard.ts'
import { updateMyPresence, useSession } from '../multiplayer/room.ts'
import { awaitVerdict, opponentOf, serverNow } from '../multiplayer/duel.ts'
import { calculateDuelReward, type DuelOutcome } from './duelRewards.ts'
import { applyDuelResult, duelDay, duelStatsToday, emptyDuelStats } from './duelStats.ts'
import { DRILL_REWARDS, HINT_COST, WRONG_ANSWER_COST, earn, nextStreak, shownStreak } from './earnings.ts'
import { SessionChangedError, isRefused, outbox } from '../offline/index.ts'
import { taskReward } from './tasks.ts'
import { contentLevel } from './level.ts'
import type {
  UserLevel,
  AreaDef,
  AreaId,
  DuelDef,
  DuelSession,
  LeaderboardEntry,
  Reward,
  UserArea,
  UserDuelStats,
  UserProfile,
} from '../types/index.ts'

type Action =
  | { type: 'solve'; scenario: string; index: number }
  | { type: 'buy'; item: string }
  | { type: 'place'; item: string; slot: string }
  | { type: 'exam'; score: number }
  | { type: 'practice'; outcome: DuelOutcome }
  | { type: 'drill'; task: keyof typeof DRILL_REWARDS }
type State = { comebackFrom?: ActivityTimestamp | null; coin: number; streak: number; area: UserArea }
type Pending = { areaId: AreaId; action: Action }

/** The saved position moved on (another tab or device solved it), so this attempt can never be saved. */
class StaleTaskError extends Error {}
/** Rewards a day for work without task records; each has its own event document. */
const DAILY_REWARDS = { exam: 1, practice: 3 }
export const emptyArea = (): UserArea => ({
  tokens: 0,
  power: 0,
  placed: {},
  owned: [],
  completedScenarios: [],
})

export const examReward = (score: number): Reward => ({
  coin: Math.max(15, Math.round(score * 0.4)),
  areaToken: Math.max(4, Math.round(score * 0.12)),
})

export function advance(def: AreaDef, state: State, action: Action, now = Date.now()) {
  let area = { ...state.area, completedScenarios: [...state.area.completedScenarios] }
  let coin = state.coin
  let earned = 0
  if (action.type === 'solve') {
    const scenario = def.scenarios.find((s) => s.id === action.scenario)
    const task = scenario?.tasks[action.index]
    if (!scenario || !task) throw new Error('Görev bulunamadı.')
    area = clearAreaDustAfterTask(area)
    const base = taskReward(task.reward, area, def.items)
    const reward =
      state.comebackFrom != null ? applyComebackBonus(base, state.comebackFrom, true, now) : base
    coin += reward.coin
    earned = reward.areaToken
    area.tokens += earned
    if (action.index === scenario.tasks.length - 1 && !area.completedScenarios.includes(scenario.id)) {
      area.completedScenarios.push(scenario.id)
    }
  } else if (action.type === 'drill') {
    const reward = applyBonuses(DRILL_REWARDS[action.task], area, def.items)
    coin += reward.coin
    earned = reward.areaToken
    area.tokens += earned
  } else if (action.type === 'exam' || action.type === 'practice') {
    const reward =
      action.type === 'exam'
        ? applyBonuses(examReward(action.score), area, def.items)
        : calculateDuelReward({
            outcome: action.outcome,
            fullRewardsToday: 0,
            pairRewardsToday: 0,
            areaState: area,
            items: def.items,
          }).reward
    coin += reward.coin
    earned = reward.areaToken
    area.tokens += earned
  } else {
    const item = def.items.find((it) => it.id === action.item)
    if (!item) throw new Error('Eşya bulunamadı.')
    if (action.type === 'buy') {
      if (area.owned.includes(item.id)) throw new Error('Zaten alındı.')
      const result = buyItem(state, area, item)
      if (!result.ok) throw new Error(ECONOMY_ERROR_TR[result.error])
      area = result.value.areaState
      coin = result.value.user.coin
    } else {
      const result = placeItem(area, action.slot, item.id, def)
      if (!result.ok) throw new Error(ECONOMY_ERROR_TR[result.error])
      area = result.value
      area.power = computePower(area, def.items)
    }
  }
  return { area, coin, earned, streak: state.streak }
}

export async function commitProgress(uid: string, def: AreaDef, action: Action, id: string) {
  const { db, auth } = services()
  if (auth.currentUser?.uid !== uid) throw new SessionChangedError()
  const user = doc(db, 'users', uid)
  const area = doc(user, 'areas', def.id)
  const board = doc(db, 'leaderboard', def.id, 'entries', uid)
  const global = doc(db, 'leaderboard', 'global', 'entries', uid)
  const today = duelDay(await serverNow())
  const eventIds =
    action.type === 'exam' || action.type === 'practice'
      ? Array.from({ length: DAILY_REWARDS[action.type] }, (_, i) => [action.type, today, i].join('-'))
      : [id]
  return runTransaction(db, async (tx) => {
    const events = await Promise.all(eventIds.map((name) => tx.get(doc(user, 'events', name))))
    const event = events.find((snapshot) => !snapshot.exists())?.ref
    if (!event) return
    const [u, a, b, g] = await Promise.all([user, area, board, global].map((r) => tx.get(r)))
    const profile = u.data() as UserProfile
    const previous = (b.data() as LeaderboardEntry) ?? { power: 0, earned: 0 }
    const aggregate = (g.data() as LeaderboardEntry) ?? { power: 0, earned: 0 }
    const task =
      action.type === 'solve'
        ? def.scenarios.find((s) => s.id === action.scenario)?.tasks[action.index]
        : null
    const word = task?.type === 'objectName' || task?.type === 'fillBlank' ? task.answer[0] : null
    if (action.type === 'solve') {
      if (!task) throw new Error('Görev bulunamadı.')
      const run = doc(user, 'runs', def.id + ':' + action.scenario)
      const cursor = (await tx.get(run)).data()?.next ?? 0
      if (cursor !== action.index) throw new StaleTaskError('Bu görev başka bir sekmede ya da cihazda ilerlemiş.')
      const count = def.scenarios.find((s) => s.id === action.scenario)?.tasks.length
      const at = Number(id.split('-')[0]) || Date.now()
      await writeStats(
        tx,
        uid,
        {
          areaId: def.id,
          scenarioId: action.scenario,
          taskIndex: action.index,
          taskType: task.type,
          correct: true,
          word: word ?? undefined,
        },
        at,
      )
      tx.set(run, { next: action.index + 1 === count ? 0 : action.index + 1 })
    }
    const priorActivity =
      profile.comebackFrom ??
      (shouldShowInactivityReminder(profile.lastActiveAt) ? profile.lastActiveAt : null)
    const next = advance(
      def,
      { ...profile, streak: shownStreak(profile, today), comebackFrom: priorActivity, area: (a.data() as UserArea) ?? emptyArea() },
      action,
    )
    const gain = next.coin - profile.coin
    const { granted, fields } = earn(profile, gain, today)
    if (gain > 0) {
      next.coin = profile.coin + granted
      if (!granted) {
        next.area.tokens -= next.earned
        next.earned = 0
      }
    }
    const active = action.type !== 'buy' && action.type !== 'place'
    const streak = active ? nextStreak(profile, today, streakShield(next.area, def)) : null
    const points = { power: next.area.power, earned: previous.earned + next.earned }
    const displayName = profile.displayName
    tx.update(user, {
      coin: next.coin,
      ...fields,
      ...streak,
      lastActiveAt: serverTimestamp(),
      comebackFrom: action.type === 'solve' ? null : priorActivity,
    })
    tx.set(area, { ...next.area, lastVisitedAt: serverTimestamp() })
    tx.set(board, { ...points, score: points.power + points.earned, displayName })
    const total = totals(aggregate, previous, points)
    tx.set(global, { ...total, displayName })
    tx.set(
      doc(user, 'summary', 'current'),
      {
        power: total.power,
        displayName,
        level: profile.level,
        streak: streak?.streak ?? shownStreak(profile, today),
        lastActiveAt: serverTimestamp(),
      },
      { merge: true },
    )
    tx.set(event, {
      kind: action.type,
      word: word ?? null,
      areaId: def.id,
      earned: next.earned,
      ts: serverTimestamp(),
    })
    return { ...next, reward: { coin: gain > 0 ? granted : 0, areaToken: next.earned } }
  })
}

/** Days a placed item keeps the streak alive. */
function streakShield(area: UserArea, def: AreaDef) {
  const placed = new Set(Object.values(area.placed))
  const shields = def.items.map((item) =>
    placed.has(item.id) && item.effect?.type === 'streakShield' ? item.effect.value : 0,
  )
  return Math.min(1, Math.max(0, ...shields))
}

export interface DuelSettlement {
  outcome: DuelOutcome | 'void' | 'disputed'
  awarded: boolean
  limit: 'daily' | 'pair' | null
  reward: Reward
  /** Missing when the duel was not counted at all. */
  rating?: number
  ratingChange: number
}

async function commitDuel(uid: string, duel: DuelSession, outcome: DuelOutcome, def: AreaDef) {
  const { db, auth } = services()
  if (auth.currentUser?.uid !== uid) throw new SessionChangedError()
  const rival = opponentOf(duel, uid)
  const user = doc(db, 'users', uid)
  const receipt = doc(user, 'duelReceipts', duel.id)
  const record = doc(user, 'duel', 'stats')
  const area = doc(user, 'areas', def.id)
  const board = doc(db, 'leaderboard', def.id, 'entries', uid)
  const global = doc(db, 'leaderboard', 'global', 'entries', uid)
  const day = duelDay(await serverNow())
  const settled = (data: unknown): DuelSettlement => {
    const { outcome, awarded, limit, reward, rating, ratingChange } = data as DuelSettlement
    return { outcome, awarded, limit, reward, rating, ratingChange }
  }
  return runTransaction(db, async (tx): Promise<DuelSettlement> => {
    const earlier = (await tx.get(receipt)).data()
    if (earlier) return settled(earlier)
    const [u, r, a, b, g] = await Promise.all([user, record, area, board, global].map((ref) => tx.get(ref)))
    const profile = u.data() as UserProfile
    const { displayName } = profile
    const state = (a.data() as UserArea) ?? emptyArea()
    const stats = duelStatsToday((r.data() as UserDuelStats) ?? emptyDuelStats(), day)
    const next = applyDuelResult(stats, outcome, rival, day)
    const { awarded, limit, reward: full } = calculateDuelReward({
      outcome,
      fullRewardsToday: stats.dayCount,
      pairRewardsToday: stats.pairCounts[rival] ?? 0,
      areaState: state,
      items: def.items,
    })
    const { granted, fields } = earn(profile, full.coin, day)
    const reward = granted ? { ...full, coin: granted } : { coin: 0, areaToken: 0 }
    const result: DuelSettlement = {
      outcome,
      awarded,
      limit,
      reward,
      rating: next?.rating ?? stats.rating,
      ratingChange: next ? next.rating - stats.rating : 0,
    }
    tx.set(receipt, { ...result, areaId: def.id, opponentUid: rival, ts: serverTimestamp() })
    if (next) {
      tx.set(record, { ...next, lastDuelId: duel.id })
      tx.set(doc(db, 'leaderboard', 'duel', 'entries', uid), {
        displayName,
        rating: next.rating,
        wins: next.wins,
      })
      if (next.wins > 0) tx.set(doc(user, 'badges', 'duel'), { count: next.wins })
    }
    if (result.awarded) {
      const previous = (b.data() as LeaderboardEntry) ?? { power: 0, earned: 0 }
      const aggregate = (g.data() as LeaderboardEntry) ?? { power: 0, earned: 0 }
      const points = { power: state.power, earned: previous.earned + reward.areaToken }
      const streak = nextStreak(profile, day, streakShield(state, def))
      tx.update(user, { ...fields, ...streak, lastActiveAt: serverTimestamp() })
      tx.set(doc(user, 'summary', 'current'), { streak: streak.streak }, { merge: true })
      tx.set(area, { ...state, tokens: state.tokens + reward.areaToken }, { merge: true })
      tx.set(board, { ...points, score: points.power + points.earned, displayName })
      tx.set(global, { ...totals(aggregate, previous, points), displayName })
    }
    return result
  }).catch(async (error) => {
    // A second tab may have settled it meanwhile; the rules then refuse this attempt.
    const earlier = (await getDoc(receipt)).data()
    if (earlier) return settled(earlier)
    throw error
  })
}

/**
 * Pays a closed duel exactly once, however often it is called. Both clients must have reported
 * the same scores. Safe to retry when it rejects because the opponent has not confirmed yet.
 */
export async function settleDuel(
  duelId: string,
  preset?: { area: AreaDef; duel: DuelDef },
): Promise<DuelSettlement> {
  const uid = services().auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const { outcome, duel } = await awaitVerdict(duelId, preset?.duel)
  if (outcome === 'void' || outcome === 'disputed') {
    return { outcome, awarded: false, limit: null, reward: { coin: 0, areaToken: 0 }, ratingChange: 0 }
  }
  const def = preset?.area ?? (await import('./areaLoader.ts')).loadArea(duel.areaId)
  const result = await commitDuel(uid, duel, outcome, def)
  // Receipts make these idempotent too, so a retry after a lost connection fills the gaps.
  const answers = Object.entries(duel.answers[uid] ?? {})
  if (answers.length) {
    const content = preset?.duel ?? (await (await import('./duelLoader.ts')).loadDuel(duel.areaId))
    for (const [roundId, { choice }] of answers) {
      const option = content.rounds.find((round) => round.id === roundId)?.options[choice]
      if (!option) continue
      await commitResult(uid, ['duel', duelId, roundId].join('-'), {
        result: { areaId: duel.areaId, taskType: 'dialogue', correct: option.quality >= 2 },
        at: duel.createdAt,
      })
    }
  }
  return result
}

/** Entries the server refused since the page was opened. They are tried again after a reload, not on every save. */
const refusedBefore = new Map<string, unknown>()

/**
 * Sends the waiting work. `stale` entries can never be saved and are dropped;
 * `refused` entries wait for the next visit. Neither holds up the rest.
 */
export async function syncProgress(uid: string, storage?: Storage) {
  const stale: string[] = []
  // A story goes task by task: after a refused one, its next tasks have to wait too.
  const blocked = new Map<string, unknown>()
  const refused = await outbox<Pending | PendingResult | PendingCost>(uid, storage).flush(async (id, pending) => {
    const story = 'action' in pending && pending.action.type === 'solve' ? pending.areaId + ':' + pending.action.scenario : null
    const earlier = refusedBefore.get(id) ?? (story && blocked.get(story))
    try {
      if (earlier) throw earlier
      if ('result' in pending) return await commitResult(uid, id, pending)
      if ('cost' in pending) return await commitCost(uid, id, pending)
      const { loadArea } = await import('./areaLoader.ts')
      await commitProgress(uid, loadArea(pending.areaId), pending.action, id)
    } catch (error) {
      if (error instanceof StaleTaskError) {
        stale.push(id)
        return
      }
      if (isRefused(error)) {
        refusedBefore.set(id, error)
        if (story) blocked.set(story, error)
      }
      throw error
    }
  })
  return { stale, refused }
}

/** The next task of every scenario in the area: the saved position plus work still waiting to be sent. */
function nextTasks(def: AreaDef, saved: Record<string, number>, waiting: (Pending | PendingResult | PendingCost)[]) {
  return Object.fromEntries(
    def.scenarios.map(({ id, tasks }) => {
      let next = saved[id] ?? 0
      for (const entry of waiting) {
        if (!('action' in entry) || entry.areaId !== def.id || entry.action.type !== 'solve') continue
        if (entry.action.scenario === id && entry.action.index === next) next = (next + 1) % tasks.length
      }
      return [id, Math.min(next, tasks.length - 1)]
    }),
  )
}

export const WELCOME_COINS = 30
/**
 * Returns the saved level. Published rules from before C1 and C2 refuse those two; the learner then gets B2
 * instead of being stuck on the test.
 */
export async function savePlacementLevel(level: UserLevel): Promise<UserLevel> {
  try {
    await writeLevel(level)
    return level
  } catch (e) {
    if (contentLevel(level) === level || (e as { code?: string }).code !== 'permission-denied') throw e
    await writeLevel(contentLevel(level))
    return contentLevel(level)
  }
}

async function writeLevel(level: UserLevel) {
  const { auth, db } = services()
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const user = doc(db, 'users', uid)
  const today = duelDay(await serverNow())
  await runTransaction(db, async (tx) => {
    const profile = (await tx.get(user)).data() as UserProfile
    // Only the first test pays the welcome reward.
    const { fields } = earn(profile, profile.level ? 0 : WELCOME_COINS, today)
    tx.update(user, { level, ...fields })
    tx.set(doc(user, 'summary', 'current'), { level }, { merge: true })
  })
}

export function useAreaProgress(areaId: AreaId) {
  const { user } = useAuth()
  const uid = user?.uid
  const room = useSession()
  const [profile, setProfile] = useState<UserProfile>()
  const [area, setArea] = useState<UserArea>(emptyArea)
  const [next, setNext] = useState<{ key: string; tasks: Record<string, number> }>()
  const [error, setError] = useState<Error | null>(null)
  useEffect(() => {
    setProfile(undefined)
    setArea(emptyArea())
    if (!user || !uid) return
    const ref = doc(services().db, 'users', uid)
    const visit = () => {
      if (navigator.onLine) void visitArea(uid, areaId).catch(setError)
    }
    visit()
    window.addEventListener('online', visit)
    const stop = watchProfile(user, setProfile, setError)
    const stopArea = onSnapshot(
      doc(ref, 'areas', areaId),
      (s) => setArea((s.data() as UserArea) ?? emptyArea()),
      setError,
    )
    return () => {
      stop()
      stopArea()
      window.removeEventListener('online', visit)
    }
  }, [user, uid, areaId])
  // Where each scenario was left. Read once per visit; the task panel counts on from there.
  useEffect(() => {
    if (!uid) return
    const key = uid + areaId
    let gone = false
    void (async () => {
      const { loadArea } = await import('./areaLoader.ts')
      const def = loadArea(areaId)
      const saved: Record<string, number> = {}
      const runs = doc(services().db, 'users', uid)
      await Promise.all(
        def.scenarios.map(async ({ id }) => {
          const run = await getDoc(doc(runs, 'runs', areaId + ':' + id)).catch(() => undefined)
          saved[id] = run?.data()?.next ?? 0
        }),
      )
      const tasks = nextTasks(def, saved, outbox<Pending | PendingResult | PendingCost>(uid).list())
      if (!gone) setNext({ key, tasks })
    })().catch(setError)
    return () => {
      gone = true
    }
  }, [uid, areaId])
  useEffect(() => {
    if (room?.areaId === areaId && room.uid === uid && profile) {
      void updateMyPresence({ power: area.power, placed: area.placed, level: profile.level }).catch(
        setError,
      )
    }
  }, [area, areaId, room, uid, profile])
  async function submit(action: Action) {
    if (!uid) throw new Error('Giriş gerekli.')
    const id = Date.now() + '-' + crypto.randomUUID()
    if (action.type === 'solve') {
      outbox<Pending>(uid).add(id, { areaId, action })
      if (!navigator.onLine) return
      const { stale, refused } = await syncProgress(uid)
      if (refused.has(id)) throw refused.get(id)
      if (stale.includes(id)) throw new StaleTaskError('Bu görev başka bir sekmede ya da cihazda ilerlemiş. Sayfayı yenile.')
      return
    }
    if (!navigator.onLine) throw new Error('Bunun için internet bağlantısı gerekli.')
    const { loadArea } = await import('./areaLoader.ts')
    return commitProgress(uid, loadArea(areaId), action, id)
  }
  return {
    area,
    coin: profile?.coin ?? 0,
    showInactivityReminder:
      !!profile &&
      (!!profile.comebackFrom ||
        (!!profile.lastActiveAt && shouldShowInactivityReminder(profile.lastActiveAt))),
    loading: !profile || next?.key !== (uid ?? '') + areaId,
    nextTasks: next?.tasks,
    error,
    recordError: (taskType: PendingResult['result']['taskType'], word?: string) =>
      recordTaskResult({ areaId, taskType, correct: false, word, penalty: WRONG_ANSWER_COST }),
    payForHint: () => payCost(areaId, HINT_COST),
    completeTask: (scenario: string, index: number) => submit({ type: 'solve', scenario, index }),
    buyItem: (item: string) => submit({ type: 'buy', item }),
    placeItem: (slot: string, item: string) => submit({ type: 'place', slot, item }),
    finishDrill: async (task: keyof typeof DRILL_REWARDS, word?: string): Promise<Reward> => {
      const saved = await submit({ type: 'drill', task })
      void recordTaskResult({ areaId, taskType: task, correct: true, word }).catch(() => {})
      return saved?.reward ?? { coin: 0, areaToken: 0 }
    },
    /** Undefined when today's rewards of this kind are used up. */
    finishExam: async (score: number) => (await submit({ type: 'exam', score }))?.reward,
    finishPractice: async (outcome: DuelOutcome) => (await submit({ type: 'practice', outcome }))?.reward,
    setStatus: (status: 'idle' | 'solving', taskId?: string) =>
      room?.areaId === areaId
        ? updateMyPresence(taskId ? { status, taskId } : { status })
        : Promise.resolve(),
  }
}
