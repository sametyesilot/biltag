import { useEffect, useMemo, useState } from 'react'
import { get, onDisconnect, onValue, push, ref, remove, serverTimestamp, set, update } from 'firebase/database'
import { services, useAuth } from '../firebase/client.ts'
import type { DuelOutcome } from '../game/duelRewards.ts'
import type { AreaId, RoomPlayer } from '../types/index.ts'
import type { DuelDef, DuelGuest, DuelInvite, DuelMode, DuelSession } from '../types/duel.ts'
import { PUBLIC_ROOM, requireSession, setDuelPresence, updateMyPresence, useSession, type Member } from './room.ts'
import { useBlocked } from './safety.ts'
import {
  INVITES_PER_MINUTE,
  INVITE_MS,
  isOver,
  nextStep,
  normalizeDuel,
  opponentOf,
  pickRounds,
  tallyDuel,
  winnerOf,
  type DuelStep,
} from './duelRules.ts'

export * from './duelRules.ts'
import { readChatScores } from './duelChat.ts'

const at = (path: string) => ref(services().realtime, path)
const duelRef = (id: string) => at('duels/' + safeKey(id))
function safeKey(value: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw new Error('Geçersiz kimlik.')
  return value
}
function myUid() {
  const uid = services().auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  return uid
}
const content = async (areaId: AreaId, preset?: DuelDef) =>
  preset ?? (await import('../game/duelLoader.ts')).loadDuel(areaId)

/** Duel deadlines use the server clock; a wrong device clock must not shorten anyone's turn. */
export function serverNow(): Promise<number> {
  return new Promise((resolve, reject) =>
    onValue(at('.info/serverTimeOffset'), (s) => resolve(Date.now() + (s.val() ?? 0)), reject, {
      onlyOnce: true,
    }),
  )
}

async function readDuel(id: string): Promise<DuelSession> {
  const value = (await get(duelRef(id))).val()
  if (!value) throw new Error('Düello bulunamadı.')
  return normalizeDuel(id, value)
}

// Knocking on the same door again and again takes longer each time.
const knocks = new Map<string, { count: number; until: number }>()
export const knockWait = (count: number) => Math.min(120_000, 10_000 * 2 ** (count - 1))

export async function sendInvite(toUid: string, mode: DuelMode = 'quick', def?: DuelDef): Promise<string> {
  const { uid, areaId: hostAreaId, roomId, path } = requireSession()
  if (toUid === uid) throw new Error('Kendinle düello yapamazsın.')
  const wait = (knocks.get(toUid)?.until ?? 0) - Date.now()
  if (wait > 0) throw new Error('Bu oyuncuyu tekrar davet etmek için ' + Math.ceil(wait / 1000) + ' sn bekle.')
  const db = services().realtime
  const [mine, inRoom, listed, blocked, limits, now] = await Promise.all([
    get(at(path + '/players/' + uid)),
    get(at(path + '/players/' + safeKey(toUid))),
    get(at('areaPlayers/' + toUid)),
    get(at('blocks/' + uid + '/' + toUid)),
    get(at('duelLimits/' + uid)),
    serverNow(),
  ])
  const secret = roomId.startsWith('private-')
  const target: Pick<RoomPlayer, 'displayName' | 'status' | 'dnd' | 'level'> | null =
    inRoom.val() ?? (secret ? null : listed.val())
  if (blocked.exists()) throw new Error('Engellediğin oyuncuya davet gönderemezsin.')
  if (!target) throw new Error(secret ? 'Özel odada yalnız odadakileri davet edebilirsin.' : 'Oyuncu şu an bir odada değil.')
  if (target.dnd) throw new Error('Oyuncu rahatsız edilmek istemiyor.')
  // Solving is fine: the task panel marks everyone as solving as soon as a room opens.
  if (target.status === 'duel') throw new Error('Oyuncu başka bir düelloda.')
  // The theme is the challenged player's area; the challenger visits it.
  const areaId: AreaId = inRoom.exists() ? hostAreaId : listed.child('areaId').val()
  const duel = await content(areaId, def)
  const slots = Array.from({ length: INVITES_PER_MINUTE }, (_, i) => limits.child(i + '/ts').val() ?? 0)
  const slot = slots.findIndex((ts) => ts + 60_000 <= now)
  if (slot < 0) throw new Error('Çok sık davet gönderdin. Bir dakika sonra tekrar dene.')

  const id = push(ref(db, 'duels')).key!
  const roundIds = pickRounds(duel, mode, id, mine.child('level').val(), target.level)
  const name = mine.child('displayName').val() ?? 'Misafir'
  const expiresAt = Math.round(now) + INVITE_MS
  const ts = serverTimestamp()
  try {
    await update(ref(db), {
      ['duels/' + id]: {
        areaId,
        mode,
        status: 'invited',
        hostUid: uid,
        guestUid: toUid,
        hostName: name,
        guestName: target.displayName,
        hostAreaId,
        hostRoomId: roomId,
        guestRoomId: inRoom.exists() ? roomId : listed.child('roomId').val(),
        roundIds,
        roundCount: roundIds.length,
        round: 0,
        scores: { [uid]: 0, [toUid]: 0 },
        limitSlot: slot,
        createdAt: ts,
        expiresAt,
      },
      ['duelInbox/' + toUid + '/' + id]: { from: uid, name, areaId, mode, expiresAt },
      ['duelLimits/' + uid + '/' + slot]: { id, ts },
    })
  } catch (error) {
    // Do not tell the sender whether they were blocked.
    if (/permission.denied/i.test(String(error))) throw new Error('Oyuncu şu an davet kabul etmiyor.')
    throw error
  }
  const count = (knocks.get(toUid)?.count ?? 0) + 1
  knocks.set(toUid, { count, until: Date.now() + knockWait(count) })
  return id
}

