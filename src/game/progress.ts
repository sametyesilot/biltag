import {
  applyComebackBonus,
  clearAreaDustAfterTask,
  shouldShowInactivityReminder,
  type ActivityTimestamp,
} from './streak.ts'
import { visitArea } from '../firebase/visit.ts'
import { writeStats, commitResult, recordTaskResult, type PendingResult } from '../firebase/stats.ts'
import { buyItem, placeItem, computePower } from './economy.ts'
import { useEffect, useState } from 'react'
import { writeBatch, doc, getDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { services, useAuth, watchProfile } from '../firebase/client.ts'
import { totals } from '../firebase/leaderboard.ts'
import { updateMyPresence, useSession } from '../multiplayer/room.ts'
import { awaitVerdict, opponentOf, serverNow } from '../multiplayer/duel.ts'
import { calculateDuelReward, type DuelOutcome } from './duelRewards.ts'
import { applyDuelResult, duelDay, duelStatsToday, emptyDuelStats } from './duelStats.ts'
import { outbox } from '../offline/index.ts'
import { taskReward } from './tasks.ts'
import type {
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
type State = { comebackFrom?: ActivityTimestamp | null; coin: number; streak: number; area: UserArea }
type Pending = { areaId: AreaId; action: Action }
export const emptyArea = (): UserArea => ({
  tokens: 0,
  power: 0,
  placed: {},
  owned: [],
  completedScenarios: [],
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
  } else {
    const item = def.items.find((it) => it.id === action.item)
    if (!item) throw new Error('Eşya bulunamadı.')
    if (action.type === 'buy') {
      if (area.owned.includes(item.id)) throw new Error('Zaten alındı.')
      const result = buyItem(state, area, item)
      if (!result.ok) throw new Error(result.error)
      area = result.value.areaState
      coin = result.value.user.coin
    } else {
      const result = placeItem(area, action.slot, item.id, def)
      if (!result.ok) throw new Error(result.error)
      area = result.value
      area.power = computePower(area, def.items)
    }
  }
  return { area, coin, earned, streak: state.streak }
}

export async function commitProgress(uid: string, def: AreaDef, action: Action, id: string) {
  const { db, auth } = services()
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti.')
  const user = doc(db, 'users', uid)
  const area = doc(user, 'areas', def.id)
  const board = doc(db, 'leaderboard', def.id, 'entries', uid)
  const global = doc(db, 'leaderboard', 'global', 'entries', uid)
  const event = doc(user, 'events', id)
  return runTransaction(db, async (tx) => {
    if ((await tx.get(event)).exists()) return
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
      if (cursor !== action.index) throw new Error('Görev sırası değişti.')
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
      { ...profile, comebackFrom: priorActivity, area: (a.data() as UserArea) ?? emptyArea() },
      action,
    )
    const points = { power: next.area.power, earned: previous.earned + next.earned }
    const displayName = profile.displayName
    tx.update(user, {
      coin: next.coin,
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
        streak: profile.streak,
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
    return next
  })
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
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti.')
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
    const { awarded, limit, reward } = calculateDuelReward({
      outcome,
      fullRewardsToday: stats.dayCount,
      pairRewardsToday: stats.pairCounts[rival] ?? 0,
      areaState: state,
      items: def.items,
    })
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
      tx.update(user, { coin: profile.coin + reward.coin, lastActiveAt: serverTimestamp() })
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

export async function syncProgress(uid: string, storage?: Storage) {
  return outbox<Pending | PendingResult>(uid, storage).flush(async (id, pending) => {
    if ('result' in pending) return commitResult(uid, id, pending)
    const { loadArea } = await import('./areaLoader.ts')
    return commitProgress(uid, loadArea(pending.areaId), pending.action, id)
  })
}

export async function savePlacementLevel(level: NonNullable<UserProfile['level']>) {
  const { auth, db } = services()
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const user = doc(db, 'users', uid)
  const batch = writeBatch(db)
  batch.update(user, { level })
  batch.set(doc(user, 'summary', 'current'), { level }, { merge: true })
  await batch.commit()
}

export function useAreaProgress(areaId: AreaId) {
  const { user } = useAuth()
  const uid = user?.uid
  const room = useSession()
  const [profile, setProfile] = useState<UserProfile>()
  const [area, setArea] = useState<UserArea>(emptyArea)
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
      if (navigator.onLine) await syncProgress(uid)
      return
    }
    if (!navigator.onLine) throw new Error('Mağaza için bağlantı gerekli.')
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
    loading: !profile,
    error,
    recordError: (taskType: PendingResult['result']['taskType'], word?: string) =>
      recordTaskResult({ areaId, taskType, correct: false, word }),
    completeTask: (scenario: string, index: number) => submit({ type: 'solve', scenario, index }),
    buyItem: (item: string) => submit({ type: 'buy', item }),
    placeItem: (slot: string, item: string) => submit({ type: 'place', slot, item }),
    setStatus: (status: 'idle' | 'solving', taskId?: string) =>
      room?.areaId === areaId
        ? updateMyPresence(taskId ? { status, taskId } : { status })
        : Promise.resolve(),
  }
}
