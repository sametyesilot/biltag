export type MentorAction = 'idle' | 'talk' | 'point'

export interface MentorTriggerState {
  action: MentorAction
  seq: number
}

const listeners = new Set<() => void>()
let state: MentorTriggerState = { action: 'idle', seq: 0 }
let resetTimer: ReturnType<typeof setTimeout> | null = null

export function subscribeMentorTrigger(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getMentorTriggerSnapshot(): MentorTriggerState {
  return state
}

export function triggerMentorAction(action: Exclude<MentorAction, 'idle'>): void {
  state = { action, seq: state.seq + 1 }
  for (const listener of listeners) listener()

  if (resetTimer !== null) {
    clearTimeout(resetTimer)
  }
  if (typeof window !== 'undefined') {
    resetTimer = setTimeout(() => {
      state = { action: 'idle', seq: state.seq }
      for (const listener of listeners) listener()
      resetTimer = null
    }, 3200)
  }
}

export function pickMentorClipName(
  clipNames: string[],
  action: MentorAction,
): string | null {
  if (clipNames.length === 0) return null

  const targets =
    action === 'talk'
      ? ['talk', 'speak', 'konus', 'chat', 'idle']
      : action === 'point'
        ? ['point', 'isaret', 'wave', 'hint', 'talk', 'idle']
        : ['idle', 'bekle', 'stand', 'talk']

  for (const needle of targets) {
    const match = clipNames.find((c) => c.toLowerCase().includes(needle))
    if (match) return match
  }
  return clipNames[0] ?? null
}

export function resolveMentorPlacement(kidsMode: boolean): {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  variant: 'guide' | 'cute'
} {
  if (kidsMode) {
    return {
      position: [-1.55, 0, -1.35],
      rotation: [0, 0.55, 0],
      scale: 1.08,
      variant: 'cute',
    }
  }
  return {
    position: [-1.55, 0, -1.35],
    rotation: [0, 0.55, 0],
    scale: 1,
    variant: 'guide',
  }
}
