import clips from './voiceClips.json' with { type: 'json' }
import { voiceKey } from './voiceKey.ts'

const available = new Set<string>(clips)
let current: HTMLAudioElement | null = null
let run = 0

export const hasVoice = (text: string): boolean => available.has(voiceKey(text))

export function stopVoice(): void {
  run += 1
  current?.pause()
  current = null
}

/**
 * Hazır ses kayıtlarını sırayla çalar. Parçalardan birinin kaydı yoksa hiç başlamaz ve
 * `false` döner; çağıran taraf tarayıcının kendi sesine geçer.
 */
export function playVoice(
  parts: readonly string[],
  rate: number,
  onEnd: () => void,
  onError: () => void,
): boolean {
  const keys = parts.map(voiceKey)
  if (typeof Audio === 'undefined' || keys.length === 0 || keys.some((key) => !available.has(key))) {
    return false
  }
  stopVoice()
  const id = run
  // iOS yalnızca dokunuşla başlatılan öğeye izin verir; tek öğe bütün parçalar için kullanılır.
  const audio = new Audio()
  current = audio
  let index = 0
  let failed = false

  const fail = () => {
    if (id !== run || failed) return
    failed = true
    stopVoice()
    onError()
  }
  const playNext = () => {
    audio.src = `/audio/voice/${keys[index]}.mp3`
    audio.defaultPlaybackRate = rate
    audio.playbackRate = rate
    audio.play().catch(fail)
  }
  audio.onerror = fail
  audio.onended = () => {
    if (id !== run) return
    index += 1
    if (index < keys.length) playNext()
    else {
      current = null
      onEnd()
    }
  }
  playNext()
  return true
}
