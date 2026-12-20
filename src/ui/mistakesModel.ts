import type { AreaDef, AreaId, UserStats } from '../types/index.ts'

export type WrongWord = UserStats['wrongWords'][number]
import {
  addMissedWord,
  recordReviewAnswer,
  REVIEW_INTERVAL_DAYS,
  type ReviewCard,
} from '../game/adaptive.ts'
import { normalizeAnswer } from '../game/tasks.ts'
import { shuffleArray, shuffleOptions } from './randomScenario.ts'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

export type MistakeStatus = 'due' | 'scheduled' | 'mastered'

export interface MistakeEntry {
  key: string
  term: string
  status: MistakeStatus
  step: 0 | 1 | 2
  dueAt: number
  missCount: number
  lastAt: number
  tr?: string
  example?: string
  areaId?: AreaId
  areaName?: string
}

export interface ReviewPracticeTask {
  term: string
  mode: 'choice' | 'typing'
  prompt: string
  tr?: string
  example?: string
  options?: string[]
  correctIndex?: number
}

export interface ReviewAnswerOutcome {
  nextQueue: ReviewCard[]
  mastered: boolean
  nextDueAt: number | null
  nextStep: 0 | 1 | 2 | null
}

interface TermMeta {
  /** As written in the content; saved terms are lower case. */
  en: string
  tr: string
  example?: string
  areaId: AreaId
  areaName: string
}

function normalizeTerm(term: string): string {
  return term.normalize('NFKC').trim().toLocaleLowerCase('en')
}

function buildTermIndex(areas: readonly AreaDef[]): Map<string, TermMeta> {
  const index = new Map<string, TermMeta>()
  for (const area of areas) {
    for (const v of area.vocabulary) {
      const key = normalizeTerm(v.en)
      if (!key || !v.tr.trim() || index.has(key)) continue
      index.set(key, {
        en: v.en.trim(),
        tr: v.tr.trim(),
        example: v.example?.trim() || undefined,
        areaId: area.id,
        areaName: area.name,
      })
    }
    for (const item of area.items) {
      const key = normalizeTerm(item.nameEn)
      if (!key || !item.nameTr.trim() || index.has(key)) continue
      index.set(key, {
        en: item.nameEn.trim(),
        tr: item.nameTr.trim(),
        areaId: area.id,
        areaName: area.name,
      })
    }
    for (const phrase of area.phrases) {
      const key = normalizeTerm(phrase.en)
      if (!key || !phrase.tr.trim() || index.has(key)) continue
      index.set(key, {
        en: phrase.en.trim(),
        tr: phrase.tr.trim(),
        areaId: area.id,
        areaName: area.name,
      })
    }
  }
  return index
}

export function buildMistakeEntries(
  reviewQueue: readonly ReviewCard[],
  wrongWords: readonly WrongWord[],
  areas: readonly AreaDef[],
  now = Date.now(),
): MistakeEntry[] {
  const metaIndex = buildTermIndex(areas)
  const wrongByKey = new Map<string, WrongWord>()
  for (const w of wrongWords) {
    const key = normalizeTerm(w.word)
    if (key) wrongByKey.set(key, w)
  }

  const entries = new Map<string, MistakeEntry>()

  for (const card of reviewQueue) {
    const key = normalizeTerm(card.term)
    if (!key) continue
    const wrong = wrongByKey.get(key)
    const meta = metaIndex.get(key)
    entries.set(key, {
      key,
      term: meta?.en ?? card.term.trim(),
      status: card.dueAt <= now ? 'due' : 'scheduled',
      step: card.step,
      dueAt: card.dueAt,
      missCount: Math.max(1, wrong?.count ?? 1),
      lastAt: wrong?.lastAt ?? Math.max(0, card.dueAt - REVIEW_INTERVAL_DAYS[card.step] * DAY_MS),
      tr: meta?.tr,
      example: meta?.example,
      areaId: meta?.areaId,
      areaName: meta?.areaName,
    })
  }

  for (const wrong of wrongWords) {
    const key = normalizeTerm(wrong.word)
    if (!key || entries.has(key)) continue
    const meta = metaIndex.get(key)
    const interval = wrong.nextReviewAt - wrong.lastAt
    const isMastered = wrong.count > 0 && interval >= 7 * DAY_MS
    const status: MistakeStatus = isMastered
      ? 'mastered'
      : wrong.nextReviewAt <= now
        ? 'due'
        : 'scheduled'
    const step: 0 | 1 | 2 = interval >= 7 * DAY_MS ? 2 : interval >= 3 * DAY_MS ? 1 : 0

    entries.set(key, {
      key,
      term: meta?.en ?? wrong.word.trim(),
      status,
      step,
      dueAt: wrong.nextReviewAt,
      missCount: Math.max(1, wrong.count),
      lastAt: wrong.lastAt,
      tr: meta?.tr,
      example: meta?.example,
      areaId: meta?.areaId,
      areaName: meta?.areaName,
    })
  }

  const rank: Record<MistakeStatus, number> = { due: 0, scheduled: 1, mastered: 2 }
  return Array.from(entries.values()).sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status]
    if (a.status === 'mastered') return b.lastAt - a.lastAt
    return a.dueAt - b.dueAt
  })
}

