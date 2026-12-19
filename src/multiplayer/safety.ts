import { useEffect, useState } from 'react'
import { get, onValue, push, ref, serverTimestamp, set } from 'firebase/database'
import { doc, increment, runTransaction } from 'firebase/firestore'
import { services } from '../firebase/client.ts'
import type { RoomPlayer, UserProfile } from '../types/index.ts'
import { earn } from '../game/earnings.ts'
import { duelDay } from '../game/duelStats.ts'
import { serverNow } from './duel.ts'
import { currentSession, requireSession, useSession } from './room.ts'

export const inviteCode = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()
export function privateRoomId(value: string) {
  const code = value.trim().toUpperCase()
  if (!/^[A-F0-9]{16}$/.test(code)) throw new Error('Geçersiz davet kodu.')
  return 'private-' + code
}
function key(value: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw new Error('Geçersiz kimlik.')
  return value
}

export function blockPlayer(uid: string, blocked = true) {
  const session = requireSession()
  if (uid === session.uid) throw new Error('Kendini engelleyemezsin.')
  return set(ref(services().realtime, 'blocks/' + session.uid + '/' + key(uid)), blocked || null)
}
export function useBlocked() {
  const session = useSession()
  const [list, setList] = useState<{ uid: string; ids: Set<string> }>()
  useEffect(() => {
    if (!session) return
    return onValue(
      ref(services().realtime, 'blocks/' + session.uid),
      (s) => {
        setList({ uid: session.uid, ids: new Set(Object.keys(s.val() ?? {})) })
      },
      (error) => {
        // Legacy projects may not have the blocking rules yet.
        console.warn(error.message)
        setList({ uid: session.uid, ids: new Set() })
      },
    )
  }, [session])
  return list && list.uid === session?.uid ? list.ids : undefined
}
export function reportMessage(messageId: string, reason: string) {
  const { path, uid } = requireSession()
  const text = reason.trim()
  if (!text || text.length > 200) throw new Error('Şikâyet nedeni 1–200 karakter olmalı.')
  return set(push(ref(services().realtime, path + '/reports')), {
    from: uid,
    messageId: key(messageId),
    reason: text,
    ts: serverTimestamp(),
  })
}

type Level = UserProfile['level']
export const canMentor = (mentor: Level, student: Level, status: RoomPlayer['status']) =>
  !!mentor && ['A2', 'B1', 'B2'].includes(mentor) && student === 'A1' && status === 'solving'
/** True only when sendHint would be accepted for this player of the current room. */
export function canHint(player: Pick<RoomPlayer, 'level' | 'status' | 'taskId'> & { uid?: string }) {
  const me = currentSession()
  return Boolean(
    me && player.uid && player.uid !== me.uid && player.taskId &&
      canMentor(me.player.level ?? null, player.level ?? null, player.status),
  )
}

type Hint = { from: string; text: string; ts: number }
async function claimHintBonus(uid: string, area: string, task: string, student: string) {
  const { auth, db } = services()
  if (uid !== auth.currentUser?.uid) throw new Error('Oturum değişti.')
  const user = doc(db, 'users', uid)
  const receipt = doc(user, 'hintBonuses', [area, key(student), key(task)].join(':'))
  const today = duelDay(await serverNow())
  await runTransaction(db, async (tx) => {
    const [claimed, profile] = await Promise.all([tx.get(receipt), tx.get(user)])
    if (claimed.exists()) return
    tx.set(receipt, { task, student })
    const { granted, fields } = earn(profile.data() as UserProfile, 2, today)
    if (granted) tx.update(user, fields)
    if (uid !== student) tx.set(doc(user, 'badges', 'mentor'), { count: increment(1) }, { merge: true })
  })
}
export async function sendHint(student: string, text: string) {
  const { path, uid, areaId } = requireSession()
  const db = services().realtime
  const players = (await get(ref(db, path + '/players'))).val()
  const to = players?.[key(student)]
  const message = text.trim()
  if (
    !to?.taskId ||
    !canMentor(players[uid]?.level, to.level, to.status) ||
    !message ||
    message.length > 200
  ) {
    throw new Error('Aktif bir A1 görevi ve 1–200 karakterlik ipucu gerekli.')
  }
  await set(ref(db, path + '/hints/' + student + '/' + key(to.taskId)), {
    from: uid,
    text: message,
    ts: serverTimestamp(),
  })
  await claimHintBonus(uid, areaId, to.taskId, student)
}
export async function claimReceivedHint(taskId: string) {
  const { uid, path, areaId } = requireSession()
  const { realtime } = services()
  const snapshot = await get(ref(realtime, path + '/hints/' + uid + '/' + key(taskId)))
  if (!snapshot.exists()) throw new Error('İpucu bulunamadı.')
  const blocked = await get(ref(realtime, 'blocks/' + uid + '/' + key(snapshot.val().from)))
  if (!blocked.exists()) await claimHintBonus(uid, areaId, taskId, uid)
}

export function useHint(taskId?: string) {
  const session = useSession()
  const blocked = useBlocked()
  const [hint, setHint] = useState<Hint>()
  useEffect(() => {
    setHint(undefined)
    if (!session || !taskId || !blocked) return
    const { uid, path, areaId } = session
    return onValue(ref(services().realtime, path + '/hints/' + uid + '/' + key(taskId)), (snapshot) => {
      const value: Hint | null = snapshot.val()
      if (!value || blocked.has(value.from)) return
      setHint(value)
      void claimHintBonus(uid, areaId, taskId, uid).catch(console.error)
    })
  }, [session, taskId, blocked])
  return hint
}
