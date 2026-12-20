import { contentLevel } from '../game/level.ts'
import {visitArea} from '../firebase/visit.ts'
import { privateRoomId } from './safety.ts'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { beforeAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { get, onDisconnect, onValue, ref, set, update, type Database } from 'firebase/database'
import { services, useAuth, ensureProfile } from '../firebase/index.ts'
import { wornAvatar } from '../game/avatar.ts'
import type { AreaId, RoomPlayer, UserArea, UserProfile } from '../types/index.ts'

const seats = [0,1,2,3,4] as const
export const freeSeat = (taken: Record<number,string>) => seats.find(i => !taken[i])
type Presence = Omit<RoomPlayer,'seat'>
/** `duelHost`: uid of the player in whose room this one is duelling as a guest. */
export type Member = RoomPlayer & { uid: string; duelHost?: string }
type Session = {
  uid: string; areaId: AreaId; roomId: string; path: string; seat: RoomPlayer['seat']
  /** Last known state of this player, as the server has it. */
  player: Presence
  invite?: string
  leave: () => Promise<void>
}

/** One server: every area has a single public room with five seats. */
export const PUBLIC_ROOM = 'room-1'
export class RoomFullError extends Error {
  constructor(message = 'Sunucu dolu (5/5)') {
    super(message)
    this.name = 'RoomFullError'
  }
}

// onDisconnect calls that were in flight when the connection dropped never settle; do not wait for them forever.
function within<T>(work: Promise<T>, ms = 10_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  return Promise.race([
    work,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Sunucuya bağlanılamadı.')), ms) }),
  ]).finally(() => clearTimeout(timer))
}

// Rooms know levels up to B2 (database.rules.json); duels and hints need no finer one.
const roomLevel = (level: UserProfile['level']) => level && contentLevel(level)

const listingOf = (areaId: AreaId, roomId: string, player: Presence) => ({
  areaId, roomId, displayName: player.displayName, level: player.level ?? null, status: player.status, dnd: player.dnd ?? false,
})

// A seat and player are written together. Rules reject an occupied seat even
// when two clients read the same snapshot. Only a collision is retried.
export async function claimSeat(db: Database, areaId: AreaId, uid: string, player: Presence, invite?: string): Promise<Session> {
  const roomId = invite === undefined ? PUBLIC_ROOM : privateRoomId(invite)
  const path = 'rooms/' + areaId + '/' + roomId
  const listing = 'areaPlayers/' + uid
  const slots = ref(db, path + '/seats')
  for (let attempt = 0; ; attempt++) {
    const taken = (await get(slots)).val() ?? {}
    const seat = seats.find(i => taken[i] === uid) ?? freeSeat(taken)
    if (seat === undefined) throw new RoomFullError(invite === undefined ? undefined : 'Özel oda dolu (5/5)')
    const slot = path + '/seats/' + seat
    const key = path + '/players/' + uid
    const cleanup = { [slot]: null, [key]: null, [listing]: null }
    const disconnect = Object.keys(cleanup).map(key => onDisconnect(ref(db, key)))
    try {
      await within(Promise.all(disconnect.map(d => d.remove())))
      await update(ref(db), {
        [slot]: uid, [key]: { dnd: false, ...player, seat },
        [listing]: invite === undefined ? listingOf(areaId, roomId, player) : null,
      })
      return { uid, areaId, roomId, path, seat, player, invite, leave: async () => {
        await update(ref(db), cleanup)
        await Promise.all(disconnect.map(d => d.cancel()))
      } }
    } catch (error) {
      void Promise.all(disconnect.map(d => d.cancel())).catch(() => {})
      const owner = (await get(slots)).child(String(seat)).val()
      if (!owner || owner === uid || attempt >= 5) throw error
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

/** The session right now, without subscribing. */
export const currentSession = () => current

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

/** Same text for the same content: RTDB drops nulls and empty collections and does not keep key order. */
function stable(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'object') return JSON.stringify(value)
  const rows = Object.entries(value).map(([key, item]) => [key, stable(item)]).filter(([, text]) => text)
  return rows.length ? '{' + rows.sort(([a], [b]) => (a < b ? -1 : 1)).map(row => row.join(':')).join() + '}' : ''
}

/** Publishes the session and keeps the room's copy of this player true until clearRoom. */
function settle(session: Session) {
  const { auth, db, realtime } = services()
  const { uid, areaId, path } = session
  publish(session)
  // Another tab of the same account, or the connection before a reload, takes our seat along when it closes: sit down again.
  let seen = false
  const stopSelf = onValue(ref(realtime, path + '/players/' + uid), snap => {
    if (snap.exists()) {
      seen = true
      const player = { ...snap.val() }
      delete player.seat
      session.player = player
      return
    }
    if (!seen || current !== session) return
    void serialize(async () => {
      if (current !== session) return
      unsubscribe?.()
      unsubscribe = undefined
      try {
        settle(await claimSeat(realtime, areaId, uid, session.player, session.invite))
      } catch (error) {
        publish(null)
        report(error)
      }
    })
  }, () => {})
  const stopListing = session.invite !== undefined ? () => {} : onValue(ref(realtime, 'areaPlayers/' + uid), snap => {
    if (snap.exists() || !seen || current !== session) return
    void update(ref(realtime), { ['areaPlayers/' + uid]: listingOf(areaId, session.roomId, session.player) }).catch(() => {})
  }, () => {})
  // The account is the source: a new outfit, name, level or item reaches everyone, whatever page it was changed on.
  const mirror = (wanted: Editable) => {
    if (current !== session) return
    const changed = Object.fromEntries(Object.entries(wanted).filter(([key, value]) =>
      value !== undefined && stable(value) !== stable(session.player[key as keyof Presence])))
    if (Object.keys(changed).length) void updateMyPresence(changed).catch(() => {})
  }
  const account = doc(db, 'users', uid)
  const stopProfile = onSnapshot(account, snap => {
    const profile = snap.data() as UserProfile | undefined
    if (profile) mirror({ displayName: profile.displayName, avatar: wornAvatar(profile.avatar), level: roomLevel(profile.level) })
  }, () => {})
  const stopArea = onSnapshot(doc(account, 'areas', areaId), snap => {
    const area = snap.data() as UserArea | undefined
    if (area) mirror({ power: area.power, placed: area.placed })
  }, () => {})
  const stopAuth = beforeAuthStateChanged(auth, next => next?.uid === uid ? undefined : leaveRoom())
  unsubscribe = () => { stopSelf(); stopListing(); stopProfile(); stopArea(); stopAuth() }
}

async function enter(areaId: AreaId, invite?: string) {
  const { auth, db, realtime } = services()
  const user = auth.currentUser
  if (!user) throw new Error('Giriş gerekli.')
  const desired = invite === undefined ? PUBLIC_ROOM : privateRoomId(invite)
  if (current?.areaId === areaId && current.uid === user.uid && current.roomId === desired) return current
  await clearRoom()
  const profileRef = doc(db,'users',user.uid)
  let profile = (await getDoc(profileRef)).data() as UserProfile | undefined
  if (!profile) {
    await ensureProfile(user)
    profile = (await getDoc(profileRef)).data() as UserProfile
  }
  const area = (await getDoc(doc(profileRef,'areas',areaId))).data() as UserArea | undefined
  // Remembered "do not disturb" choice; a missing rule must not block the seat.
  const dnd = await get(ref(realtime,'duelPrefs/' + user.uid + '/dnd')).then(s => s.val() === true,() => false)
  const session = await claimSeat(realtime, areaId, user.uid, {
    displayName: profile.displayName, avatar: wornAvatar(profile.avatar), power: area?.power ?? 0,
    placed: area?.placed ?? {}, status: 'idle', online: true, level: roomLevel(profile.level), dnd,
  },invite)
  settle(session)
  return session
}
const recordVisit = (uid: string, areaId: AreaId) =>
  void visitArea(uid, areaId).catch(error => console.warn('Alan ziyareti kaydedilemedi', error.code))

export function joinRoom(areaId: AreaId, invite?:string) {
  return serialize(async () => {
    const before = current
    const session = await enter(areaId, invite)
    if (session !== before) recordVisit(session.uid, areaId)
    return session
  })
}

// While a duel runs its status wins; what the task panel reports meanwhile is applied afterwards.
let duelling = false
let resting: Editable = {}
/** `hostUid` is the player whose room the duel is in: everyone there sees the guest walk over. */
export async function setDuelPresence(on: boolean, hostUid?: string) {
  if (!on && !duelling) return
  if (on && !duelling) resting = {}
  duelling = on
  const { path, uid } = requireSession()
  await updateMyPresence(on ? { status: 'duel' } : { status: 'idle', ...resting }, true)
  await set(ref(services().realtime, path + '/players/' + uid + '/duelHost'), (on && hostUid) || null)
}

type Editable = Partial<Pick<Presence,'avatar'|'placed'|'power'|'status'|'displayName'|'taskId'|'level'|'dnd'>>
export function updateMyPresence(partial: Editable, fromDuel = false) {
  const { path, uid, roomId } = requireSession()
  let wanted = 'level' in partial ? { ...partial, level: roomLevel(partial.level ?? null) } : partial
  if (partial.status && duelling && !fromDuel) {
    const { status, taskId, ...rest } = wanted
    resting = { status, taskId }
    wanted = rest
  }
  const edits:Record<string,unknown>={}
  for(const [key,value] of Object.entries(wanted)){
    edits[path+'/players/'+uid+'/'+key]=value ?? null
    if(roomId === PUBLIC_ROOM && ['level','displayName','status','dnd'].includes(key)) edits['areaPlayers/'+uid+'/'+key]=value ?? null
  }
  if (wanted.status === 'idle') edits[path+'/players/'+uid+'/taskId'] = null
  return Object.keys(edits).length ? update(ref(services().realtime),edits) : Promise.resolve()
}

// --- Staying online ---------------------------------------------------------
// Pages hold the server while they are open. The seat outlives a page change, so a player on the map
// stays visible and can be challenged; it is given back shortly after the last holder is gone.
type Target = { areaId: AreaId; invite?: string; visit: boolean }
let target: Target | null = null
let failure: Error | null = null
let connected = false
let holders = 0
let stopLink: (() => void) | undefined
let releaseTimer: ReturnType<typeof setTimeout> | undefined
function report(error: unknown) {
  failure = error === null || error instanceof Error ? error : new Error(String(error))
  for (const notify of listeners) notify()
}
const sync = () => serialize(async () => {
  const wanted = target
  if (!connected || !wanted || !services().auth.currentUser) return
  try {
    const { uid } = await enter(wanted.areaId, wanted.invite)
    report(null)
    if (wanted.visit) recordVisit(uid, wanted.areaId)
    wanted.visit = false
  } catch (error) {
    if (target === wanted) report(error)
  }
})
/** Try again after an error, such as a full server. */
export function retryRoom() {
  report(null)
  return sync()
}
function goTo(areaId: AreaId, invite: string | undefined, visit: boolean) {
  target = { areaId, invite, visit }
  return retryRoom()
}
function holdServer() {
  clearTimeout(releaseTimer)
  holders++
  stopLink ??= onValue(ref(services().realtime, '.info/connected'), snap => {
    connected = snap.val() === true
    if (connected) void sync()
    else void serialize(() => clearRoom(true))
  })
  return () => {
    if (--holders) return
    releaseTimer = setTimeout(() => {
      stopLink?.()
      stopLink = undefined
      connected = false
      target = null
      failure = null
      void leaveRoom().catch(console.error)
    }, 3000)
  }
}

/**
 * Keeps the signed-in player online on every page. Someone who has not opened an area yet
 * sits in the first one, so the others can already see and challenge them.
 */
export function useStayOnline() {
  const uid = useAuth().user?.uid
  useEffect(() => {
    if (!uid) return
    const release = holdServer()
    const timer = setTimeout(() => { if (!target) void goTo('room', undefined, false) }, 800)
    return () => { clearTimeout(timer); release() }
  }, [uid])
}

export function useRoom(areaId: AreaId, invite?:string) {
  const uid = useAuth().user?.uid
  const live = useSession()
  const error = useSyncExternalStore(
    notify => { listeners.add(notify); return () => { listeners.delete(notify) } },
    () => failure,
  )
  const session = live?.areaId === areaId && live.invite === invite ? live : null
  const [players,setPlayers] = useState<Member[]>([])
  // Kept through a short connection loss: the room must not go blank or move us to another seat.
  const [seat,setSeat] = useState<RoomPlayer['seat']>()
  useEffect(() => {
    if (!uid) return
    setPlayers([])
    setSeat(undefined)
    const release = holdServer()
    void goTo(areaId, invite, true)
    return () => {
      // A private room is left with its page; nobody outside could find us there.
      if (invite !== undefined) void goTo(areaId, undefined, false)
      release()
    }
  }, [uid,areaId,invite])
  useEffect(() => {
    if (!session) return
    setSeat(session.seat)
    return onValue(ref(services().realtime,session.path + '/players'), snap => {
      const entries: Record<string,RoomPlayer> = snap.val() ?? {}
      setPlayers(Object.entries(entries).map(([uid,p]) => ({
        ...p, uid, placed: p.placed ?? {}, avatar: wornAvatar(p.avatar),
      })).sort((a,b) => a.seat-b.seat))
    }, e => console.warn('Oda okunamadı', e.message))
  },[session])
  // A full room opens by itself as soon as somebody leaves.
  const full = !session && error instanceof RoomFullError
  useEffect(() => {
    if (!full) return
    const path = 'rooms/' + areaId + '/' + (invite === undefined ? PUBLIC_ROOM : privateRoomId(invite)) + '/seats'
    return onValue(ref(services().realtime, path), snap => {
      if (freeSeat(snap.val() ?? {}) !== undefined) void retryRoom()
    }, () => {})
  }, [full,areaId,invite])
  return {
    players, roomId: session?.roomId, seat: session?.seat ?? seat, full,
    error: session ? undefined : error?.message, loading: !session && !error, retry: retryRoom,
  }
}
