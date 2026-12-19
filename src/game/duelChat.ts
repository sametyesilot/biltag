import {
  recordTaskAttempt,
  type AdaptiveUser,
} from './adaptive.ts'
import {
  recordSkillOutcome,
  type SkillStats,
} from './skills.ts'

export interface DuelChatLearningInput {
  score: number
  lowQualityPhrases: readonly string[]
  at?: number
}

/** Adds a chat-duel result to the learner's dialogue skill and phrase review queue. */
export function recordDuelChatLearning(
  adaptiveUser: AdaptiveUser,
  skillStats: SkillStats,
  input: DuelChatLearningInput,
): { adaptiveUser: AdaptiveUser; skillStats: SkillStats } {
  const at = input.at ?? Date.now()
  const lowQualityPhrases = [...new Set(input.lowQualityPhrases.map((phrase) => phrase.trim()).filter(Boolean))]
  const correct = Number.isFinite(input.score) && input.score >= 70

  return {
    adaptiveUser: recordTaskAttempt(adaptiveUser, {
      taskType: 'dialogue',
      correct,
      wrongWords: lowQualityPhrases,
      at,
    }),
    skillStats: recordSkillOutcome(skillStats, 'dialogue', correct),
  }
}
