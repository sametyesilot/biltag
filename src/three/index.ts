export { AreaScene, AreaContent } from './AreaScene.tsx'
export type { AreaSceneProps, AreaContentProps } from './AreaScene.tsx'
export { RoomScene } from './RoomScene.tsx'
export type { RoomSceneProps } from './RoomScene.tsx'
export { AvatarModel, AvatarPreview } from './Avatar.tsx'
export type { AvatarModelProps } from './Avatar.tsx'
export {
  resolveAvatarAppearance,
  pickAnimationClipName,
  applyGltfOutfitVisibility,
} from './avatarUtils.ts'
export type { AvatarAppearance, HairVariant, TopVariant } from './avatarUtils.ts'
export { InteractiveItem } from './ItemInteractive.tsx'
export type { InteractiveItemProps } from './ItemInteractive.tsx'
export {
  shouldEnableItemInteraction,
  computeItemEffectState,
  detectNewlyPlacedSlots,
} from './itemInteractionUtils.ts'
export type { ItemEffectState } from './itemInteractionUtils.ts'
export { CameraRig } from './CameraRig.tsx'
export type { CameraRigProps } from './CameraRig.tsx'
export { useCameraMode } from './useCameraMode.ts'
export { setCameraMode, setDuelSeats, focusSeat, stepSeat } from './cameraStore.ts'
export type { CameraMode, CameraState, CameraPose } from './cameraStore.ts'
export * from './door/index.ts'
export * from './duel/index.ts'
export { buildRoomSeats } from './roomSceneUtils.ts'
export type { RoomSeatView } from './roomSceneUtils.ts'
export {
  preloadAreaModels,
  preloadVerifiedModel,
  checkModelAvailable,
} from './ModelLoader.tsx'
export {
  collectAreaModelUrls,
  computeSeatDetailLevel,
} from './performanceUtils.ts'
export type { SeatDetailLevel } from './performanceUtils.ts'
export { MentorCharacter, useMentorTrigger } from './MentorCharacter.tsx'
export {
  triggerMentorAction,
  pickMentorClipName,
  resolveMentorPlacement,
} from './mentorCharacterUtils.ts'
export type { MentorAction, MentorTriggerState } from './mentorCharacterUtils.ts'
export {
  useKidsMode,
  setKidsMode,
  speakEnglishWord,
  getKidsSpeechMap,
} from './kidsMode.ts'
export {
  shouldShowItemTextLabel,
  computeKidsBounceOffset,
  resolveKidsSpeechText,
} from './kidsModeUtils.ts'
export * from './lite/index.ts'
export { resolveAreaDef, resolveAreaWithMarkers } from './areaContent.ts'
export {
  SEAT_SPACING,
  resolvePlacedItems,
  resolveHiddenBaseNodes,
  getSlotWorldPosition,
  getRarityAccentColor,
} from './areaSceneUtils.ts'
export type {
  ResolvedSlotItem,
  AreaMarkers,
  AreaSlotWithReplaces,
} from './areaSceneUtils.ts'