export async function respondInvite(duelId: string, accept: boolean) {
  const uid = myUid()
  const duel = await readDuel(duelId)
  const inbox = at('duelInbox/' + uid + '/' + duelId)
  if (duel.status !== 'invited' || (await serverNow()) > duel.expiresAt) {
    await remove(inbox)
    throw new Error('Davetin süresi doldu.')
  }
  await update(
    duelRef(duelId),
    accept ? { status: 'countdown', roundStartedAt: serverTimestamp() } : { status: 'declined' },
  )
  await remove(inbox)
}

/** Host withdraws an unanswered invitation. */
export async function cancelInvite(duelId: string) {
  const { guestUid } = await readDuel(duelId)
  await update(ref(services().realtime), {
    ['duels/' + duelId + '/status']: 'expired',
    ['duelInbox/' + guestUid + '/' + duelId]: null,
  })
}

/** `choice` is the option's index in the content file, not its shuffled position on screen. */
export function submitAnswer(duelId: string, roundId: string, choice: number, ms: number) {
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new Error('Geçersiz seçenek.')
  return set(at(['duels', safeKey(duelId), 'answers', myUid(), safeKey(roundId)].join('/')), {
    choice,
    ms: Math.max(0, Math.round(ms)),
  })
}

async function totals(duel: DuelSession, def?: DuelDef) {
  // Sohbet düellosu: her mesajın puanı mesajla birlikte yazılır; toplamı iki taraf aynı veriden hesaplar.
  if (duel.mode === 'chat') return readChatScores(duel)
  return tallyDuel(duel, await content(duel.areaId, def))
}
/** Host only. The rules accept nothing but "current round + 1", so a repeated call cannot skip a round. */
export async function advanceRound(duelId: string, def?: DuelDef) {
  const duel = await readDuel(duelId)
  if (duel.round + 1 >= duel.roundCount) return finishDuel(duelId, def)
  await update(duelRef(duelId), {
    round: duel.round + 1,
    roundStartedAt: serverTimestamp(),
    scores: await totals(duel, def),
  })
}
/** Host only. */
export async function finishDuel(duelId: string, def?: DuelDef) {
  const duel = await readDuel(duelId)
  if (isOver(duel)) return
  const scores = await totals(duel, def)
  await update(duelRef(duelId), { status: 'finished', scores, winnerUid: winnerOf(duel, scores) })
}
/** Each client reports its own tally; settlement pays nothing unless both reports agree. */
export async function confirmResult(duel: DuelSession, def?: DuelDef) {
  const uid = myUid()
  if (duel.status !== 'finished' || duel.results?.[uid]) return
  const scores = await totals(duel, def)
  await set(at('duels/' + duel.id + '/results/' + uid), {
    host: scores[duel.hostUid],
    guest: scores[duel.guestUid],
  })
}

