import { SEAT_SPACING } from './areaSceneUtils.ts'

export type CameraMode = '1P' | '3P' | 'room'

export const MAX_1P_YAW_RAD = (60 * Math.PI) / 180
export const MAX_1P_PITCH_RAD = (30 * Math.PI) / 180

export interface CameraState {
  mode: CameraMode
  focusedSeat: number
  ownSeat: number
  totalSeats: number
}

export interface CameraPose {
  position: [number, number, number]
  target: [number, number, number]
}

let state: CameraState = {
  mode: '1P',
  focusedSeat: 0,
  ownSeat: 0,
  totalSeats: 5,
}

const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeCamera(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getCameraSnapshot(): CameraState {
  return state
}

export function setSeatBounds(ownSeat: number, totalSeats: number): void {
  const safeTotal = Math.max(1, totalSeats)
  const clampedOwn = Math.max(0, Math.min(safeTotal - 1, ownSeat))
  const clampedFocused = Math.max(0, Math.min(safeTotal - 1, state.focusedSeat))
  state = {
    ...state,
    ownSeat: clampedOwn,
    totalSeats: safeTotal,
    focusedSeat: clampedFocused,
  }
  emit()
}

export function setCameraMode(mode: CameraMode): void {
  const nextSeat = mode === 'room' ? state.focusedSeat : state.ownSeat
  state = { ...state, mode, focusedSeat: nextSeat }
  emit()
}

export function focusSeat(index: number): void {
  const clamped = Math.max(0, Math.min(state.totalSeats - 1, Math.round(index)))
  state = { ...state, focusedSeat: clamped }
  emit()
}

export function stepSeat(delta: -1 | 1): void {
  focusSeat(state.focusedSeat + delta)
}

export function clampHeadAngles(
  yawRad: number,
  pitchRad: number,
): { yaw: number; pitch: number } {
  return {
    yaw: Math.max(-MAX_1P_YAW_RAD, Math.min(MAX_1P_YAW_RAD, yawRad)),
    pitch: Math.max(-MAX_1P_PITCH_RAD, Math.min(MAX_1P_PITCH_RAD, pitchRad)),
  }
}

export function computeCameraPose(
  mode: CameraMode,
  seatIndex: number,
  yawOffsetRad: number = 0,
  pitchOffsetRad: number = 0,
  spacing: number = SEAT_SPACING,
): CameraPose {
  const seatX = seatIndex * spacing

  if (mode === '1P') {
    const { yaw, pitch } = clampHeadAngles(yawOffsetRad, pitchOffsetRad)
    const eye: [number, number, number] = [seatX, 1.18, 0.52]
    const lookDistance = 1.6
    const targetX = eye[0] + Math.sin(yaw) * lookDistance
    const targetY = eye[1] - 0.16 + Math.sin(pitch) * lookDistance
    const targetZ = eye[2] - Math.cos(yaw) * lookDistance
    return {
      position: eye,
      target: [targetX, targetY, targetZ],
    }
  }

  if (mode === '3P') {
    return {
      position: [seatX + 1.15, 1.75, 2.35],
      target: [seatX, 0.85, -0.1],
    }
  }

  return {
    position: [seatX, 2.45, 4.9],
    target: [seatX, 0.78, -0.2],
  }
}
