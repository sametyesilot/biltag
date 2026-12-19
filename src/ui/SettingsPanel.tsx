import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Accessibility,
  Baby,
  Contrast,
  Gauge,
  Globe,
  SlidersHorizontal,
  Subtitles,
  Type,
  Volume2,
  X,
} from 'lucide-react'
import { useKidsMode } from '@/three/kidsMode'
import { useLiteMode } from '@/three/lite/useLiteMode'
import { accessibilityActions, useAccessibility } from './accessibility'
import { SUPPORTED_LANGUAGES, useI18n } from './i18n'

export function SettingsPanel() {
  const a11y = useAccessibility()
  const { lang, setLang, t } = useI18n()
  const lite = useLiteMode()
  const kids = useKidsMode()

  useEffect(() => {
    if (!a11y.panelOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') accessibilityActions.setPanelOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [a11y.panelOpen])

  const toggles = [
    {
      key: 'ttsEnabled' as const,
      label: t('settings.tts'),
      icon: Volume2,
      checked: a11y.ttsEnabled,
    },
    {
      key: 'subtitlesEnabled' as const,
      label: t('settings.subtitles'),
      icon: Subtitles,
      checked: a11y.subtitlesEnabled,
    },
    {
      key: 'highContrast' as const,
      label: t('settings.highContrast'),
      icon: Contrast,
      checked: a11y.highContrast,
    },
    {
      key: 'dyslexicFont' as const,
      label: t('settings.dyslexic'),
      icon: Type,
      checked: a11y.dyslexicFont,
    },
    {
      key: 'reducedMotion' as const,
      label: t('settings.reducedMotion'),
      icon: SlidersHorizontal,
      checked: a11y.reducedMotion,
    },
  ]

  return (
    <AnimatePresence>
      {a11y.panelOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: a11y.reducedMotion ? 0 : 0.2 }}
          className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={() => accessibilityActions.setPanelOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('settings.title')}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: a11y.reducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong w-full max-w-lg overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
                  <Accessibility className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                  {t('settings.title')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => accessibilityActions.setPanelOpen(false)}
                aria-label={t('settings.close')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-6">
              {/* Language Switcher (TR / EN / AR RTL / UK) */}
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Globe className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} />
                  <span>{t('settings.language')}</span>
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SUPPORTED_LANGUAGES.map((opt) => {
                    const active = lang === opt.code
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLang(opt.code)}
                        aria-pressed={active}
                        className={`flex flex-col items-center rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                          active
                            ? 'border-indigo-400 bg-indigo-600 text-white font-semibold'
                            : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <span className="font-[var(--font-mono)] text-[11px]">{opt.label}</span>
                        <span className="text-[11px] opacity-90">{opt.native}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Accessibility Switches */}
              <div className="flex flex-col gap-2.5">
                {toggles.map(({ key, label, icon: Icon, checked }) => (
                  <button
                    key={key}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => accessibilityActions.update({ [key]: !checked })}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.08] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-indigo-300 shrink-0" strokeWidth={1.5} />
                      <span>{label}</span>
                    </span>
                    <span
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        checked ? 'bg-emerald-500' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                          checked ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </span>
                  </button>
                ))}
              </div>

              {/* Speech Rate */}
              {a11y.ttsEnabled && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
                  <span className="text-slate-300">Okuma hızı</span>
                  <div className="flex items-center gap-1.5">
                    {[0.75, 1, 1.2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => {
                          accessibilityActions.update({ speechRate: rate })
                          accessibilityActions.speak('Hello! Welcome to EduLife.', { rate, force: true })
                        }}
                        className={`rounded-full px-3 py-1 font-[var(--font-mono)] text-[11px] cursor-pointer ${
                          a11y.speechRate === rate
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'border border-white/12 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Lite Mode (1.02) & Kids Mode (1.08) from @/three */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={lite.enabled}
                  onClick={() => lite.toggleLiteMode()}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.08] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Gauge className="h-4 w-4 text-sky-300 shrink-0" strokeWidth={1.5} />
                    <span>Hafif Mod (2D Düşük Veri Sahnesi)</span>
                  </span>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      lite.enabled ? 'bg-emerald-500' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        lite.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={kids.kidsMode}
                  onClick={() => kids.toggleKidsMode()}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.08] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Baby className="h-4 w-4 text-amber-300 shrink-0" strokeWidth={1.5} />
                    <span>Çocuk Modu (Ses + Görsel Odaklı)</span>
                  </span>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      kids.kidsMode ? 'bg-emerald-500' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        kids.kidsMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
