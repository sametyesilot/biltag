import type { AreaDef, AreaId, DuelDef, DuelRound } from '@/types'
import type { LevelVocabWord } from './randomScenario'

const vocabLoaders = import.meta.glob<{ default: { areaId: string; words: LevelVocabWord[] } }>(
  '../../content/vocabulary/*.json',
)

const duelLoaders = import.meta.glob<{ default: DuelDef }>(
  '../../content/duels/*.json',
)

const vocabCache = new Map<AreaId, LevelVocabWord[]>()
const duelCache = new Map<AreaId, DuelRound[]>()

export async function loadAreaRandomPool(areaId: AreaId): Promise<{
  levelWords: LevelVocabWord[]
  duelRounds: DuelRound[]
}> {
  const [levelWords, duelRounds] = await Promise.all([
    loadVocabWords(areaId),
    loadDuelRounds(areaId),
  ])
  return { levelWords, duelRounds }
}

/** The areas with their level lists (A1-C2) added to the words. */
export async function withLevelWords(areas: readonly AreaDef[]): Promise<AreaDef[]> {
  return Promise.all(areas.map(async (area) => ({ ...area, vocabulary: [...area.vocabulary, ...(await loadVocabWords(area.id))] })))
}

async function loadVocabWords(areaId: AreaId): Promise<LevelVocabWord[]> {
  const cached = vocabCache.get(areaId)
  if (cached) return cached
  const loader = vocabLoaders[`../../content/vocabulary/${areaId}.json`]
  if (!loader) return []
  try {
    const mod = await loader()
    const words = mod.default?.words ?? []
    vocabCache.set(areaId, words)
    return words
  } catch {
    return []
  }
}

async function loadDuelRounds(areaId: AreaId): Promise<DuelRound[]> {
  const cached = duelCache.get(areaId)
  if (cached) return cached
  const loader = duelLoaders[`../../content/duels/${areaId}.json`]
  if (!loader) return []
  try {
    const mod = await loader()
    const rounds = mod.default?.rounds ?? []
    duelCache.set(areaId, rounds)
    return rounds
  } catch {
    return []
  }
}
