import { DRILL_REWARDS } from '../game/earnings.ts'
import { isSpeakable } from './speechMatch.ts'
import { contentLevel, levelRank } from '../game/level.ts'
import type { AreaDef, DuelRound, ScenarioDef, TaskDef, UserLevel } from '../types/index.ts'

export type CefrLevel = UserLevel

export interface LevelVocabWord {
  en: string
  pos?: string
  level: CefrLevel
  tr: string
  example: string
  exampleTr?: string
  voa?: { line: string; lesson: string; url: string }
}

export interface GeneratedScenario extends ScenarioDef {
  isGenerated: true
  generatedAt: number
}

export interface ShuffledOptions {
  options: string[]
  answer: number
  originalIndices: number[]
}

export interface GenerateRandomScenarioInput {
  areaDef: AreaDef
  levelWords?: readonly LevelVocabWord[]
  duelRounds?: readonly DuelRound[]
  userLevel?: CefrLevel
  usedKeys?: Set<string>
  taskCount?: number
  setNumber?: number
  /** The browser can listen, so one task of the set is said aloud. */
  speaking?: boolean
  rng?: () => number
}

interface UnifiedVocab {
  key: string
  en: string
  tr: string
  level: CefrLevel
  example: string
  exampleTr?: string
  voaLine?: string
}

const RANDOM_TITLES = [
  'Rastgele Pratik',
  'Kelime & Kalıp Karışımı',
  'Günlük Hayat Turu',
  'Hızlı Dil Egzersizi',
  'Canlı Kelime Avı',
] as const

// The saved amounts; progress.ts pays exactly these.
const BASE_REWARDS = DRILL_REWARDS

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

export function shuffleOptions(
  options: readonly string[],
  correctIndex: number,
  rng: () => number = Math.random,
): ShuffledOptions {
  const indexed = options.map((text, originalIdx) => ({ text, originalIdx }))
  const shuffled = shuffleArray(indexed, rng)
  const answer = shuffled.findIndex((entry) => entry.originalIdx === correctIndex)
  return {
    options: shuffled.map((entry) => entry.text),
    answer: answer >= 0 ? answer : 0,
    originalIndices: shuffled.map((entry) => entry.originalIdx),
  }
}

export function pickInitialScenarioIndex(
  scenarios: readonly ScenarioDef[],
  completedIds: readonly string[],
  preferEasy: boolean,
  rng: () => number = Math.random,
): number {
  if (scenarios.length === 0) return 0
  const completed = new Set(completedIds)
  const indices = scenarios.map((_, idx) => idx)

  if (preferEasy) {
    const easyUncompleted = indices.filter(
      (idx) => scenarios[idx].level === 'A1' && !completed.has(scenarios[idx].id),
    )
    if (easyUncompleted.length > 0) {
      return easyUncompleted[Math.floor(rng() * easyUncompleted.length)]
    }
    const easyAll = indices.filter((idx) => scenarios[idx].level === 'A1')
    if (easyAll.length > 0) {
      return easyAll[Math.floor(rng() * easyAll.length)]
    }
  }

  const uncompleted = indices.filter((idx) => !completed.has(scenarios[idx].id))
  const pool = uncompleted.length > 0 ? uncompleted : indices
  return pool[Math.floor(rng() * pool.length)]
}

