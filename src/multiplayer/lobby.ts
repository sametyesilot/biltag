import { useEffect, useState } from 'react'
import { equalTo, onValue, orderByChild, query, ref } from 'firebase/database'
import { services, useAuth } from '../firebase/client.ts'
import type { AreaId, RoomPlayer } from '../types/index.ts'
import type { DuelCandidate } from '../types/duel.ts'

// areaPlayers/{uid} is written by claimSeat and updateMyPresence. It lists everyone in an
// open room without giving read access to other rooms' chat; private rooms stay out of it.
type Entry = Omit<DuelCandidate, 'uid' | 'invitable'>

/** Why a duel invitation would be refused. Solving a task does not block one: the task panel marks everyone as solving as soon as a room opens. */
export function duelBlockedReason(
  player: Pick<RoomPlayer, 'status' | 'dnd'> & { online?: boolean; uid?: string },
): string | undefined {
  if (player.online === false) return 'Çevrimdışı'
  if (player.status === 'duel') return 'Şu an düelloda'
  if (player.dnd) return 'Rahatsız edilmek istemiyor'
  return undefined
}
export const isInvitable = (player: Parameters<typeof duelBlockedReason>[0]) => !duelBlockedReason(player)

/** Everyone online except you; `invitable` is false during a duel or when they do not want one. */
export function selectCandidates(
  entries: Record<string, Entry> | null,
  self: string | undefined,
  blocked: ReadonlySet<string> = new Set(),
): DuelCandidate[] {
  return Object.entries(entries ?? {})
    .filter(([uid]) => uid !== self && !blocked.has(uid))
    .map(([uid, entry]) => ({ ...entry, uid, invitable: isInvitable(entry) }))
    .sort((a, b) => Number(b.invitable) - Number(a.invitable) || a.displayName.localeCompare(b.displayName, 'tr'))
}

/** How many people are in the open rooms of each area right now. */
export function useAreaCounts(): Partial<Record<AreaId, number>> {
  const uid = useAuth().user?.uid
  const [counts, setCounts] = useState<Partial<Record<AreaId, number>>>({})
  useEffect(() => {
    setCounts({})
    if (!uid) return
    return onValue(
      ref(services().realtime, 'areaPlayers'),
      (s) => {
        const next: Partial<Record<AreaId, number>> = {}
        for (const { areaId } of Object.values((s.val() ?? {}) as Record<string, Entry>)) next[areaId] = (next[areaId] ?? 0) + 1
        setCounts(next)
      },
      (error) => console.warn('Oda sayıları okunamadı', error.message),
    )
  }, [uid])
  return counts
}

/** Online players of one area, or of all areas when `areaId` is omitted. */
export function usePlayersInArea(areaId?: AreaId): DuelCandidate[] {
  const uid = useAuth().user?.uid
  const [entries, setEntries] = useState<Record<string, Entry> | null>(null)
  const [blocked, setBlocked] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    setEntries(null)
    if (!uid) return
    const { realtime } = services()
    const all = ref(realtime, 'areaPlayers')
    const warn = (error: Error) => console.warn('Oyuncu listesi okunamadı', error.message)
    const stop = onValue(
      areaId ? query(all, orderByChild('areaId'), equalTo(areaId)) : all,
      (s) => setEntries(s.val()),
      warn,
    )
    const stopBlocks = onValue(
      ref(realtime, 'blocks/' + uid),
      (s) => setBlocked(new Set(Object.keys(s.val() ?? {}))),
      warn,
    )
    return () => {
      stop()
      stopBlocks()
    }
  }, [areaId, uid])
  return selectCandidates(entries, uid, blocked)
}
