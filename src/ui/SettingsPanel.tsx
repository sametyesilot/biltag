import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useKidsMode } from '@/three/kidsMode'
import { accessibilityActions, useAccessibility } from './accessibility'
import { SUPPORTED_LANGUAGES, useI18n } from './i18n'
import { Segmented } from './room/kit'

export function SettingsPanel() {
  const a11y = useAccessibility()
  const { t } = useI18n()

  useEffect(() => {
    if (!a11y.panelOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') accessibilityActions.setPanelOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [a11y.panelOpen])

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
                <h2 className="text-2xl font-semibold tracking-tight text-white">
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

            <div className="max-h-[70dvh] overflow-y-auto p-6">
              <SettingsForm />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Language, sound and reading aids. Shown in the dialog above and docked inside a room. */
export function SettingsForm() {
  const a11y = useAccessibility()
  const { lang, setLang, t } = useI18n()
  const kids = useKidsMode()

  const toggles = [
    {
      key: 'ttsEnabled' as const,
      label: t('settings.tts'),
      checked: a11y.ttsEnabled,
    },
    {
      key: 'subtitlesEnabled' as const,
      label: t('settings.subtitles'),
      checked: a11y.subtitlesEnabled,
    },
    {
      key: 'highContrast' as const,
      label: t('settings.highContrast'),
      checked: a11y.highContrast,
    },
    {
      key: 'dyslexicFont' as const,
      label: t('settings.dyslexic'),
      checked: a11y.dyslexicFont,
    },
    {
      key: 'reducedMotion' as const,
      label: t('settings.reducedMotion'),
      checked: a11y.reducedMotion,
    },
  ]

  return (
    <div className="space-y-6 text-white">
      <div>
        <h3 className="mb-2 text-sm text-white/65">{t('settings.language')}</h3>
        <div className="grid grid-cols-2 gap-2">
          {SUPPORTED_LANGUAGES.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              aria-pressed={lang === opt.code}
              className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm transition-colors ${
                lang === opt.code ? 'bg-white font-semibold text-ink' : 'bg-white/8 hover:bg-white/15'
              }`}
            >
              {opt.native}
            </button>
          ))}
        </div>
      </div>
      <div className="divide-y divide-white/10 border-y border-white/10">
        {toggles.map(({ key, label, checked }) => (
          <Switch key={key} label={label} checked={checked} onChange={() => accessibilityActions.update({ [key]: !checked })} />
        ))}
        <Switch label="Çocuk modu" checked={kids.kidsMode} onChange={() => kids.toggleKidsMode()} />
      </div>
      {a11y.ttsEnabled && (
        <div>
          <h3 className="mb-2 text-sm text-white/65">Okuma hızı</h3>
          <Segmented
            label="Okuma hızı"
            options={[{ id: 0.75, label: 'Yavaş' }, { id: 1, label: 'Normal' }, { id: 1.2, label: 'Hızlı' }]}
            value={a11y.speechRate}
            onChange={(rate) => {
              accessibilityActions.update({ speechRate: rate })
              accessibilityActions.speak('Hello! Welcome to EduLife.', { rate, force: true })
            }}
          />
        </div>
      )}
    </div>
  )
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-2 text-start text-sm"
    >
      {label}
      <span aria-hidden className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? 'bg-good' : 'bg-white/20'}`}>
        <span className={`size-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  )
}