export type DuelVerdict = { outcome: DuelOutcome | 'void' | 'disputed'; duel: DuelSession }
/** What a closed duel means for `uid`. Null while the opponent's confirmation is still missing. */
export function judgeDuel(duel: DuelSession, uid: string, scores: Record<string, number>): DuelOutcome | 'void' | 'disputed' | null {
  const rival = opponentOf(duel, uid)
  if (duel.status === 'forfeit') {
    // Leaving earns nothing but is not punished. Winning that way needs an answer of your own.
    if (duel.winnerUid !== uid) return 'void'
    return Object.keys(duel.answers[uid] ?? {}).length ? 'win' : 'void'
  }
  if (duel.status !== 'finished') return isOver(duel) ? 'void' : null
  const host = scores[duel.hostUid]
  const guest = scores[duel.guestUid]
  const agrees = (who: string) => duel.results?.[who]?.host === host && duel.results?.[who]?.guest === guest
  const winner = winnerOf(duel, scores)
  if (duel.scores[duel.hostUid] !== host || duel.scores[duel.guestUid] !== guest || duel.winnerUid !== winner) {
    return 'disputed'
  }
  if (duel.results?.[uid] && !agrees(uid)) return 'disputed'
  if (!duel.results?.[rival]) return null
  if (!agrees(rival)) return 'disputed'
  // Someone who never answered did not take part.
  if (duel.mode === 'quick' && !Object.keys(duel.answers[uid] ?? {}).length) return 'void'
  return winner === null ? 'draw' : winner === uid ? 'win' : 'loss'
}

/** Confirms the result and waits briefly for the other side to do the same. */
export async function awaitVerdict(duelId: string, def?: DuelDef, waitMs = 10_000): Promise<DuelVerdict> {
  const uid = myUid()
  const first = await readDuel(duelId)
  if (!isOver(first)) throw new Error('Düello henüz bitmedi.')
  const scores = await totals(first, def)
  // The live watcher may confirm at the same moment; either write is enough.
  await confirmResult(first, def).catch(() => {})
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      stop()
      reject(new Error('Rakibin sonucu onaylaması bekleniyor.'))
    }, waitMs)
    // The SDK may call back before onValue returns and dislikes unsubscribing at that point.
    const end = (finish: () => void) =>
      setTimeout(() => {
        clearTimeout(timer)
        stop()
        finish()
      })
    const stop = onValue(
      duelRef(duelId),
      (snapshot) => {
        const duel = normalizeDuel(duelId, snapshot.val() ?? {})
        const outcome = judgeDuel(duel, uid, scores)
        if (outcome) end(() => resolve({ outcome, duel }))
      },
      (error) => end(() => reject(error)),
    )
  })
}

/** Give up. The opponent wins. */
export async function forfeitDuel(duelId: string) {
  const duel = await readDuel(duelId)
  if (duel.status === 'invited') return duel.hostUid === myUid() ? cancelInvite(duelId) : respondInvite(duelId, false)
  if (!isOver(duel)) await update(duelRef(duelId), { status: 'forfeit', winnerUid: opponentOf(duel, myUid()) })
}

export async function setDnd(dnd: boolean) {
  await set(at('duelPrefs/' + myUid() + '/dnd'), dnd || null)
  try {
    requireSession()
  } catch {
    return
  }
  await updateMyPresence({ dnd })
}

async function perform(step: DuelStep, duel: DuelSession, uid: string, def: DuelDef) {
  const target = duelRef(duel.id)
  if (step.type === 'expire') return cancelInvite(duel.id)
  if (step.type === 'start') return update(target, { status: 'active', roundStartedAt: serverTimestamp() })
  if (step.type === 'advance') return advanceRound(duel.id, def)
  if (step.type === 'finish') return finishDuel(duel.id, def)
  return update(target, { status: 'forfeit', winnerUid: uid })
}

/**
 * Follows one duel and keeps it moving: the host's client starts, advances and finishes it,
 * and either client claims the win ten seconds after the other one drops.
 * Stopping the watch counts as leaving; watching again within ten seconds resumes the duel.
 */