export function formatReviewSchedule(entry: Pick<MistakeEntry, 'status' | 'dueAt'>, now = Date.now()): string {
  if (entry.status === 'mastered') return 'Öğrenildi'
  if (entry.status === 'due' || entry.dueAt <= now) return 'Tekrar zamanı'
  const diff = entry.dueAt - now
  if (diff < HOUR_MS) return '1 saatten az'
  if (diff < DAY_MS) return `${Math.ceil(diff / HOUR_MS)} saat sonra`
  const days = Math.ceil(diff / DAY_MS)
  return `${days} gün sonra`
}

export function buildReviewPracticeTask(
  entry: MistakeEntry,
  areas: readonly AreaDef[],
  rng: () => number = Math.random,
): ReviewPracticeTask {
  if (entry.tr) {
    const seen = new Set<string>([entry.tr.trim().toLowerCase()])
    const distractors: string[] = []
    const pool: string[] = []
    // A phrase among single words would give itself away.
    const phrases = areas.flatMap((area) => area.phrases)
    const isPhrase = phrases.some((phrase) => normalizeTerm(phrase.en) === entry.key)
    if (isPhrase) pool.push(...phrases.map((phrase) => phrase.tr.trim()).filter(Boolean))
    else for (const area of areas) {
      for (const v of area.vocabulary) {
        if (v.tr.trim()) pool.push(v.tr.trim())
      }
      for (const item of area.items) {
        if (item.nameTr.trim()) pool.push(item.nameTr.trim())
      }
    }
    for (const candidate of shuffleArray(pool, rng)) {
      const k = candidate.toLowerCase()
      if (seen.has(k)) continue
      seen.add(k)
      distractors.push(candidate)
      if (distractors.length >= 3) break
    }
    if (distractors.length === 3) {
      const shuffled = shuffleOptions([entry.tr, ...distractors], 0, rng)
      return {
        term: entry.term,
        mode: 'choice',
        prompt: `"${entry.term}" ifadesinin Türkçe karşılığı hangisi?`,
        tr: entry.tr,
        example: entry.example,
        options: shuffled.options,
        correctIndex: shuffled.answer,
      }
    }
  }

  return {
    term: entry.term,
    mode: 'typing',
    prompt: entry.tr
      ? `"${entry.tr}" anlamındaki İngilizce kelimeyi yaz:`
      : 'Duyduğun veya çalıştığın İngilizce kelimeyi doğru yaz:',
    tr: entry.tr,
    example: entry.example,
  }
}

export function checkReviewTypingAnswer(expectedTerm: string, userInput: string): boolean {
  const a = normalizeAnswer(expectedTerm)
  const b = normalizeAnswer(userInput)
  return Boolean(a && b && a === b)
}

export function applyLocalReviewAnswer(
  queue: readonly ReviewCard[],
  term: string,
  correct: boolean,
  now = Date.now(),
): ReviewAnswerOutcome {
  const key = normalizeTerm(term)
  const existed = queue.some((card) => normalizeTerm(card.term) === key)
  const baseQueue = existed ? queue : addMissedWord(queue, term, now)
  const nextQueue = recordReviewAnswer(baseQueue, term, correct, now)
  const updated = nextQueue.find((card) => normalizeTerm(card.term) === key)

  return {
    nextQueue,
    mastered: correct && !updated,
    nextDueAt: updated?.dueAt ?? null,
    nextStep: updated?.step ?? null,
  }
}
