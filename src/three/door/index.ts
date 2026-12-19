export { SeatDoor, useDoorState } from './SeatDoor.tsx'
export type { SeatDoorProps } from './SeatDoor.tsx'
export {
  triggerDoorEntry,
  triggerKnock,
  acceptDoorKnock,
  playKnockSound,
  computeDoorSwingAngle,
  getDoorSnapshot,
  resetDoorStore,
} from './doorUtils.ts'
export type { DoorStatus, SeatDoorState } from './doorUtils.ts'
