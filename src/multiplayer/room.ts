import {visitArea} from '../firebase/visit.ts'
import { privateRoomId } from './safety.ts'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { beforeAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { get, onDisconnect, onValue, ref, update, type Database } from 'firebase/database'
import { services, useAuth, ensureProfile } from '../firebase/index.ts'
import type { AreaId, RoomPlayer, UserArea, UserProfile } from '../types/index.ts'

const seats = [0,1,2,3,4] as const
export const freeSeat = (taken: Record<number,string>) => seats.find(i => !taken[i])
type Presence = Omit<RoomPlayer,'seat'>
type Member = RoomPlayer & { uid: string }
type Session = { uid: string; areaId: AreaId; roomId: string; path: string; seat: RoomPlayer['seat']; leave: () => Promise<void> }

// A seat and player are written together. Rules reject an occupied seat even
// when two clients read the same snapshot. Only a collision is retried.
export async function claimSeat(db: Database, areaId: AreaId, uid: string, player: Presence, invite?:string): Promise<Session> {
  for (let index = 1; ; index++) {
    const roomId = invite === undefined ? 'room-' + index : privateRoomId(invite)
    const path = 'rooms/' + areaId + '/' + roomId
    const room = ref(db,path)
    const slots = ref(db,path + '/seats')
    for (let attempt = 0; attempt < 6; attempt++) {
      const taken = (await get(slots)).val() ?? {}
      const seat = seats.find(i => taken[i] === uid) ?? freeSeat(taken)
      if (seat === undefined) {
        if (invite !== undefined) throw new Error('Özel oda dolu.')
        break
      }
      const slot = 'seats/' + seat
      const key = 'players/' + uid
      const cleanup = { [slot]: null, [key]: null }
      const disconnect = onDisconnect(room)
      try {
        await disconnect.update(cleanup)
        await update(room, { [slot]: uid, [key]: { ...player, seat } })
        return { uid, areaId, roomId, path, seat, leave: async () => {
          await update(room, cleanup)
          await disconnect.cancel()
        } }
      } catch (error) {
        await disconnect.cancel()
        const owner = (await get(slots)).child(String(seat)).val()
        if (!owner || owner === uid || attempt === 5) throw error
      }
    }
  }
}

let current: Session | null = null
const listeners = new Set<() => void>()
function publish(next: Session | null) {
  current = next
  for (const notify of listeners) notify()
}
export const useSession = () => useSyncExternalStore(
  notify => { listeners.add(notify); return () => { listeners.delete(notify) } },
  () => current,
)
export function requireSession() {
  if (!current || services().auth.currentUser?.uid !== current.uid) throw new Error('Önce odaya katıl.')
  return current
}

let pending = Promise.resolve()
function serialize<T>(work: () => Promise<T>) {
  const next = pending.then(work)
  pending = next.then(() => {}, () => {})
  return next
}
let unsubscribe: (() => void) | undefined
async function clearRoom(disconnected = false) {
  unsubscribe?.()
  unsubscribe = undefined
  const old = current
  publish(null)
  if (old && !disconnected) await old.leave()
}
export const leaveRoom = () => serialize(clearRoom)
export function joinRoom(areaId: AreaId, invite?:string) {
  return serialize(async () => {
    const { auth, db, realtime } = services()
    const user = auth.currentUser
    if (!user) throw new Error('Giriş gerekli.')
    const desired = invite===undefined ? null : privateRoomId(invite)
    if (current?.areaId === areaId && current.uid === user.uid &&
      (desired ? current.roomId===desired : current.roomId.startsWith('room-'))) return current
    await clearRoom()
    const profileRef = doc(db,'users',user.uid)
    let profile = (await getDoc(profileRef)).data() as UserProfile | undefined
    if (!profile) {
      await ensureProfile(user)
      profile = (await getDoc(profileRef)).data() as UserProfile
    }
    const area = (await getDoc(doc(profileRef,'areas',areaId))).data() as UserArea | undefined
    const session = await claimSeat(realtime, areaId, user.uid, {
      displayName: profile.displayName, avatar: profile.avatar, power: area?.power ?? 0,
      placed: area?.placed ?? {}, status: 'idle', online: true, level:profile.level,
    },invite)
    publish(session)
    void visitArea(user.uid,areaId).catch(error=>console.warn('Alan ziyareti kaydedilemedi',error.code))
    unsubscribe = beforeAuthStateChanged(auth, next => next?.uid === user.uid ? undefined : leaveRoom())
    return session
  })
}
export function updateMyPresence(partial: Partial<Pick<Presence,'avatar'|'placed'|'power'|'status'|'displayName'|'taskId'|'level'>>) {
  const { path, uid } = requireSession()
  return update(ref(services().realtime,path + '/players/' + uid),partial)
}

export function useRoom(areaId: AreaId, invite?:string) {
  const { user } = useAuth()
  const session = useSession()
  const [players,setPlayers] = useState<Member[]>([])
  const [error,setError] = useState<Error | null>(null)
  useEffect(() => {
    if (!user) return
    let active = true
    const stop = onValue(ref(services().realtime,'.info/connected'), snap => {
      if (!snap.val()) { void serialize(() => clearRoom(true)); return }
      setError(null)
      void joinRoom(areaId,invite).catch(e => { if (active) setError(e) })
    })
    return () => { active = false; stop(); void leaveRoom().catch(console.error) }
  }, [user,areaId,invite])
  useEffect(() => {
    setPlayers([])
    if (!session || session.areaId !== areaId) return
    return onValue(ref(services().realtime,session.path + '/players'), snap => {
      const entries: Record<string,RoomPlayer> = snap.val() ?? {}
      setPlayers(Object.entries(entries).map(([uid,p]) => ({
        ...p, uid, placed: p.placed ?? {}, avatar: {...p.avatar, outfitIds:p.avatar.outfitIds ?? []},
      })).sort((a,b) => a.seat-b.seat))
    },setError)
  },[areaId,session])
  return { players, roomId: session?.roomId, seat: session?.seat, error, loading: !session && !error }
}
