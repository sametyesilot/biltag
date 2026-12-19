import type { Avatar } from '../../types/index.ts'
import { SEAT_SPACING } from '../areaSceneUtils.ts'
import type { CameraPose } from '../cameraStore.ts'

export type DuelAvatarStatus = 'idle' | 'solving' | 'duel' | 'celebrate' | 'applaud'

export interface DuelStageState {
  active: boolean
  hostSeat: number
  opponentSeat?: number
  hostName: string
  guestName: string
  hostScore: number
  guestScore: number
  hostAvatar?: Avatar
  guestAvatar?: Avatar
  isCrossAreaGuest?: boolean
  winner?: 'host' | 'guest' | 'draw' | null
}

const DEFAULT_DUEL_STAGE: DuelStageState = {
  active: false,
  hostSeat: 0,
  hostName: 'Ev Sahibi',
  guestName: 'Rakip',
  hostScore: 0,
  guestScore: 0,
  winner: null,
}

let duelStage: DuelStageState = DEFAULT_DUEL_STAGE
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function subscribeDuelStage(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getDuelStageSnapshot(): DuelStageState {
  return duelStage
}

export function setDuelStage(patch: Partial<DuelStageState>): void {
  duelStage = { ...duelStage, ...patch }
  emit()
}

export function clearDuelStage(): void {
  duelStage = DEFAULT_DUEL_STAGE
  emit()
}

export function computeDuelCameraPose(
  hostSeat: number,
  opponentSeat: number,
  spacing: number = SEAT_SPACING,
): CameraPose {
  const hostX = hostSeat * spacing
  const guestX = opponentSeat * spacing
  const midX = (hostX + guestX) / 2
  const span = Math.abs(opponentSeat - hostSeat)

  return {
    position: [midX, 2.35 + span * 0.25, 4.6 + span * 1.4],
    target: [midX, 0.9, -0.45],
  }
}

export function resolveAvatarDuelOutcomeStatus(
  winner: 'host' | 'guest' | 'draw' | null | undefined,
  side: 'host' | 'guest',
): DuelAvatarStatus {
  if (!winner) return 'duel'
  if (winner === 'draw') return 'celebrate'
  return winner === side ? 'celebrate' : 'applaud'
}

export function shouldRenderDuelInScene(
  duelActive: boolean,
  kidsMode: boolean,
): boolean {
  return duelActive && !kidsMode
}
