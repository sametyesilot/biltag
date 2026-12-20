import { matchAnswerToReferences } from './bilgeEmbedding.ts'

/** Bilge'nin "anlamca aynı" sayacağı en düşük benzerlik. Kısa kelimelerde zıt anlamlar da yakın çıkabildiği için yüksek tutulur. */
export const BILGE_ACCEPT = 0.9
const MIN_WORDS = 2

export function bilgeEnabled() {
  return !!import.meta.env?.VITE_BILGE_API_URL
}

/**
 * Birebir eşleşmeyen yazılı cevabı Bilge ile anlamca kontrol eder.
 * Tek kelimelik cevaplarda (hot/cold gibi) yanlış kabul riski yüksek olduğu için sadece çok kelimeli cevaplarda çalışır.
 * Sunucu kapalıysa, giriş yoksa ya da hata olursa false döner; oyun eski kurala göre devam eder.
 */
export async function bilgeAccepts(answer: string, expected: string[]): Promise<boolean> {
  const text = answer.trim()
  if (!bilgeEnabled() || !text || expected.length === 0) return false
  if (text.split(/\s+/).length < MIN_WORDS) return false
  try {
    const r = await matchAnswerToReferences(text, expected)
    return r.similarity >= BILGE_ACCEPT
  } catch {
    return false
  }
}
