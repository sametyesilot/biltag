import { useSyncExternalStore } from 'react'

export interface AccessibilitySettings {
  ttsEnabled: boolean
  subtitlesEnabled: boolean
  highContrast: boolean
  dyslexicFont: boolean
  reducedMotion: boolean
  speechRate: number
}

interface AccessibilitySnapshot extends AccessibilitySettings {
  activeSubtitle: string | null
  speakingText: string | null
  panelOpen: boolean
}

const STORAGE_KEY = 'biltag.accessibility.v1'

const DEFAULT_SETTINGS: AccessibilitySettings = {
  ttsEnabled: true,
  subtitlesEnabled: true,
  highContrast: false,
  dyslexicFont: false,
  reducedMotion: false,
  speechRate: 1,
}

function loadSettings(): AccessibilitySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>
    return {
      ttsEnabled: parsed.ttsEnabled ?? DEFAULT_SETTINGS.ttsEnabled,
      subtitlesEnabled: parsed.subtitlesEnabled ?? DEFAULT_SETTINGS.subtitlesEnabled,
      highContrast: parsed.highContrast ?? DEFAULT_SETTINGS.highContrast,
      dyslexicFont: parsed.dyslexicFont ?? DEFAULT_SETTINGS.dyslexicFont,
      reducedMotion: parsed.reducedMotion ?? DEFAULT_SETTINGS.reducedMotion,
      speechRate:
        typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.6 && parsed.speechRate <= 1.4
          ? parsed.speechRate
          : DEFAULT_SETTINGS.speechRate,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

let snapshot: AccessibilitySnapshot = {
  ...loadSettings(),
  activeSubtitle: null,
  speakingText: null,
  panelOpen: false,
}

const listeners = new Set<() => void>()

function applyDomAttributes(s: AccessibilitySettings) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.contrast = s.highContrast ? 'high' : 'normal'
  root.dataset.font = s.dyslexicFont ? 'dyslexic' : 'default'
  root.dataset.reducedMotion = s.reducedMotion ? 'true' : 'false'
}

applyDomAttributes(snapshot)

function emit(persist = true) {
  applyDomAttributes(snapshot)
  if (persist && typeof window !== 'undefined') {
    try {
      const toSave: AccessibilitySettings = {
        ttsEnabled: snapshot.ttsEnabled,
        subtitlesEnabled: snapshot.subtitlesEnabled,
        highContrast: snapshot.highContrast,
        dyslexicFont: snapshot.dyslexicFont,
        reducedMotion: snapshot.reducedMotion,
        speechRate: snapshot.speechRate,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
      // Keep shared key in sync with sametanti MentorPanel
      window.localStorage.setItem(
        'biltag-a11y',
        JSON.stringify({ tts: toSave.ttsEnabled, autoRead: toSave.ttsEnabled }),
      )
    } catch {
      // Ignore storage failures
    }
  }
  for (const l of listeners) l()
}

export function subscribeAccessibility(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getAccessibilitySnapshot(): AccessibilitySnapshot {
  return snapshot
}

export function useAccessibility(): AccessibilitySnapshot {
  return useSyncExternalStore(
    subscribeAccessibility,
    getAccessibilitySnapshot,
    getAccessibilitySnapshot,
  )
}

export function isReducedMotionPreferred(): boolean {
  if (snapshot.reducedMotion) return true
  if (typeof window !== 'undefined') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  return false
}

let subtitleClearTimer: ReturnType<typeof setTimeout> | null = null

export const accessibilityActions = {
  update(partial: Partial<AccessibilitySettings>) {
    snapshot = { ...snapshot, ...partial }
    emit(true)
  },

  setPanelOpen(open: boolean) {
    snapshot = { ...snapshot, panelOpen: open }
    emit(false)
  },

  clearSubtitle() {
    if (subtitleClearTimer) {
      clearTimeout(subtitleClearTimer)
      subtitleClearTimer = null
    }
    snapshot = { ...snapshot, activeSubtitle: null, speakingText: null }
    emit(false)
  },

  speak(text: string, opts?: { lang?: string; rate?: number; force?: boolean }) {
    const clean = text.trim()
    if (!clean) return
    if (!opts?.force && !snapshot.ttsEnabled) return

    if (subtitleClearTimer) {
      clearTimeout(subtitleClearTimer)
      subtitleClearTimer = null
    }

    if (snapshot.subtitlesEnabled) {
      snapshot = { ...snapshot, activeSubtitle: clean, speakingText: clean }
      emit(false)
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      subtitleClearTimer = setTimeout(() => accessibilityActions.clearSubtitle(), 4500)
      return
    }

    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(clean)
    utter.lang = opts?.lang ?? 'en-US'
    utter.rate = opts?.rate ?? snapshot.speechRate
    utter.onend = () => {
      subtitleClearTimer = setTimeout(() => accessibilityActions.clearSubtitle(), 1200)
    }
    utter.onerror = () => {
      subtitleClearTimer = setTimeout(() => accessibilityActions.clearSubtitle(), 2000)
    }
    window.speechSynthesis.speak(utter)
  },
}
