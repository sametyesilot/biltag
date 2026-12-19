export { AreaScene, AreaContent } from './AreaScene.tsx'
export type { AreaSceneProps, AreaContentProps } from './AreaScene.tsx'
export { RoomScene } from './RoomScene.tsx'
export type { RoomSceneProps } from './RoomScene.tsx'
export { CameraRig } from './CameraRig.tsx'
export type { CameraRigProps } from './CameraRig.tsx'
export { useCameraMode } from './useCameraMode.ts'
export { setCameraMode, focusSeat, stepSeat } from './cameraStore.ts'
export type { CameraMode, CameraState, CameraPose } from './cameraStore.ts'
export { buildRoomSeats } from './roomSceneUtils.ts'
export type { RoomSeatView } from './roomSceneUtils.ts'
export { resolveAreaDef } from './areaContent.ts'
export {
  SEAT_SPACING,
  resolvePlacedItems,
  getSlotWorldPosition,
  getRarityAccentColor,
} from './areaSceneUtils.ts'
export type { ResolvedSlotItem } from './areaSceneUtils.ts'
