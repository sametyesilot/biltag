import type { AreaId } from '../types/index.ts'
import type { DuelDef } from '../types/duel.ts'

/** Loads an area's duel content on demand. Rejects when the area has no duel file yet. */
export async function loadDuel(areaId: AreaId): Promise<DuelDef> {
  const files = import.meta.glob<{ default: DuelDef }>('../../content/duels/*.json')
  const load = files[`../../content/duels/${areaId}.json`]
  if (!load) throw new Error('Bu alanda henüz düello içeriği yok.')
  return (await load()).default
}
