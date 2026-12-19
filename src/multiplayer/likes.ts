import { useCallback, useEffect, useState } from 'react'
import { onValue, ref, set } from 'firebase/database'
import { services, useAuth } from '../firebase/client.ts'
import { useSession } from './room.ts'

type Likes = Record<string, readonly string[]>

/** Likes of everyone seated in the current room. RTDB keeps likes/{toUid}/{fromUid}: true, so one per person. */
export function useRoomLikes() {
  const uid = useAuth().user?.uid
  const session = useSession()
  const [likes, setLikes] = useState<Likes>({})
  useEffect(() => {
    setLikes({})
    if (!uid || !session) return
    const db = services().realtime
    const stops = new Map<string, () => void>()
    const stopSeats = onValue(
      ref(db, session.path + '/seats'),
      (seats) => {
        const present = new Set(Object.values((seats.val() ?? {}) as Record<string, string>))
        for (const [who, stop] of stops) {
          if (present.has(who)) continue
          stop()
          stops.delete(who)
        }
        for (const who of present) {
          if (stops.has(who)) continue
          stops.set(
            who,
            onValue(
              ref(db, 'likes/' + who),
              (s) => setLikes((old) => ({ ...old, [who]: Object.keys(s.val() ?? {}) })),
              (error) => console.warn('Beğeniler okunamadı', error.message),
            ),
          )
        }
      },
      () => {},
    )
    return () => {
      stopSeats()
      for (const stop of stops.values()) stop()
    }
  }, [uid, session])

  const counts = Object.fromEntries(Object.entries(likes).map(([who, from]) => [who, from.length])) as Record<string, number>
  const mine: ReadonlySet<string> = new Set(Object.keys(likes).filter((who) => uid && likes[who].includes(uid)))
  const toggle = useCallback(
    async (to: string) => {
      if (!uid || to === uid) return
      await set(ref(services().realtime, 'likes/' + to + '/' + uid), likes[to]?.includes(uid) ? null : true)
    },
    [uid, likes],
  )
  return { counts, mine, toggle }
}
