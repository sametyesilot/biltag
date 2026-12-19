import type { AreaId } from '@/types'

/** Günün sırası. Ana sayfa ve harita halkası bunu kullanır; three.js yüklenmesin diye ayrı dosyada. */
export const RING_ORDER: AreaId[] = [
  'room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'car', 'market', 'gym', 'pizzeria', 'pharmacy',
]

/** Sonsuz dönen halkada (eksi de olabilen) yerin 0..n-1 sırası. */
export const ringStop = (pos: number, n: number) => ((Math.round(pos) % n) + n) % n

/** Hareket bitince halka tam bir mekânda dursun: yön yönünde azıcık gidildiyse sıradakine, yoksa yerine. */
export function ringSettle(pos: number, from: number): number {
  const moved = pos - from
  if (Math.abs(moved) < 0.15) return Math.round(from)
  return moved > 0 ? Math.ceil(pos - 0.15) : Math.floor(pos + 0.15)
}

/** "Ulaşım / Otobüs Durağı" → "Ulaşım": büyük başlıkta tek kelime yeter. */
export const shortName = (name: string) => name.split('/')[0]!.trim()
