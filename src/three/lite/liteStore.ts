import { detectLiteModeRecommended } from './liteUtils.ts'
import type { DeviceSignals, LiteReason } from './liteUtils.ts'

export type LiteModePreference = 'auto' | 'lite' | '3d'

export interface LiteModeState {
  preference: LiteModePreference
  enabled: boolean
  reason: LiteReason | null
  averageFps: number | null
}

interface NavigatorWithHints extends Navigator {
  connection?: {
    saveData?: boolean
    effectiveType?: string
    addEventListener?: (type: string, cb: () => void) => void
  }
  deviceMemory?: number
}

const STORAGE_KEY = 'biltag-lite-mode'
const listeners = new Set<() => void>()

function readInitialPreference(): LiteModePreference {
  if (typeof window === 'undefined') return 'auto'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === 'lite' || raw === '3d' || raw === 'auto') return raw
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return 'auto'
}

function readNavigatorSignals(_averageFps: number | null): DeviceSignals {
  if (typeof navigator === 'undefined') {
    return {}
  }
  const nav = navigator as NavigatorWithHints
  return {
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    deviceMemory: nav.deviceMemory,
    // FPS otomatik geçiş için kullanılmaz: arka plandaki sekme/anlık takılma
    // sahneyi kalıcı olarak 2D'ye düşürüyordu. Hafif Mod sadece ağ/bellek
    // sinyalleri ya da kullanıcı seçimiyle açılır.
    averageFps: undefined,
  }
}

function computeState(
  preference: LiteModePreference,
  averageFps: number | null,
): LiteModeState {
  if (preference === 'lite') {
    return { preference, enabled: true, reason: 'manual', averageFps }
  }
  if (preference === '3d') {
    return { preference, enabled: false, reason: null, averageFps }
  }
  const detected = detectLiteModeRecommended(readNavigatorSignals(averageFps))
  return {
    preference,
    enabled: detected.recommended,
    reason: detected.reason,
    averageFps,
  }
}

let state: LiteModeState = computeState(readInitialPreference(), null)

if (typeof navigator !== 'undefined') {
  const nav = navigator as NavigatorWithHints
  nav.connection?.addEventListener?.('change', () => {
    state = computeState(state.preference, state.averageFps)
    emit()
  })
}

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeLiteMode(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getLiteModeSnapshot(): LiteModeState {
  return state
}

export function setLiteModePreference(preference: LiteModePreference): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Ignore storage errors.
    }
  }
  state = computeState(preference, state.averageFps)
  emit()
}

export function reportFrameFps(fps: number): void {
  if (!Number.isFinite(fps) || fps <= 0) return
  const next = computeState(state.preference, Math.round(fps))
  if (next.enabled !== state.enabled || next.reason !== state.reason) {
    state = next
    emit()
  } else {
    state = next
  }
}
