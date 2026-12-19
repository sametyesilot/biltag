import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { duelBadges, duelDay, duelStatsToday, emptyDuelStats } from '../game/duelStats.ts'
import type { UserDuelStats } from '../types/duel.ts'
import { services, useAuth } from './client.ts'

/** Own duel record (`users/{uid}/duel/stats`) with today's counters and win badges. */
export function useDuelStats() {
  const uid = useAuth().user?.uid
  const [saved, setSaved] = useState<{ uid: string; stats: UserDuelStats }>()
  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      doc(services().db, 'users', uid, 'duel', 'stats'),
      (s) => setSaved({ uid, stats: (s.data() as UserDuelStats | undefined) ?? emptyDuelStats() }),
      () => setSaved(undefined),
    )
  }, [uid])
  const stats = duelStatsToday(
    saved && saved.uid === uid ? saved.stats : emptyDuelStats(),
    duelDay(Date.now()),
  )
  return { stats, badges: duelBadges(stats.wins) }
}
