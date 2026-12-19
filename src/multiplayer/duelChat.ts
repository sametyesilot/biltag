import { useEffect, useState } from 'react'
import { get, onValue, ref, serverTimestamp, set } from 'firebase/database'
import { services } from '../firebase/client.ts'
import { gradeChatReply } from '../ai/index.ts'
import type { DuelSession } from '../types/duel.ts'

/**
 * Canlı sohbet düellosu. Mesajlar `duelChat/{duelId}/{n}` altında sırayla durur (n = 0, 1, 2 …).
 * Kapıyı çalan (host) ilk cümleyi yazar: çift sıralar host'un, tek sıralar misafirin.
 * Her cevabı gönderen istemci puanlar (karşı tarafın son cümlesine uygunluk + İngilizce) ve puanı mesajla birlikte yazar.
 */
export const CHAT_TURNS = 10 // toplam mesaj: kişi başı 5
export const CHAT_MAX_LEN = 240

export interface ChatLine {
  n: number
  uid: string
  text: string
  points: number
  relevance: number
  english: number
  note: string
  ts: number
}

const lineRef = (duelId: string, n?: number) => ref(services().realtime, `duelChat/${duelId}` + (n === undefined ? '' : `/${n}`))

/** Sıradaki konuşmacı: çift sırada host, tek sırada misafir. */
export const speakerAt = (duel: Pick<DuelSession, 'hostUid' | 'guestUid'>, n: number) => (n % 2 === 0 ? duel.hostUid : duel.guestUid)

export function chatScores(duel: Pick<DuelSession, 'hostUid' | 'guestUid'>, lines: readonly ChatLine[]) {
  const s: Record<string, number> = { [duel.hostUid]: 0, [duel.guestUid]: 0 }
  for (const l of lines) if (l.uid in s) s[l.uid] += l.points
  return s
}

function parse(val: unknown): ChatLine[] {
  if (!val || typeof val !== 'object') return []
  const entries = Array.isArray(val) ? val.map((v, i) => [String(i), v] as const) : Object.entries(val as Record<string, unknown>)
  return entries
    .filter(([, v]) => v && typeof v === 'object')
    .map(([k, v]) => ({ n: Number(k), ...(v as Omit<ChatLine, 'n'>) }))
    .sort((a, b) => a.n - b.n)
}

/** Kesinleşmiş toplamlar (düelloyu bitirirken iki taraf aynı sonucu hesaplar). */
export async function readChatScores(duel: DuelSession) {
  return chatScores(duel, parse((await get(lineRef(duel.id))).val()))
}

/** Sıradaki cümleyi gönderir: sıra sende değilse ya da sohbet bittiyse hata verir. */
export async function sendChatLine(
  duel: DuelSession,
  lines: readonly ChatLine[],
  text: string,
  context: { situation?: string; targetPhrases?: readonly string[] } = {},
) {
  const uid = services().auth.currentUser?.uid
  if (!uid) throw new Error('Giriş gerekli.')
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX_LEN)
  if (!clean) throw new Error('Bir cümle yaz.')
  if (duel.status !== 'active') throw new Error('Düello henüz başlamadı.')
  const n = lines.length
  if (n >= CHAT_TURNS) throw new Error('Sohbet bitti.')
  if (speakerAt(duel, n) !== uid) throw new Error('Sıra rakibinde.')
  const previous = n > 0 ? lines[n - 1].text : null
  const grade = await gradeChatReply(previous, clean, context)
  await set(lineRef(duel.id, n), { uid, text: clean, ...grade, ts: serverTimestamp() })
  return grade
}

/** Sohbeti canlı dinler. */
export function useDuelChat(duelId: string | null | undefined) {
  const [lines, setLines] = useState<ChatLine[]>([])
  useEffect(() => {
    if (!duelId) { setLines([]); return }
    return onValue(lineRef(duelId), (s) => setLines(parse(s.val())), () => setLines([]))
  }, [duelId])
  return lines
}
