import type { AreaDef, ItemDef, Rarity } from '../types/index.ts'

export const SEAT_SPACING = 4

export type AreaSlotWithReplaces = AreaDef['slots'][number]

export interface AreaMarkers {
  seat: [number, number, number]
  camera1p: [number, number, number]
  /** 3. şahıs kamerasının uzaklık çarpanı (araba: daha geriden). */
  pull3p?: number
}

export interface ResolvedSlotItem {
  slot: AreaSlotWithReplaces
  item: ItemDef
  fallbackModel?: string
  position: [number, number, number]
  rotation: [number, number, number]
}

export function resolvePlacedItems(
  areaDef: AreaDef,
  placed: Record<string, string> = {},
): ResolvedSlotItem[] {
  const itemById = new Map<string, ItemDef>()
  for (const item of areaDef.items) {
    itemById.set(item.id, item)
  }

  const resolved: ResolvedSlotItem[] = []
  for (const slot of areaDef.slots as AreaSlotWithReplaces[]) {
    const itemId = placed[slot.id]
    if (!itemId) continue
    const item = itemById.get(itemId)
    if (!item) continue
    const variantBase = item.variantOf ? itemById.get(item.variantOf) : undefined
    resolved.push({
      slot,
      item,
      fallbackModel: variantBase?.model,
      position: slot.position,
      rotation: slot.rotation ?? [0, 0, 0],
    })
  }
  return resolved
}

export function resolveHiddenBaseNodes(
  slots: AreaSlotWithReplaces[],
  placed: Record<string, string> = {},
): string[] {
  const hidden: string[] = []
  for (const slot of slots) {
    if (slot.replaces && placed[slot.id]) {
      hidden.push(slot.replaces)
    }
  }
  return hidden
}

export function isValidGlbResponse(contentType: string | null): boolean {
  if (!contentType) return false
  const normalized = contentType.toLowerCase()
  if (normalized.includes('text/html') || normalized.includes('application/json')) {
    return false
  }
  return (
    normalized.includes('model/gltf-binary') ||
    normalized.includes('model/gltf+json') ||
    normalized.includes('application/octet-stream')
  )
}

export function getSlotWorldPosition(
  localPosition: [number, number, number],
  seatIndex: number,
  spacing: number = SEAT_SPACING,
): [number, number, number] {
  return [localPosition[0] + seatIndex * spacing, localPosition[1], localPosition[2]]
}

export function getRarityAccentColor(rarity: Rarity): string {
  switch (rarity) {
    case 'common':
      return '#94a3b8'
    case 'rare':
      return '#38bdf8'
    case 'epic':
      return '#a855f7'
    case 'legendary':
      return '#f59e0b'
  }
}

export function getEnvironmentPresetForTime(
  timeOfDay: string,
): 'apartment' | 'city' | 'dawn' | 'sunset' | 'night' {
  const hour = Number.parseInt(timeOfDay.split(':')[0] ?? '12', 10)
  if (Number.isNaN(hour)) return 'apartment'
  if (hour < 9) return 'dawn'
  if (hour < 17) return 'apartment'
  if (hour < 20) return 'sunset'
  return 'night'
}
