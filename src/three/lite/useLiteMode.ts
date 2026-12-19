import { useSyncExternalStore } from 'react'
import {
  getLiteModeSnapshot,
  reportFrameFps,
  setLiteModePreference,
  subscribeLiteMode,
} from './liteStore.ts'

export function useLiteMode() {
  const snapshot = useSyncExternalStore(
    subscribeLiteMode,
    getLiteModeSnapshot,
    getLiteModeSnapshot,
  )

  return {
    ...snapshot,
    setPreference: setLiteModePreference,
    toggleLiteMode: () =>
      setLiteModePreference(snapshot.enabled ? '3d' : 'lite'),
    reportFps: reportFrameFps,
  }
}
