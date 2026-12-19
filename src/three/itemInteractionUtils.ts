import type { CameraMode } from './cameraStore.ts'

export interface ItemEffectState {
  scale: number
  glowOpacity: number
  showLabel: boolean
}

export function shouldEnableItemInteraction(
  cameraMode: CameraMode,
  isOwnSeat: boolean,
): boolean {
  return cameraMode === '1P' && isOwnSeat
}

export function computeItemEffectState(
  isHovered: boolean,
  isHighlighted: boolean,
  popProgress: number | null,
): ItemEffectState {
  let scale = 1
  let glowOpacity = 0

  if (popProgress !== null && popProgress >= 0 && popProgress <= 1) {
    const pulse = Math.sin(popProgress * Math.PI)
    scale = 1 + pulse * 0.28
    glowOpacity = Math.max(0, Math.min(1, pulse * 0.9))
  } else if (isHovered) {
    scale = 1.06
    glowOpacity = 0.45
  } else if (isHighlighted) {
    scale = 1.03
    glowOpacity = 0.35
  }

  return {
    scale,
    glowOpacity,
    showLabel: isHovered,
  }
}

export function detectNewlyPlacedSlots(
  prevPlaced: Record<string, string>,
  nextPlaced: Record<string, string>,
): string[] {
  const added: string[] = []
  for (const [slotId, itemId] of Object.entries(nextPlaced)) {
    if (itemId && prevPlaced[slotId] !== itemId) {
      added.push(slotId)
    }
  }
  return added
}
