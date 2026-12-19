import { useSyncExternalStore } from 'react'
import {
  focusSeat,
  getCameraSnapshot,
  setCameraMode,
  stepSeat,
  subscribeCamera,
} from './cameraStore.ts'

export function useCameraMode() {
  const snapshot = useSyncExternalStore(
    subscribeCamera,
    getCameraSnapshot,
    getCameraSnapshot,
  )

  return {
    mode: snapshot.mode,
    focusedSeat: snapshot.focusedSeat,
    ownSeat: snapshot.ownSeat,
    totalSeats: snapshot.totalSeats,
    duelSeats: snapshot.duelSeats,
    setCameraMode,
    focusSeat,
    stepSeat,
  }
}
