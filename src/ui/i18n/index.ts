import { useSyncExternalStore } from 'react'
import tr from './tr.json' with { type: 'json' }
import en from './en.json' with { type: 'json' }
import ar from './ar.json' with { type: 'json' }
import uk from './uk.json' with { type: 'json' }

export type LangCode = 'tr' | 'en' | 'ar' | 'uk'
export type TranslationKey = keyof typeof tr

export interface LangOption {
  code: LangCode
  label: string
  native: string
  dir: 'ltr' | 'rtl'
}

export const SUPPORTED_LANGUAGES: readonly LangOption[] = [
  { code: 'tr', label: 'TR', native: 'Türkçe', dir: 'ltr' },
  { code: 'en', label: 'EN', native: 'English', dir: 'ltr' },
  { code: 'ar', label: 'AR', native: 'العربية', dir: 'rtl' },
  { code: 'uk', label: 'UK', native: 'Українська', dir: 'ltr' },
] as const

const DICTIONARIES: Record<LangCode, Record<string, string>> = { tr, en, ar, uk }
const STORAGE_KEY = 'biltag.lang.v1'

function loadLang(): LangCode {
  if (typeof window === 'undefined') return 'tr'
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'tr' || saved === 'en' || saved === 'ar' || saved === 'uk') {
    return saved
  }
  return 'tr'
}

let currentLang: LangCode = loadLang()
const listeners = new Set<() => void>()

function applyLangToDom(lang: LangCode) {
  if (typeof document === 'undefined') return
  const meta = SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0]
  document.documentElement.lang = meta.code
  document.documentElement.dir = meta.dir
}

applyLangToDom(currentLang)

export function setAppLanguage(lang: LangCode) {
  currentLang = lang
  applyLangToDom(lang)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore
    }
  }
  for (const l of listeners) l()
}

export function getAppLanguage(): LangCode {
  return currentLang
}

export function translate(key: TranslationKey, lang: LangCode = currentLang): string {
  return DICTIONARIES[lang]?.[key] ?? tr[key] ?? key
}

export function useI18n() {
  const lang = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    getAppLanguage,
    getAppLanguage,
  )
  const meta = SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0]
  return {
    lang,
    dir: meta.dir,
    setLang: setAppLanguage,
    t: (key: TranslationKey) => translate(key, lang),
  }
}