export function watchDuel(
  duelId: string,
  listen: (duel: DuelSession) => void,
  fail: (error: Error) => void = console.error,
  preset?: DuelDef,
) {
  const uid = myUid()
  const target = duelRef(duelId)
  const gone = at('duels/' + duelId + '/gone/' + uid)
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let latest: DuelSession | undefined
  let def = preset
  let visiting: string | undefined
  let busy = false

  const presence = (on: boolean) =>
    setDuelPresence(on, latest && latest.hostUid !== uid ? latest.hostUid : undefined).catch(() => {})
  // The challenger visits the other player's room: listed next to the seats, never in one.
  async function visit(duel: DuelSession) {
    if (visiting || duel.hostUid !== uid) return
    if (duel.guestRoomId === duel.hostRoomId && duel.areaId === duel.hostAreaId) return
    const { path } = requireSession()
    const spot = ['rooms', duel.areaId, duel.guestRoomId, 'duelGuests', uid].join('/')
    visiting = spot
    try {
      const avatar = (await get(at(path + '/players/' + uid + '/avatar'))).val()
      await onDisconnect(at(spot)).remove()
      await set(at(spot), { duelId, displayName: duel.hostName, avatar })
    } catch (error) {
      visiting = undefined
      throw error
    }
  }
  async function endVisit() {
    if (!visiting) return
    const spot = at(visiting)
    visiting = undefined
    await remove(spot)
    await onDisconnect(spot).cancel()
  }
  async function plan() {
    clearTimeout(timer)
    const duel = latest
    if (stopped || busy || !duel || isOver(duel)) return
    def ??= await content(duel.areaId)
    const step = nextStep(duel, uid, def)
    if (!step) return
    const wait = step.at - (await serverNow())
    if (stopped || latest !== duel) return
    clearTimeout(timer)
    timer = setTimeout(
      async () => {
        busy = true
        // Losing a race with the other client is normal; the next snapshot decides what is left to do.
        await perform(step, duel, uid, def!).catch(() => new Promise((done) => setTimeout(done, 500)))
        busy = false
        void plan().catch(fail)
      },
      Math.max(0, wait + 50),
    )
  }

  let state: 'waiting' | 'playing' | 'over' = 'waiting'
  const stopDuel = onValue(
    target,
    (snapshot) => {
      if (!snapshot.exists()) return
      latest = normalizeDuel(duelId, snapshot.val())
      const next = isOver(latest) ? 'over' : latest.status === 'invited' ? 'waiting' : 'playing'
      if (next === 'playing') {
        // Repeated on purpose: rejoining the room after a connection loss resets both.
        void presence(true)
        // An accepted knock resets the waiting time, so a rematch can be offered at once.
        knocks.delete(opponentOf(latest, uid))
        void visit(latest).catch(() => {})
      } else if (state === 'playing') {
        void presence(false)
        void endVisit().catch(() => {})
      }
      state = next
      if (latest.status === 'finished') void confirmResult(latest, preset).catch(() => {})
      listen(latest)
      void plan().catch(fail)
    },
    fail,
  )
  const stopLink = onValue(at('.info/connected'), (snapshot) => {
    if (!snapshot.val()) {
      visiting = undefined
      return
    }
    void onDisconnect(gone)
      .set(serverTimestamp())
      .then(() => (stopped ? undefined : remove(gone)))
      .catch(() => {})
  })
  return () => {
    stopped = true
    clearTimeout(timer)
    stopDuel()
    stopLink()
    if (state === 'playing') {
      void set(gone, serverTimestamp()).catch(() => {})
      void presence(false)
      void endVisit().catch(() => {})
    }
    // Nobody else closes an unanswered knock once its sender has left.
    if (latest?.status === 'invited' && latest.hostUid === uid) void cancelInvite(duelId).catch(() => {})
    void onDisconnect(gone).cancel().catch(() => {})
  }
}

export interface DuelSide {
  uid: string
  displayName: string
  score: number
  /** Has an answer for the current round. */
  answered: boolean
  connected: boolean
}
export function sideOf(duel: DuelSession, uid: string): DuelSide {
  return {
    uid,
    displayName: uid === duel.hostUid ? duel.hostName : duel.guestName,
    score: duel.scores[uid] ?? 0,
    answered: duel.answers[uid]?.[duel.roundIds[duel.round]] !== undefined,
    connected: !duel.gone?.[uid],
  }
}

