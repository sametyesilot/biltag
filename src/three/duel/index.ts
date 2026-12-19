export { DuelStageOverlay, useDuelStage } from './DuelStageOverlay.tsx'
export { GuestAvatar } from './GuestAvatar.tsx'
export type { GuestAvatarProps } from './GuestAvatar.tsx'
export {
  computeDuelCameraPose,
  resolveAvatarDuelOutcomeStatus,
  shouldRenderDuelInScene,
  setDuelStage,
  clearDuelStage,
  getDuelStageSnapshot,
  subscribeDuelStage,
} from './duelUtils.ts'
export type { DuelAvatarStatus, DuelStageState } from './duelUtils.ts'
