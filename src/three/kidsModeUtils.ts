export function shouldShowItemTextLabel(
  showLabel: boolean,
  kidsMode: boolean,
): boolean {
  return showLabel && !kidsMode
}

export function computeKidsBounceOffset(progress: number): {
  yOffset: number
  scale: number
} {
  const clamped = Math.max(0, Math.min(1, progress))
  const wave = Math.sin(clamped * Math.PI)
  return {
    yOffset: wave * 0.32,
    scale: 1 + wave * 0.25,
  }
}

export function resolveKidsSpeechText(
  itemId: string,
  fallbackNameEn: string,
  speechMap: Record<string, string>,
): string {
  return speechMap[itemId] ?? fallbackNameEn
}