export function useDuel(duelId: string | null | undefined) {
  const uid = useAuth().user?.uid
  const [duel, setDuel] = useState<DuelSession | null>(null)
  const [error, setError] = useState<Error | null>(null)
  useEffect(() => {
    setDuel(null)
    setError(null)
    if (!uid || !duelId) return
    return watchDuel(duelId, setDuel, setError)
  }, [uid, duelId])
  const session = duel && duel.id === duelId ? duel : null
  // Same objects until the duel changes: effects depend on them, and fresh ones every render loop forever.
  const sides = useMemo(
    () => ({
      me: session && uid ? sideOf(session, uid) : null,
      opponent: session && uid ? sideOf(session, opponentOf(session, uid)) : null,
    }),
    [session, uid],
  )
  return { session, ...sides, isHost: session?.hostUid === uid, error }
}

/** Live, unexpired invitations for the signed-in player, newest first. */
export function useDuelInbox(): DuelInvite[] {
  const uid = useAuth().user?.uid
  const blocked = useBlocked()
  const [invites, setInvites] = useState<DuelInvite[]>([])
  useEffect(() => {
    setInvites([])
    if (!uid) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = onValue(
      at('duelInbox/' + uid),
      async (snapshot) => {
        const rows = Object.entries((snapshot.val() ?? {}) as Record<string, Omit<DuelInvite, 'id'>>)
        const now = await serverNow()
        clearTimeout(timer)
        const live = rows.filter(([, row]) => row.expiresAt > now).map(([id, row]) => ({ ...row, id }))
        setInvites(live.sort((a, b) => b.expiresAt - a.expiresAt))
        for (const [id, row] of rows) {
          if (row.expiresAt <= now) void remove(at('duelInbox/' + uid + '/' + id)).catch(() => {})
        }
        if (live.length) {
          const first = live.reduce((a, b) => (a.expiresAt < b.expiresAt ? a : b))
          timer = setTimeout(
            () => void remove(at('duelInbox/' + uid + '/' + first.id)).catch(() => {}),
            first.expiresAt - now,
          )
        }
      },
      () => setInvites([]),
    )
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [uid])
  return blocked ? invites.filter((invite) => !blocked.has(invite.from)) : invites
}

/** Visitors who came to the current room only to duel. They hold no seat. */
export function useDuelGuests(): DuelGuest[] {
  const session = useSession()
  const [guests, setGuests] = useState<DuelGuest[]>([])
  useEffect(() => {
    setGuests([])
    if (!session) return
    return onValue(
      at(session.path + '/duelGuests'),
      (s) =>
        setGuests(
          Object.entries((s.val() ?? {}) as Record<string, Omit<DuelGuest, 'uid'>>).map(([uid, guest]) => ({
            ...guest,
            uid,
            avatar: { ...guest.avatar, outfitIds: guest.avatar?.outfitIds ?? [] },
          })),
        ),
      () => setGuests([]),
    )
  }, [session])
  return guests
}

export type OnlinePlayer = Member & { areaId: AreaId }
/** Live copy of another online player, whatever area they are in. Null until known, or while offline. */
export function useOnlinePlayer(uid: string | undefined): OnlinePlayer | null {
  const session = useSession()
  const [listed, setListed] = useState<{ uid: string; areaId: AreaId } | null>(null)
  const [player, setPlayer] = useState<OnlinePlayer | null>(null)
  // Private rooms are not listed; their members can only meet inside.
  const secret = session?.invite === undefined ? undefined : session
  const ready = Boolean(session)
  useEffect(() => {
    if (!ready || !uid) return
    return onValue(
      at('areaPlayers/' + safeKey(uid) + '/areaId'),
      (s) => setListed(s.exists() ? { uid, areaId: s.val() } : null),
      () => {},
    )
  }, [ready, uid])
  const areaId = secret?.areaId ?? (listed?.uid === uid ? listed?.areaId : undefined)
  const room = secret?.path ?? (areaId && ['rooms', areaId, PUBLIC_ROOM].join('/'))
  useEffect(() => {
    setPlayer(null)
    if (!uid || !areaId || !room) return
    return onValue(
      at(room + '/players/' + safeKey(uid)),
      (s) => {
        const value = s.val() as RoomPlayer | null
        if (!value) return
        const avatar = { ...value.avatar, outfitIds: value.avatar.outfitIds ?? [] }
        setPlayer({ ...value, uid, areaId, placed: value.placed ?? {}, avatar })
      },
      () => {},
    )
  }, [uid, areaId, room])
  return player?.uid === uid ? player : null
}
