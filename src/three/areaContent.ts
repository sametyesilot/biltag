import type { AreaDef, AreaId } from '@/types'

const rawModules = import.meta.glob<{ default: AreaDef }>(
  '../../content/areas/*.json',
  { eager: true },
)

const areasById = new Map<string, AreaDef>()
let fallbackArea: AreaDef | null = null

for (const [path, mod] of Object.entries(rawModules)) {
  const def = mod.default
  if (!def || typeof def !== 'object') continue
  if (path.endsWith('/_mock.json')) {
    fallbackArea = def
    continue
  }
  if (def.id) {
    areasById.set(def.id, def)
  }
}

export function resolveAreaDef(areaId?: AreaId, explicitAreaDef?: AreaDef): AreaDef {
  if (explicitAreaDef) return explicitAreaDef
  if (areaId && areasById.has(areaId)) {
    return areasById.get(areaId)!
  }
  if (fallbackArea) {
    return areaId ? { ...fallbackArea, id: areaId } : fallbackArea
  }
  return {
    id: areaId ?? 'room',
    name: areaId ?? 'Alan',
    nameEn: areaId ?? 'Area',
    timeOfDay: '12:00',
    tokenName: 'Token',
    baseModel: `/models/areas/${areaId ?? 'room'}/base.glb`,
    slots: [],
    items: [],
    vocabulary: [],
    phrases: [],
    scenarios: [],
  }
}
