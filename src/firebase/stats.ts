import { recordTaskAttempt, type AdaptiveUser } from '../game/adaptive.ts'
import { useEffect, useState } from 'react'
import {
  doc,
  increment,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Transaction,
} from 'firebase/firestore'
import { coinsLost } from '../game/earnings.ts'
import { services, useAuth } from './client.ts'
import { SessionChangedError, outbox } from '../offline/index.ts'
import type { SkillType, TaskResult, UserProfile, UserStats } from '../types/index.ts'

const skills: Record<TaskResult['taskType'], SkillType> = {
  choice: 'reading',
  reading: 'reading',
  listening: 'listening',
  dialogue: 'dialogue',
  speaking: 'dialogue',
  objectName: 'vocabulary',
  fillBlank: 'vocabulary',
  vocabulary: 'vocabulary',
}
const day = 86400000
export function emptyStats(): UserStats {
  return {
    byType: {
      reading: { ok: 0, total: 0 },
      listening: { ok: 0, total: 0 },
      vocabulary: { ok: 0, total: 0 },
      dialogue: { ok: 0, total: 0 },
    },
    wrongWords: [],
    lastActiveAt: 0,
  }
}
function cleanWord(word?: string) {
  const value = word?.normalize('NFKC').trim().toLowerCase()
  return value && value.length <= 80 && !/^__.*__$/.test(value) ? value : undefined
}
export function addResult(stats: UserStats, result: TaskResult, at: number): UserStats {
  const skill = skills[result.taskType]
  const { ok, total } = stats.byType[skill]
  const word = cleanWord(result.word)
  let wrongWords = stats.wrongWords
  if (word) {
    const previous = wrongWords.find((item) => item.word === word)
    if (previous || !result.correct) {
      const priorDelay = previous ? previous.nextReviewAt - previous.lastAt : 0
      const delay = !result.correct ? day : priorDelay <= day ? 3 * day : 7 * day
      const lastAt = Math.max(previous?.lastAt ?? 0, at)
      wrongWords = [
        {
          word,
          count: (previous?.count ?? 0) + Number(!result.correct),
          lastAt,
          nextReviewAt: lastAt + delay,
        },
        ...wrongWords.filter((item) => item.word !== word),
      ].slice(0, 1000)
    }
  }
  return {
    byType: { ...stats.byType, [skill]: { ok: ok + Number(result.correct), total: total + 1 } },
    wrongWords,
    lastActiveAt: Math.max(stats.lastActiveAt, at),
  }
}

// Call before any transaction writes so Firestore retries include the current counters.
export async function writeStats(tx: Transaction, uid: string, result: TaskResult, at: number) {
  const user = doc(services().db, 'users', uid)
  const ref = doc(user, 'stats', 'summary')
  const adaptive = doc(user, 'stats', 'adaptive')
  const [before, history] = await Promise.all([tx.get(ref), tx.get(adaptive)])
  const prior = before.data() as UserStats | undefined
  const word = cleanWord(result.word)
  const taskType =
    result.taskType === 'vocabulary'
      ? 'objectName'
      : result.taskType === 'reading'
        ? 'choice'
        : result.taskType
  const next = recordTaskAttempt(
    { level: null, ...history.data() },
    {
      taskType,
      correct: result.correct,
      at,
      ...(result.scenarioId ? { scenarioId: result.scenarioId } : {}),
      ...(result.taskIndex !== undefined ? { taskIndex: result.taskIndex } : {}),
      ...(word ? (result.correct ? { reviewedWord: word } : { wrongWords: [word] }) : {}),
    },
  )
  tx.set(adaptive, {
    attempts: next.attempts?.slice(-250) ?? [],
    reviewQueue: next.reviewQueue?.slice(-1000) ?? [],
  })
  tx.set(ref, addResult(prior ?? emptyStats(), result, at))
  if (!result.correct && word) {
    tx.set(
      doc(user, 'summary', 'current'),
      { mistakes: { [word]: increment(1) }, lastActiveAt: serverTimestamp() },
      { merge: true },
    )
  }
}

