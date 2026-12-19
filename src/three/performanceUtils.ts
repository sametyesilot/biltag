import type { AreaDef } from '../types/index.ts'

export interface SeatDetailLevel {
  lowDetail: boolean
  castShadows: boolean
  showLabel: boolean
}

export function collectAreaModelUrls(areaDef: AreaDef): string[] {
  const seen = new Set<string>()
  const urls: string[] = []

  const pushUnique = (url?: string) => {
    if (!url || seen.has(url)) return
    seen.add(url)
    urls.push(url)
  }

  pushUnique(areaDef.baseModel)
  for (const item of areaDef.items) {
    pushUnique(item.model)
  }
  return urls
}

export function computeSeatDetailLevel(
  seatIndex: number,
  focusedSeat: number,
): SeatDetailLevel {
  const distance = Math.abs(seatIndex - focusedSeat)
  if (distance >= 2) {
    return {
      lowDetail: true,
      castShadows: false,
      showLabel: false,
    }
  }
  return {
    lowDetail: false,
    castShadows: true,
    showLabel: true,
  }
}
