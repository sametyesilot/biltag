/** Avatarın ağzını süren ses şiddeti (0-1). speak.ts yazar, BoardAvatar her karede okur. */
let read: () => number = () => 0
let speaking = false

export function setVoiceSource(fn: (() => number) | null) {
  read = fn ?? (() => 0)
}
export function setSpeaking(on: boolean) {
  speaking = on
  if (!on) read = () => 0
}
export function voiceLevel(): number {
  if (!speaking) return 0
  return Math.max(0, Math.min(1, read()))
}
export const isSpeaking = () => speaking