export type PendingResult = { result: TaskResult; at: number }
export async function commitResult(uid: string, id: string, { result, at }: PendingResult) {
  const { db, auth } = services()
  if (auth.currentUser?.uid !== uid) throw new SessionChangedError()
  const user = doc(db, 'users', uid)
  const receipt = doc(user, 'statReceipts', id)
  await runTransaction(db, async (tx) => {
    if ((await tx.get(receipt)).exists()) return
    const profile = result.penalty ? ((await tx.get(user)).data() as UserProfile | undefined) : undefined
    await writeStats(tx, uid, result, at)
    const lost = profile ? coinsLost(profile.coin, result.penalty) : 0
    if (profile && lost) tx.update(user, { coin: profile.coin - lost })
    tx.set(receipt, { areaId: result.areaId, ts: serverTimestamp() })
  })
}

/** Coins paid for something that is not an answer, such as a hint. */
export type PendingCost = { cost: number; areaId: TaskResult['areaId']; at: number }
export async function commitCost(uid: string, id: string, { cost, areaId }: PendingCost) {
  const { db, auth } = services()
  if (auth.currentUser?.uid !== uid) throw new SessionChangedError()
  const user = doc(db, 'users', uid)
  const receipt = doc(user, 'statReceipts', id)
  await runTransaction(db, async (tx) => {
    if ((await tx.get(receipt)).exists()) return
    const profile = (await tx.get(user)).data() as UserProfile | undefined
    const lost = profile ? coinsLost(profile.coin, cost) : 0
    if (profile && lost) tx.update(user, { coin: profile.coin - lost })
    tx.set(receipt, { areaId, ts: serverTimestamp() })
  })
}

/**
 * Saves one entry at once, whatever else is waiting in the queue. The queue keeps it until it is saved,
 * and its receipt makes sure that it counts only once.
 */
async function saveNow<T>(uid: string, at: number, entry: T, commit: (uid: string, id: string, entry: T) => Promise<void>) {
  const id = at + '-' + crypto.randomUUID()
  if (typeof window === 'undefined') return commit(uid, id, entry)
  const queue = outbox<T>(uid)
  queue.add(id, entry)
  if (!navigator.onLine) return
  await commit(uid, id, entry)
  queue.remove(id)
}

export async function recordTaskResult(result: TaskResult) {
  const uid = services().auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const at = Date.now()
  return saveNow<PendingResult>(uid, at, { result, at }, commitResult)
}

export async function payCost(areaId: TaskResult['areaId'], cost: number) {
  const uid = services().auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const at = Date.now()
  return saveNow<PendingCost>(uid, at, { cost, areaId, at }, commitCost)
}

export function useUserStats(): UserStats {
  const uid = useAuth().user?.uid
  const [snapshot, setSnapshot] = useState<{ uid: string; stats: UserStats }>()
  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      doc(services().db, 'users', uid, 'stats', 'summary'),
      (s) => {
        setSnapshot({ uid, stats: (s.data() as UserStats | undefined) ?? emptyStats() })
      },
      () => setSnapshot(undefined),
    )
  }, [uid])
  return snapshot && snapshot.uid === uid ? snapshot.stats : emptyStats()
}

export function useAdaptiveUser(): AdaptiveUser {
  const uid = useAuth().user?.uid
  const [current, setCurrent] = useState<{ uid: string; data: AdaptiveUser }>()
  useEffect(() => {
    if (!uid) return
    const user = doc(services().db, 'users', uid)
    let data: AdaptiveUser = { level: null, attempts: [], reviewQueue: [] }
    const publish = (patch: Partial<AdaptiveUser>) => {
      data = { ...data, ...patch }
      setCurrent({ uid, data })
    }
    const stop = onSnapshot(user, (s) => publish({ level: s.data()?.level ?? null }))
    const unsubscribe = onSnapshot(doc(user, 'stats', 'adaptive'), (s) =>
      publish(s.data() ?? { attempts: [], reviewQueue: [] }),
    )
    return () => {
      stop()
      unsubscribe()
    }
  }, [uid])
  return current && current.uid === uid ? current.data : { level: null, attempts: [], reviewQueue: [] }
}
