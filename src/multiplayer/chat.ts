import { useBlocked } from './safety.ts'
import { useEffect, useState } from 'react'
import { limitToLast, onValue, push, query, ref, serverTimestamp, set, update } from 'firebase/database'
import { services } from '../firebase/index.ts'
import { requireSession, useSession } from './room.ts'
import type { ChatMessage, Reaction } from '../types/index.ts'

/** The sender's name travels with the message: people who left can no longer be looked up. */
export type RoomChatMessage = ChatMessage & { id: string; name?: string }

export function validateMessage(raw: string, now: number, previous: number) {
  const text = raw.trim()
  if (!text || text.length > 200) throw new Error('Mesaj 1–200 karakter olmalı.')
  if (now - previous < 1000) throw new Error('Mesajlar arasında bir saniye bekle.')
  return text
}

// Phase 1 fallback until the game agent supplies the moderation function.
async function moderate(text: string) {
  return !/\b(fuck|shit|amk|salak|aptal)\b|https?:\/\/|([\s\S])\2{12}/iu.test(text)
}
let last = 0
export async function sendChat(raw: string) {
  const session = requireSession()
  const text = validateMessage(raw, Date.now(), last)
  if (!await moderate(text)) throw new Error('Mesaj uygun bulunmadı.')
  if (requireSession() !== session) throw new Error('Oda değişti.')
  const { uid, path } = session
  const db = services().realtime
  const id = push(ref(db,path + '/chat')).key!
  const ts = serverTimestamp()
  validateMessage(text, Date.now(), last)
  last = Date.now()
  try {
    await update(ref(db), {
      ['chatLimits/' + uid]: { id, ts, room:session.roomId, area:session.areaId },
      [path + '/chat/' + id]: { uid, text, ts, name: session.player.displayName },
    })
  } catch (error) {
    // The server also counts messages sent from the same account's other tabs.
    if (/permission.denied/i.test(String(error))) throw new Error('Çok hızlı yazdın. Bir saniye bekleyip tekrar dene.')
    throw error
  }
}
export function sendReaction(toUid: string, emoji: string) {
  const { uid, path } = requireSession()
  if (!toUid || emoji.length > 16 || !/\p{Extended_Pictographic}/u.test(emoji)) throw new Error('Geçersiz tepki.')
  return set(push(ref(services().realtime,path + '/reactions')), {
    from: uid, to: toUid, emoji, ts: serverTimestamp(),
  })
}
function useFeed<T>(kind: 'chat'|'reactions', count: number) {
  const session = useSession()
  const [rows,setRows] = useState<(T & {id:string})[]>([])
  useEffect(() => {
    setRows([])
    if (!session) return
    const source = ref(services().realtime,session.path + '/' + kind)
    return onValue(query(source, limitToLast(count)), snap => {
      const items: (T & {id:string})[] = []
      snap.forEach(child => { items.push({ ...child.val(), id: child.key }) })
      setRows(items)
    }, () => setRows([]))
  }, [session, kind, count])
  return rows
}
export function useChat(): RoomChatMessage[] {
  const blocked = useBlocked()
  const messages = useFeed<RoomChatMessage>('chat',50)
  return blocked ? messages.filter(message=>!blocked.has(message.uid)) : []
}
export const useReactions = () => useFeed<Reaction>('reactions',20)
