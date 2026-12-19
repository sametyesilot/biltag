import type { AreaDef, AreaId } from '../types/index.ts'

const areaModules = import.meta.glob<{ default: AreaDef }>(
  '../../content/areas/*.json',
  { eager: true },
)

const areasById = new Map<AreaId, AreaDef>()
let mockArea: AreaDef | undefined

for (const [path, module] of Object.entries(areaModules)) {
  const area = module.default
  if (path.endsWith('/_mock.json')) {
    mockArea = area
    continue
  }

  if (area?.id) {
    areasById.set(area.id, area)
  }
}

/** Loads an area's bundled JSON definition, falling back to the mock when needed. */
export function loadArea(areaId: AreaId): AreaDef {
  const area = areasById.get(areaId)
  if (area) return area

  if (mockArea) return { ...mockArea, id: areaId }

  throw new Error(`Area content not found for "${areaId}", and no mock area is available.`)
}
