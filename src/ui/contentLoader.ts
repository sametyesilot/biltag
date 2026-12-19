import type { AreaDef, AreaId, PlacementQuestion, WardrobeItem } from '@/types'
import { resolveAreaDef } from '@/three/areaContent'
import placementData from '../../content/placement.json'
import wardrobeData from '../../content/wardrobe.json'

export const AREA_ORDER: readonly AreaId[] = [
  'room',
  'kitchen',
  'transit',
  'school',
  'library',
  'cafe',
  'car',
  'pizzeria',
  'market',
  'gym',
  'pharmacy',
] as const

export interface AreaRouteMeta {
  id: AreaId
  period: 'morning' | 'midday' | 'afternoon' | 'evening'
  periodLabel: string
  tagline: string
  accent: string
  has3DShowcase?: boolean
}

export const AREA_ROUTE_META: Record<AreaId, AreaRouteMeta> = {
  room: {
    id: 'room',
    period: 'morning',
    periodLabel: 'Sabah',
    tagline: 'Uyanma, günlük rutin ve teknoloji kelimeleri',
    accent: '#fbbf24',
    has3DShowcase: true,
  },
  kitchen: {
    id: 'kitchen',
    period: 'morning',
    periodLabel: 'Kahvaltı',
    tagline: 'Malzemeler, mutfak aletleri ve pişirme fiilleri',
    accent: '#f59e0b',
  },
  transit: {
    id: 'transit',
    period: 'midday',
    periodLabel: 'Yol',
    tagline: 'Yol sorma, bilet alma, saat ve güzergâh',
    accent: '#38bdf8',
  },
  school: {
    id: 'school',
    period: 'midday',
    periodLabel: 'Gün İçi',
    tagline: 'Derste soru sorma, ödev ve arkadaş diyalogları',
    accent: '#60a5fa',
  },
  library: {
    id: 'library',
    period: 'midday',
    periodLabel: 'Çalışma',
    tagline: 'Kitap ödünç alma, üyelik ve okuma-anlama',
    accent: '#34d399',
    has3DShowcase: true,
  },
  cafe: {
    id: 'cafe',
    period: 'afternoon',
    periodLabel: 'Ara',
    tagline: 'Kahve siparişi, small talk ve buluşma',
    accent: '#fb923c',
  },
  car: {
    id: 'car',
    period: 'afternoon',
    periodLabel: 'Akşamüstü',
    tagline: 'Yol tarifi, şarj istasyonu, park ve yolculuk sohbeti',
    accent: '#38bdf8',
  },
  pizzeria: {
    id: 'pizzeria',
    period: 'evening',
    periodLabel: 'Akşam Yemeği',
    tagline: 'Menü okuma, sipariş verme, sohbet ve hesap',
    accent: '#f97316',
    has3DShowcase: true,
  },
  market: {
    id: 'market',
    period: 'evening',
    periodLabel: 'Alışveriş',
    tagline: 'Alışveriş listesi, fiyat/miktar ve kasa',
    accent: '#a78bfa',
  },
  gym: {
    id: 'gym',
    period: 'evening',
    periodLabel: 'Akşam',
    tagline: 'Egzersiz kelimeleri ve eğitmenle diyalog',
    accent: '#22d3ee',
  },
  pharmacy: {
    id: 'pharmacy',
    period: 'evening',
    periodLabel: 'Gerektiğinde',
    tagline: 'Şikâyet anlatma, randevu ve ilaç talimatı',
    accent: '#818cf8',
  },
}

const areaCache = new Map<AreaId, AreaDef>()

export function getAreaById(areaId: AreaId): AreaDef {
  const cached = areaCache.get(areaId)
  if (cached) return cached
  const resolved = resolveAreaDef(areaId)
  areaCache.set(areaId, resolved)
  return resolved
}

export function getAllAreas(): AreaDef[] {
  return AREA_ORDER.map((id) => getAreaById(id))
}

export function getPlacementQuestions(): PlacementQuestion[] {
  return placementData.questions as PlacementQuestion[]
}

export function getWardrobeItems(): WardrobeItem[] {
  return wardrobeData.items as WardrobeItem[]
}

export function isValidAreaId(value: string | undefined): value is AreaId {
  return Boolean(value && (AREA_ORDER as readonly string[]).includes(value))
}

export function scorePlacement(
  questions: PlacementQuestion[],
  answers: Record<number, number>,
): 'A1' | 'A2' | 'B1' | 'B2' {
  const levels: ('A1' | 'A2' | 'B1' | 'B2')[] = ['A1', 'A2', 'B1', 'B2']
  let highest: 'A1' | 'A2' | 'B1' | 'B2' = 'A1'

  for (const level of levels) {
    const indices = questions
      .map((q, idx) => (q.level === level ? idx : -1))
      .filter((idx) => idx >= 0)
    if (indices.length === 0) continue
    const correctCount = indices.filter((idx) => answers[idx] === questions[idx].answer).length
    if (correctCount / indices.length >= 2 / 3) {
      highest = level
    }
  }
  return highest
}