export function pickNextScenarioIndex(
  scenarios: readonly ScenarioDef[],
  currentIdx: number,
  completedIds: readonly string[],
  rng: () => number = Math.random,
): number {
  if (scenarios.length <= 1) return 0
  const completed = new Set(completedIds)
  const others = scenarios
    .map((_, idx) => idx)
    .filter((idx) => idx !== currentIdx)
  const uncompletedOthers = others.filter((idx) => !completed.has(scenarios[idx].id))
  const pool = uncompletedOthers.length > 0 ? uncompletedOthers : others
  return pool[Math.floor(rng() * pool.length)]
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildUnifiedVocab(
  areaDef: AreaDef,
  levelWords: readonly LevelVocabWord[],
): UnifiedVocab[] {
  const map = new Map<string, UnifiedVocab>()

  for (const w of levelWords) {
    const norm = w.en.trim().toLowerCase()
    if (!norm || !w.tr.trim()) continue
    map.set(norm, {
      key: `vocab:${norm}`,
      en: w.en.trim(),
      tr: w.tr.trim(),
      level: w.level,
      example: w.example?.trim() || '',
      exampleTr: w.exampleTr?.trim() || undefined,
      voaLine: w.voa?.line?.trim() || undefined,
    })
  }

  for (const w of areaDef.vocabulary) {
    const norm = w.en.trim().toLowerCase()
    if (!norm || !w.tr.trim()) continue
    if (!map.has(norm)) {
      map.set(norm, {
        key: `vocab:${norm}`,
        en: w.en.trim(),
        tr: w.tr.trim(),
        level: 'A1',
        example: w.example?.trim() || '',
      })
    }
  }

  return Array.from(map.values())
}

function pickUniqueDistractors<T>(
  pool: readonly T[],
  excludeValue: string,
  getText: (item: T) => string,
  count: number,
  rng: () => number,
): string[] {
  const seen = new Set<string>([excludeValue.trim().toLowerCase()])
  const distractors: string[] = []
  for (const item of shuffleArray(pool, rng)) {
    const text = getText(item).trim()
    const key = text.toLowerCase()
    if (!text || seen.has(key)) continue
    seen.add(key)
    distractors.push(text)
    if (distractors.length >= count) break
  }
  return distractors
}

function vocabKey(en: string): string {
  return `vocab:${en.trim().toLowerCase()}`
}

function phraseKey(en: string): string {
  return `phrase:${en.trim().toLowerCase()}`
}

function takeFresh<T>(
  candidates: readonly T[],
  getKeys: (item: T) => readonly string[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): T | null {
  if (candidates.length === 0) return null
  const unusedInScenario = candidates.filter((c) =>
    getKeys(c).every((key) => !scenarioUsedKeys.has(key)),
  )
  if (unusedInScenario.length === 0) return null
  const fresh = unusedInScenario.filter((c) => getKeys(c).every((key) => !usedKeys.has(key)))
  const pool = fresh.length > 0 ? fresh : unusedInScenario
  const chosen = pool[Math.floor(rng() * pool.length)]
  for (const key of getKeys(chosen)) {
    usedKeys.add(key)
    scenarioUsedKeys.add(key)
  }
  return chosen
}

function makeVocabEnToTrTask(
  vocabPool: readonly UnifiedVocab[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  if (vocabPool.length < 4) return null
  const target = takeFresh(vocabPool, (v) => [v.key], usedKeys, scenarioUsedKeys, rng)
  if (!target) return null
  const distractors = pickUniqueDistractors(vocabPool, target.tr, (v) => v.tr, 3, rng)
  if (distractors.length < 3) return null
  const shuffled = shuffleOptions([target.tr, ...distractors], 0, rng)
  const exampleNote = target.example
    ? ` Örnek: "${target.example}"${target.exampleTr ? ` (${target.exampleTr})` : ''}`
    : ''
  return {
    type: 'choice',
    question: `"${target.en}" kelimesinin Türkçesi nedir?`,
    options: shuffled.options,
    answer: shuffled.answer,
    explanation: `"${target.en}" = ${target.tr}.${exampleNote}`,
    word: target.en,
    reward: BASE_REWARDS.choice,
  }
}

function makeVocabTrToEnTask(
  vocabPool: readonly UnifiedVocab[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  if (vocabPool.length < 4) return null
  const target = takeFresh(vocabPool, (v) => [v.key], usedKeys, scenarioUsedKeys, rng)
  if (!target) return null
  const distractors = pickUniqueDistractors(vocabPool, target.en, (v) => v.en, 3, rng)
  if (distractors.length < 3) return null
  const shuffled = shuffleOptions([target.en, ...distractors], 0, rng)
  const exampleNote = target.example ? ` Örnek: "${target.example}"` : ''
  return {
    type: 'choice',
    question: `"${target.tr}" anlamındaki İngilizce kelime hangisidir?`,
    options: shuffled.options,
    answer: shuffled.answer,
    explanation: `${target.tr} → "${target.en}".${exampleNote}`,
    word: target.en,
    reward: BASE_REWARDS.choice,
  }
}

/** Örnek cümledeki kelimeyi boşlukla değiştirir; kelime boşluk sorusuna uygun değilse `null`. */
export function blankOut(en: string, example: string): string | null {
  if (!example || en.length < 3 || en.includes(' ')) return null
  const regex = new RegExp(`\\b${escapeRegExp(en)}\\b`, 'i')
  return regex.test(example) ? example.replace(regex, '___') : null
}

function makeFillBlankTask(
  vocabPool: readonly UnifiedVocab[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  const usable = vocabPool.filter((v) => blankOut(v.en, v.example) !== null)
  const target = takeFresh(usable, (v) => [v.key], usedKeys, scenarioUsedKeys, rng)
  if (!target) return null
  const blanked = blankOut(target.en, target.example)
  const sentence = target.exampleTr
    ? `${blanked} (${target.exampleTr})`
    : `${blanked} (İpucu: ${target.tr})`
  return {
    type: 'fillBlank',
    sentence,
    answer: [target.en],
    reward: BASE_REWARDS.fillBlank,
  }
}

function makeListeningTask(
  areaDef: AreaDef,
  vocabPool: readonly UnifiedVocab[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  interface ListenEntry {
    key: string
    audioText: string
    tr: string
  }

  const entries: ListenEntry[] = []
  for (const p of areaDef.phrases) {
    if (p.en.trim() && p.tr.trim()) {
      entries.push({ key: phraseKey(p.en), audioText: p.en.trim(), tr: p.tr.trim() })
    }
  }
  for (const v of vocabPool) {
    if (v.example && v.exampleTr) {
      entries.push({ key: v.key, audioText: v.example, tr: v.exampleTr })
    }
  }
  if (entries.length < 4) return null

  const target = takeFresh(entries, (e) => [e.key], usedKeys, scenarioUsedKeys, rng)
  if (!target) return null
  const distractors = pickUniqueDistractors(entries, target.tr, (e) => e.tr, 3, rng)
  if (distractors.length < 3) return null
  const shuffled = shuffleOptions([target.tr, ...distractors], 0, rng)

  return {
    type: 'listening',
    audioText: target.audioText,
    question: 'Dinlediğin İngilizce ifadenin anlamı nedir?',
    options: shuffled.options,
    answer: shuffled.answer,
    reward: BASE_REWARDS.listening,
  }
}

function makeSpeakingTask(
  areaDef: AreaDef,
  vocabPool: readonly UnifiedVocab[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  const entries = [
    ...areaDef.phrases.map((p) => ({ key: phraseKey(p.en), text: p.en.trim(), tr: p.tr.trim() })),
    ...vocabPool.map((v) => ({ key: v.key, text: v.example, tr: v.exampleTr ?? '' })),
  ].filter((entry) => entry.tr && isSpeakable(entry.text))
  const target = takeFresh(entries, (e) => [e.key], usedKeys, scenarioUsedKeys, rng)
  return target && { type: 'speaking', text: target.text, textTr: target.tr, reward: BASE_REWARDS.speaking }
}

function makeSituationTask(
  areaDef: AreaDef,
  duelRounds: readonly DuelRound[],
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  if (duelRounds.length > 0) {
    const round = takeFresh(duelRounds, (r) => [`duel:${r.id}`], usedKeys, scenarioUsedKeys, rng)
    if (round && round.options.length >= 2) {
      const bestIdx = round.options.findIndex((opt) => opt.quality === 3)
      const correctIdx = bestIdx >= 0 ? bestIdx : 0
      const shuffled = shuffleOptions(
        round.options.map((opt) => opt.text),
        correctIdx,
        rng,
      )
      return {
        type: 'choice',
        question: `${round.situation.tr} — "${round.npc}"`,
        options: shuffled.options,
        answer: shuffled.answer,
        explanation: round.options[correctIdx]?.feedback || 'En doğal ifade!',
        reward: BASE_REWARDS.choice,
      }
    }
  }

  if (areaDef.phrases.length >= 4) {
    const target = takeFresh(
      areaDef.phrases,
      (p) => [phraseKey(p.en)],
      usedKeys,
      scenarioUsedKeys,
      rng,
    )
    if (target) {
      const distractors = pickUniqueDistractors(areaDef.phrases, target.en, (p) => p.en, 3, rng)
      if (distractors.length >= 3) {
        const shuffled = shuffleOptions([target.en, ...distractors], 0, rng)
        return {
          type: 'choice',
          question: `Durum: ${target.context}. Ne dersin?`,
          options: shuffled.options,
          answer: shuffled.answer,
          explanation: `"${target.en}" (${target.tr})`,
          reward: BASE_REWARDS.choice,
        }
      }
    }
  }

  return null
}

function makeObjectNameTask(
  areaDef: AreaDef,
  usedKeys: Set<string>,
  scenarioUsedKeys: Set<string>,
  rng: () => number,
): TaskDef | null {
  if (areaDef.items.length === 0) return null
  const getItemKeys = (it: AreaDef['items'][number]): string[] => {
    const keys = [`obj:${it.id}`, vocabKey(it.nameEn)]
    const simplified = it.nameEn.replace(/\([^)]*\)/g, '').trim()
    if (simplified && simplified.toLowerCase() !== it.nameEn.trim().toLowerCase()) {
      keys.push(vocabKey(simplified))
    }
    return keys
  }
  const item = takeFresh(areaDef.items, getItemKeys, usedKeys, scenarioUsedKeys, rng)
  if (!item) return null
  const answers = [item.nameEn]
  const simplified = item.nameEn.replace(/\([^)]*\)/g, '').trim()
  if (simplified && simplified.toLowerCase() !== item.nameEn.toLowerCase()) {
    answers.push(simplified)
  }
  return {
    type: 'objectName',
    itemId: item.id,
    answer: answers,
    reward: BASE_REWARDS.objectName,
  }
}

/** Words of the level; a short list (C1, C2) is filled up with the levels below it. */
function wordsNear(words: readonly UnifiedVocab[], level: CefrLevel): readonly UnifiedVocab[] {
  for (let low = levelRank(level); low >= 0; low -= 1) {
    const near = words.filter((w) => levelRank(w.level) <= levelRank(level) && levelRank(w.level) >= low)
    if (near.length >= 8) return near
  }
  return words
}

export function generateRandomScenario({
  areaDef,
  levelWords = [],
  duelRounds = [],
  userLevel = 'A1',
  usedKeys = new Set<string>(),
  taskCount = 5,
  setNumber = 1,
  speaking = false,
  rng = Math.random,
}: GenerateRandomScenarioInput): GeneratedScenario {
  // C1 and C2 words would be too hard for everyone below those levels.
  const hardest = Math.max(levelRank('B2'), levelRank(userLevel))
  const allVocab = buildUnifiedVocab(areaDef, levelWords.filter((w) => levelRank(w.level) <= hardest))
  // Prefer words near user's level (or mix all so there's always plenty of variety)
  const vocabPool = wordsNear(allVocab, userLevel)

  // Reset history gently if almost everything has been seen so endless play never stalls
  const totalPoolSize =
    allVocab.length + areaDef.phrases.length + areaDef.items.length + duelRounds.length
  if (totalPoolSize > 0 && usedKeys.size >= Math.max(12, Math.floor(totalPoolSize * 0.75))) {
    usedKeys.clear()
  }

  const scenarioUsedKeys = new Set<string>()

  const builders: Array<() => TaskDef | null> = shuffleArray(
    [
      () => makeSituationTask(areaDef, duelRounds, usedKeys, scenarioUsedKeys, rng),
      () => makeVocabEnToTrTask(vocabPool, usedKeys, scenarioUsedKeys, rng),
      () => makeListeningTask(areaDef, allVocab, usedKeys, scenarioUsedKeys, rng),
      () => makeFillBlankTask(allVocab, usedKeys, scenarioUsedKeys, rng),
      () => makeObjectNameTask(areaDef, usedKeys, scenarioUsedKeys, rng),
      () => makeVocabTrToEnTask(vocabPool, usedKeys, scenarioUsedKeys, rng),
    ],
    rng,
  )

  const tasks: TaskDef[] = []
  const spoken = speaking ? makeSpeakingTask(areaDef, vocabPool, usedKeys, scenarioUsedKeys, rng) : null
  if (spoken) taskCount -= 1
  for (const build of builders) {
    if (tasks.length >= taskCount) break
    const task = build()
    if (task) tasks.push(task)
  }

  // Fill any remaining slots if a builder returned null
  let safety = 0
  while (tasks.length < taskCount && safety < 12) {
    safety += 1
    const fallback =
      makeVocabEnToTrTask(allVocab, usedKeys, scenarioUsedKeys, rng) ??
      makeVocabTrToEnTask(allVocab, usedKeys, scenarioUsedKeys, rng) ??
      makeObjectNameTask(areaDef, usedKeys, scenarioUsedKeys, rng)
    if (!fallback) break
    tasks.push(fallback)
  }

  // Never first: the learner warms up on another task.
  if (spoken) tasks.splice(1 + Math.floor(rng() * tasks.length), 0, spoken)

  const fallbackNpc = areaDef.scenarios[Math.floor(rng() * Math.max(1, areaDef.scenarios.length))]?.npc ?? {
    role: 'Rehber',
    name: 'EduLife Mentor',
    persona: 'Destekleyici İngilizce pratik rehberi',
  }

  const titlePrefix = RANDOM_TITLES[(setNumber - 1) % RANDOM_TITLES.length]
  const stamp = Math.floor(rng() * 1_000_000)

  return {
    id: `random-${areaDef.id}-${setNumber}-${stamp}`,
    areaId: areaDef.id,
    level: contentLevel(userLevel),
    title: `${titlePrefix} #${setNumber}`,
    npc: fallbackNpc,
    goal: `${areaDef.name} alanında rastgele seçilen yeni kelimeler, dinleme ve gerçek hayat durumlarını çöz!`,
    tasks,
    isGenerated: true,
    generatedAt: Date.now(),
  }
}
