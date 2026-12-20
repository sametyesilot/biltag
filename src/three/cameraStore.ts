import type { AreaMarkers } from './areaSceneUtils.ts'
import { SEAT_SPACING } from './areaSceneUtils.ts'
import { computeDuelCameraPose } from './duel/duelUtils.ts'

export type CameraMode = '1P' | '3P' | 'room' | 'duel' | 'laptop' | 'board'

/** Masadaki laptopun ekran merkezi (oda içi yerel), eğimi ve boyutu. blender/items/room.py laptop() ile aynı. */
export const LAPTOP_SCREEN = {
  center: [-0.35, 0.74 + 0.1244, -1.76 - 0.1402 + 0.004] as [number, number, number],
  tilt: -0.32,
  width: 0.312,
  height: 0.2,
}

/** Okul odasının tahta duvarı (content/areas/school.json board-wall) ve akıllı tahtaların ekranları. blender/items/school.py ile aynı. */
export const BOARD_WALL: [number, number, number] = [-0.05, 1.62, -2.0]
export const BOARD_SCREENS: Record<string, { width: number; height: number; dy: number; dz: number }> = {
  'basic-smartboard': { width: 1.3, height: 0.76, dy: 0.01, dz: 0.046 },
  'interactive-smartboard': { width: 1.74, height: 0.98, dy: 0.015, dz: 0.056 },
}
export const isSmartboard = (itemId: string) => itemId in BOARD_SCREENS

/** Kamera hangi tahtaya bakıyor (board modunda). */
let boardItem = 'basic-smartboard'
export function setBoardItem(itemId: string) {
  if (isSmartboard(itemId)) boardItem = itemId
}
export function boardScreen(itemId = boardItem) {
  const s = BOARD_SCREENS[itemId] ?? BOARD_SCREENS['basic-smartboard']
  return { ...s, center: [BOARD_WALL[0], BOARD_WALL[1] + s.dy, BOARD_WALL[2] + s.dz] as [number, number, number] }
}

export const MAX_1P_YAW_RAD = (60 * Math.PI) / 180
export const MAX_1P_PITCH_RAD = (30 * Math.PI) / 180

export interface CameraState {
  mode: CameraMode
  focusedSeat: number
  ownSeat: number
  totalSeats: number
  duelSeats: [number, number]
}

export interface CameraPose {
  position: [number, number, number]
  target: [number, number, number]
}

const DEFAULT_MARKERS: AreaMarkers = {
  seat: [0, 0.48, 0.62],
  camera1p: [0, 1.18, 0.58],
}

let state: CameraState = {
  mode: '1P',
  focusedSeat: 0,
  ownSeat: 0,
  totalSeats: 5,
  duelSeats: [0, 1],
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

export function setDuelSeats(hostSeat: number, opponentSeat: number): void {
  const clamp = (s: number) => Math.max(0, Math.min(state.totalSeats - 1, s))
  state = { ...state, duelSeats: [clamp(hostSeat), clamp(opponentSeat)] }
  emit()
}

export function focusSeat(index: number): void {
  const clamped = Math.max(0, Math.min(state.totalSeats - 1, Math.round(index)))
  state = { ...state, focusedSeat: clamped }
  emit()
}

let lastStepTimeMs = -Infinity

export function getLastStepTimeMs(): number {
  return lastStepTimeMs
}

export function stepSeat(delta: -1 | 1): void {
  lastStepTimeMs = performance.now()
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
  markers: AreaMarkers = DEFAULT_MARKERS,
): CameraPose {
  const seatX = seatIndex * spacing
  const cam1p = markers.camera1p
  const seatPt = markers.seat

  if (mode === '1P') {
    const { yaw, pitch } = clampHeadAngles(yawOffsetRad, pitchOffsetRad)
    const eye: [number, number, number] = [
      seatX + cam1p[0],
      cam1p[1],
      cam1p[2],
    ]
    const lookDistance = 1.6
    const targetX = eye[0] + Math.sin(yaw) * lookDistance
    const targetY = eye[1] - 0.14 + Math.sin(pitch) * lookDistance
    const targetZ = eye[2] - Math.cos(yaw) * lookDistance
    return {
      position: eye,
      target: [targetX, targetY, targetZ],
    }
  }

  if (mode === 'laptop') {
    const [cx, cy, cz] = LAPTOP_SCREEN.center
    const d = 0.40
    return {
      position: [seatX + cx, cy + Math.sin(-LAPTOP_SCREEN.tilt) * d, cz + Math.cos(LAPTOP_SCREEN.tilt) * d],
      target: [seatX + cx, cy, cz],
    }
  }

  if (mode === 'board') {
    const b = boardScreen()
    // Çerçeve görünsün ve alttaki sohbet çubuğu ekranı kapatmasın: biraz geri ve aşağı bak.
    const d = b.width * 1.25
    const dy = b.height * 0.14
    return {
      position: [seatX + b.center[0], b.center[1] - dy, b.center[2] + d],
      target: [seatX + b.center[0], b.center[1] - dy, b.center[2]],
    }
  }

  if (mode === '3P') {
    const k = markers.pull3p ?? 1
    return {
      position: [seatX + seatPt[0] + 1.05 * k, seatPt[1] + 1.25 * k, seatPt[2] + 1.85 * k],
      target: [seatX + seatPt[0], seatPt[1] + 0.35, seatPt[2] - 0.7],
    }
  }

  if (mode === 'duel') {
    return computeDuelCameraPose(state.duelSeats[0], state.duelSeats[1], spacing)
  }

  return {
    position: [seatX, 2.35, 4.4],
    target: [seatX, 0.85, -0.6],
  }
}
