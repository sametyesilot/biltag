import { useSyncExternalStore } from 'react'

interface KidsContentItem {
  id?: string
  itemId?: string
  word?: string
  spokenText?: string
  audioText?: string
}

interface KidsContentJson {
  items?: KidsContentItem[]
  words?: Record<string, string>
}

const kidsModules = import.meta.glob<{ default: KidsContentJson }>(
  '../../content/kids.json',
  { eager: true },
)

const STORAGE_KEY = 'biltag-kids-mode'
const listeners = new Set<() => void>()

let kidsEnabled = (() => {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
})()

export function getKidsSpeechMap(): Record<string, string> {
  const map: Record<string, string> = {}
  for (const mod of Object.values(kidsModules)) {
    const data = mod.default
    if (!data) continue
    if (data.words) {
      Object.assign(map, data.words)
    }
    for (const item of data.items ?? []) {
      const id = item.itemId ?? item.id
      const spoken = item.spokenText ?? item.audioText ?? item.word
      if (id && spoken) map[id] = spoken
    }
  }
  return map
}

export function speakEnglishWord(text: string): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.speechSynthesis === 'undefined' ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false
  }
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.88
    utterance.pitch = 1.08
    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    return false
  }
}

export function setKidsMode(enabled: boolean): void {
  kidsEnabled = enabled
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled))
    } catch {
      // Ignore storage errors.
    }
  }
  for (const listener of listeners) listener()
}

export function getKidsModeSnapshot(): boolean {
  return kidsEnabled
}

function subscribeKidsMode(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useKidsMode() {
  const enabled = useSyncExternalStore(
    subscribeKidsMode,
    getKidsModeSnapshot,
    getKidsModeSnapshot,
  )
  return {
    kidsMode: enabled,
    setKidsMode,
    toggleKidsMode: () => setKidsMode(!enabled),
  }
}
