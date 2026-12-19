import type { TaskDef } from '../types/index.ts'

export type SkillAxis = 'listening' | 'vocabulary' | 'dialogue' | 'reading'

export interface SkillStat {
  correct: number
  attempts: number
}

export type SkillStats = Record<SkillAxis, SkillStat>

export interface SkillBadge {
  id: string
  title: string
  axis: SkillAxis
  score: number
}

export interface SkillProfile {
  scores: Record<SkillAxis, number>
  badges: SkillBadge[]
}

export const SKILL_BADGE_MIN_ATTEMPTS = 5
export const SKILL_BADGE_MIN_SCORE = 80

const AXES: readonly SkillAxis[] = ['listening', 'vocabulary', 'dialogue', 'reading']

const BADGE_META: Record<SkillAxis, { id: string; title: string }> = {
  listening: { id: 'sharp-ear', title: 'Keskin Kulak' },
  vocabulary: { id: 'word-wizard', title: 'Kelime Ustası' },
  dialogue: { id: 'natural-speaker', title: 'Doğal Konuşmacı' },
  reading: { id: 'keen-reader', title: 'Dikkatli Okur' },
}

export function emptySkillStats(): SkillStats {
  return {
    listening: { correct: 0, attempts: 0 },
    vocabulary: { correct: 0, attempts: 0 },
    dialogue: { correct: 0, attempts: 0 },
    reading: { correct: 0, attempts: 0 },
  }
}

export function skillAxisForTask(type: TaskDef['type']): SkillAxis {
  switch (type) {
    case 'listening':
      return 'listening'
    case 'objectName':
    case 'fillBlank':
      return 'vocabulary'
    case 'dialogue':
    case 'speaking':
      return 'dialogue'
    case 'choice':
      return 'reading'
  }
}

export function recordSkillOutcome(
  stats: SkillStats,
  taskType: TaskDef['type'],
  correct: boolean,
): SkillStats {
  const axis = skillAxisForTask(taskType)
  const previous = stats[axis]
  return {
    ...stats,
    [axis]: {
      correct: previous.correct + Number(correct),
      attempts: previous.attempts + 1,
    },
  }
}

function scoreOf(stat: SkillStat): number {
  if (stat.attempts <= 0) return 0
  const validCorrect = Math.min(stat.attempts, Math.max(0, stat.correct))
  return Math.round((validCorrect / stat.attempts) * 100)
}

export function calculateSkillProfile(stats: SkillStats): SkillProfile {
  const scores = Object.fromEntries(
    AXES.map((axis) => [axis, scoreOf(stats[axis])]),
  ) as Record<SkillAxis, number>

  const badges = AXES.flatMap((axis) => {
    const stat = stats[axis]
    const score = scores[axis]
    if (stat.attempts < SKILL_BADGE_MIN_ATTEMPTS || score < SKILL_BADGE_MIN_SCORE) return []
    return [{ ...BADGE_META[axis], axis, score }]
  })

  return { scores, badges }
}
