import type { AreaDef, AreaId } from '@/types'
import type { AreaMarkers, AreaSlotWithReplaces } from './areaSceneUtils.ts'

interface BlenderSlotExport {
  areaId: string
  slots?: AreaSlotWithReplaces[]
  markers?: Partial<AreaMarkers>
}

const rawModules = import.meta.glob<{ default: AreaDef }>(
  '../../content/areas/*.json',
  { eager: true },
)

const blenderSlotModules = import.meta.glob<{ default: BlenderSlotExport }>(
  '../../blender/slots/*.json',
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

const blenderSlotsByArea = new Map<string, BlenderSlotExport>()
for (const mod of Object.values(blenderSlotModules)) {
  const data = mod.default
  if (data?.areaId) {
    blenderSlotsByArea.set(data.areaId, data)
  }
}

const DEFAULT_MARKERS: AreaMarkers = {
  seat: [0, 0.48, 0.62],
  camera1p: [0, 1.18, 0.58],
}

export function resolveAreaWithMarkers(
  areaId?: AreaId,
  explicitAreaDef?: AreaDef,
): { areaDef: AreaDef; markers: AreaMarkers } {
  const baseDef: AreaDef = explicitAreaDef
    ? explicitAreaDef
    : areaId && areasById.has(areaId)
      ? areasById.get(areaId)!
      : fallbackArea
        ? areaId
          ? { ...fallbackArea, id: areaId }
          : fallbackArea
        : {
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

  const blenderData = blenderSlotsByArea.get(baseDef.id)
  if (!blenderData) {
    return { areaDef: baseDef, markers: DEFAULT_MARKERS }
  }

  const blenderSlotMap = new Map<string, AreaSlotWithReplaces>()
  for (const s of blenderData.slots ?? []) {
    blenderSlotMap.set(s.id, s)
  }

  const seenIds = new Set<string>()
  const mergedSlots: AreaSlotWithReplaces[] = baseDef.slots.map((slot) => {
    seenIds.add(slot.id)
    const override = blenderSlotMap.get(slot.id)
    if (!override) return slot
    return {
      ...slot,
      position: override.position ?? slot.position,
      rotation: override.rotation ?? slot.rotation,
      replaces: override.replaces ?? slot.replaces,
    }
  })

  for (const s of blenderData.slots ?? []) {
    if (!seenIds.has(s.id)) {
      mergedSlots.push(s)
    }
  }

  const markers: AreaMarkers = {
    seat: blenderData.markers?.seat ?? DEFAULT_MARKERS.seat,
    camera1p: blenderData.markers?.camera1p ?? DEFAULT_MARKERS.camera1p,
    ...(baseDef.id === 'car' ? { pull3p: 2.2 } : {}),
  }

  return {
    areaDef: { ...baseDef, slots: mergedSlots },
    markers,
  }
}

export function resolveAreaDef(areaId?: AreaId, explicitAreaDef?: AreaDef): AreaDef {
  return resolveAreaWithMarkers(areaId, explicitAreaDef).areaDef
}
