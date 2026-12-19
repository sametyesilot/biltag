import type { AreaId } from '../../types/index.ts'

export type LiteReason =
  | 'save-data'
  | 'slow-network'
  | 'low-memory'
  | 'low-fps'
  | 'manual'

export interface DeviceSignals {
  saveData?: boolean
  effectiveType?: string
  deviceMemory?: number
  averageFps?: number
}

export function detectLiteModeRecommended(signals: DeviceSignals): {
  recommended: boolean
  reason: Exclude<LiteReason, 'manual'> | null
} {
  if (signals.saveData) {
    return { recommended: true, reason: 'save-data' }
  }
  const net = signals.effectiveType?.toLowerCase()
  if (net === 'slow-2g' || net === '2g' || net === '3g') {
    return { recommended: true, reason: 'slow-network' }
  }
  if (
    typeof signals.deviceMemory === 'number' &&
    signals.deviceMemory > 0 &&
    signals.deviceMemory <= 2
  ) {
    return { recommended: true, reason: 'low-memory' }
  }
  if (
    typeof signals.averageFps === 'number' &&
    signals.averageFps > 0 &&
    signals.averageFps < 24
  ) {
    return { recommended: true, reason: 'low-fps' }
  }
  return { recommended: false, reason: null }
}

// Tek sefer kontrol edilir: her render'da yeni context açmak tarayıcının
// WebGL context sınırını doldurup sahte "WebGL yok" sonucuna yol açıyordu.
let webglAvailableCache: boolean | null = null

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return true
  if (webglAvailableCache !== null) return webglAvailableCache
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webglAvailableCache = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webglAvailableCache = false
  }
  return webglAvailableCache
}

export function getItemThumbUrl(areaId: AreaId, itemId: string): string {
  return `/models/thumbs/${areaId}/${itemId}.png`
}

export function projectSlotTo2D(position: [number, number, number]): {
  leftPct: number
  topPct: number
  zIndex: number
  sizePx: number
} {
  const [x, y, z] = position
  // Room spans x in [-2, 2], y in [0, 2.8], z in [-2.1, 1.4]
  const normX = (x + 2) / 4
  const leftPct = Math.max(8, Math.min(92, 10 + normX * 80))

  // Higher Y renders higher on screen; closer Z (+z) sits slightly lower
  const normY = Math.max(0, Math.min(1, y / 2.8))
  const depthNudge = ((z + 2) / 3.5) * 14
  const topPct = Math.max(12, Math.min(86, 72 - normY * 56 + depthNudge))

  const zIndex = Math.round((z + 3) * 10)
  const sizePx = y > 2 ? 78 : y > 0.6 ? 88 : 96

  return { leftPct, topPct, zIndex, sizePx }
}

export function getLiteBackdropGradient(timeOfDay: string): string {
  const hour = Number.parseInt(timeOfDay.split(':')[0] ?? '12', 10)
  if (Number.isNaN(hour)) {
    return 'from-slate-900 via-indigo-950/60 to-slate-950'
  }
  if (hour < 9) return 'from-amber-950/50 via-slate-900 to-slate-950'
  if (hour < 17) return 'from-sky-950/55 via-slate-900 to-slate-950'
  if (hour < 20) return 'from-orange-950/45 via-indigo-950/60 to-slate-950'
  return 'from-indigo-950/70 via-slate-950 to-black'
}
