import type { AreaId } from '@/types'

/** Günün sırası. Ana sayfa ve harita halkası bunu kullanır; three.js yüklenmesin diye ayrı dosyada. */
export const RING_ORDER: AreaId[] = [
  'room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'market', 'gym', 'pizzeria', 'pharmacy',
]

/** Scroll (0..1) → halkadaki yer (0..n-1). Her mekân önde biraz bekler, arada yumuşakça dönülür. */
export function ringPosition(progress: number, n: number): number {
  const p = Math.min(1, Math.max(0, progress || 0)) * (n - 1)
  const i = Math.floor(p)
  const f = Math.min(1, Math.max(0, (p - i - 0.2) / 0.6))
  return i + f * f * (3 - 2 * f)
}

/** "Ulaşım / Otobüs Durağı" → "Ulaşım": büyük başlıkta tek kelime yeter. */
export const shortName = (name: string) => name.split('/')[0]!.trim()
