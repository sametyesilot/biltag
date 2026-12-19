import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { AreaId, DuelLeaderboardEntry, LeaderboardEntry } from '../types/index.ts'
import { services, useAuth } from './client.ts'

type Points = Pick<LeaderboardEntry,'power'|'earned'>
type Row = LeaderboardEntry & { uid:string }
type DuelRow = DuelLeaderboardEntry & { uid:string }
const zero = {power:0, earned:0}

export function totals(global: Points, previous: Points, next: Points) {
  const power = global.power - previous.power + next.power
  const earned = global.earned - previous.earned + next.earned
  if (![next.power,next.earned,power,earned,power+earned].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error('Geçersiz puan.')
  }
  return { power, earned, score: power + earned }
}

// Input is the cumulative area balance, never a delta or spendable tokens.
export function updateLeaderboard(areaId: AreaId, points: Points) {
  const { db,auth } = services()
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const area = doc(db,'leaderboard',areaId,'entries',uid)
  const global = doc(db,'leaderboard','global','entries',uid)
  return runTransaction(db,async tx => {
    const [old,all,profile] = await Promise.all([tx.get(area),tx.get(global),tx.get(doc(db,'users',uid))])
    const displayName = profile.get('displayName') ?? 'Misafir'
    const sum = totals((all.data() as Points) ?? zero,(old.data() as Points) ?? zero,points)
    tx.set(area,{displayName,...totals(zero,zero,points)})
    tx.set(global,{displayName,...sum})
  })
}
export function useLeaderboard(board: 'duel'): DuelRow[]
export function useLeaderboard(board?: AreaId | 'global'): Row[]
export function useLeaderboard(areaId: AreaId | 'global' | 'duel' = 'global'): Row[] | DuelRow[] {
  const { user } = useAuth()
  const [entries,setEntries] = useState<Row[]>([])
  useEffect(() => {
    setEntries([])
    if (!user) return
    const source = collection(services().db,'leaderboard',areaId,'entries')
    return onSnapshot(query(source,orderBy(areaId === 'duel' ? 'rating' : 'score','desc'),limit(50)),snap => {
      setEntries(snap.docs.map(row => ({ ...row.data() as LeaderboardEntry, uid: row.id })))
    }, () => setEntries([]))
  },[areaId,user])
  return entries
}
