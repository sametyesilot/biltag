export { loadArea } from './areaLoader.ts'
export {
  applyBonuses,
  buyItem,
  computePower,
  explainReward,
  MAX_AREA_TOKEN_BOOST,
  placeItem,
} from './economy.ts'
export type { RewardExplanationInput } from './economy.ts'
export {
  calculateDuelReward,
  DUEL_DAILY_FULL_REWARD_LIMIT,
  DUEL_PAIR_FULL_REWARD_LIMIT,
} from './duelRewards.ts'
export type { DuelOutcome, DuelRewardInput, DuelRewardResult } from './duelRewards.ts'
export {
  MAX_DUEL_ROUND_SCORE,
  DUEL_QUALITY_POINTS,
  DUEL_MAX_SPEED_BONUS,
  selectDuelRoundIds,
  scoreDuelAnswer,
  resolveDuelWinner,
} from './duel.ts'
export type { DuelWinner } from './duel.ts'
export {
  applyDuelResult,
  duelBadges,
  DUEL_BADGE_WINS,
  DUEL_RATING_CHANGE,
  DUEL_START_RATING,
  emptyDuelStats,
} from './duelStats.ts'
export type { DuelBadge } from './duelStats.ts'
export { recordDuelChatLearning } from './duelChat.ts'
export type { DuelChatLearningInput } from './duelChat.ts'
export type { ActivityTimestamp, DustyAreaState } from './streak.ts'
export {
  clearAreaDustAfterTask,
  applyComebackBonus,
  DUSTY_AFTER_MS,
  getInactiveMilliseconds,
  isAreaDusty,
  RETURN_REWARD_AFTER_MS,
  refreshAreaDustiness,
  shouldShowInactivityReminder,
} from './streak.ts'
export {
  calculateSkillProfile,
  emptySkillStats,
  recordSkillOutcome,
  SKILL_BADGE_MIN_ATTEMPTS,
  SKILL_BADGE_MIN_SCORE,
  skillAxisForTask,
} from './skills.ts'
export type { SkillAxis, SkillBadge, SkillProfile, SkillStat, SkillStats } from './skills.ts'
export {
  addMissedWord,
  recommendNext,
  recordTaskAttempt,
  recordReviewAnswer,
  REVIEW_INTERVAL_DAYS,
  weakestTaskType,
} from './adaptive.ts'
export type {
  AdaptiveRecommendation,
  AdaptiveUser,
  ReviewCard,
  TaskAttempt,
} from './adaptive.ts'
