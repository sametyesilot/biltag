export type DoorStatus = 'closed' | 'opening' | 'open' | 'knocking'

export interface SeatDoorState {
  status: DoorStatus
  knockSeq: number
  updatedAt: number
}

const DEFAULT_DOOR: SeatDoorState = {
  status: 'closed',
  knockSeq: 0,
  updatedAt: 0,
}

const doorMap = new Map<number, SeatDoorState>()
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function subscribeDoors(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function resetDoorStore(): void {
  for (const timer of timers.values()) clearTimeout(timer)
  timers.clear()
  doorMap.clear()
  emit()
}

export function getDoorSnapshot(seatIndex: number): SeatDoorState {
  return doorMap.get(seatIndex) ?? DEFAULT_DOOR
}

function scheduleClose(seatIndex: number, delayMs: number): void {
  const existing = timers.get(seatIndex)
  if (existing) clearTimeout(existing)
  if (typeof window === 'undefined') return
  const timer = setTimeout(() => {
    const cur = getDoorSnapshot(seatIndex)
    doorMap.set(seatIndex, { ...cur, status: 'closed', updatedAt: Date.now() })
    timers.delete(seatIndex)
    emit()
  }, delayMs)
  timers.set(seatIndex, timer)
}

export function triggerDoorEntry(seatIndex: number): void {
  const cur = getDoorSnapshot(seatIndex)
  doorMap.set(seatIndex, { ...cur, status: 'open', updatedAt: Date.now() })
  emit()
  scheduleClose(seatIndex, 1800)
}

export function playKnockSound(): boolean {
  if (typeof window === 'undefined') return false
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!AudioCtx) return false

  try {
    const ctx = new AudioCtx()
    const taps = [0, 0.14, 0.28]
    for (const offset of taps) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(160, ctx.currentTime + offset)
      osc.frequency.exponentialRampToValueAtTime(75, ctx.currentTime + offset + 0.06)
      gain.gain.setValueAtTime(0.24, ctx.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.08)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + offset)
      osc.stop(ctx.currentTime + offset + 0.09)
    }
    setTimeout(() => void ctx.close().catch(() => {}), 700)
    return true
  } catch {
    return false
  }
}

export function triggerKnock(seatIndex: number, playAudio: boolean = true): void {
  const cur = getDoorSnapshot(seatIndex)
  doorMap.set(seatIndex, {
    status: 'knocking',
    knockSeq: cur.knockSeq + 1,
    updatedAt: Date.now(),
  })
  if (playAudio) playKnockSound()
  emit()
  scheduleClose(seatIndex, 1400)
}

export function acceptDoorKnock(seatIndex: number): void {
  const cur = getDoorSnapshot(seatIndex)
  doorMap.set(seatIndex, { ...cur, status: 'open', updatedAt: Date.now() })
  emit()
  scheduleClose(seatIndex, 2000)
}

export function computeDoorSwingAngle(
  status: DoorStatus,
  progress: number,
): number {
  const clamped = Math.max(0, Math.min(1, progress))
  if (status === 'open') return -Math.PI * 0.46
  if (status === 'opening') return -Math.PI * 0.46 * clamped
  return 0
}
