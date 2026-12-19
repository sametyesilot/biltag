import { useNavigate } from 'react-router-dom'
import { HeartHandshake, Sparkles } from 'lucide-react'
import { appActions, useAppStore } from './appStore'
import type { MoodKey } from './appStore'
import { useI18n } from './i18n'

const MOODS: {
  key: MoodKey
  emoji: string
  label: string
  supportive?: boolean
  message: string
}[] = [
  {
    key: 'great',
    emoji: '😄',
    label: 'Harika',
    message: 'Enerjin harika! Bugün yeni bir B1/B2 senaryosuyla seri bonusunu büyütebilirsin.',
  },
  {
    key: 'good',
    emoji: '🙂',
    label: 'İyi',
    message: 'Güzel bir ritimdesin. Günün rotasından bir durak seçip hemen ısınalım.',
  },
  {
    key: 'okay',
    emoji: '😐',
    label: 'Normal',
    message: 'Kısa bir 3 dakikalık görev zihnini açar — baskı yok, kendi hızında ilerle.',
  },
  {
    key: 'tired',
    emoji: '😔',
    label: 'Yorgun',
    supportive: true,
    message:
      'Yorgun hissetmek çok normal. Bugün kendini zorlamadan kısa bir A1 görevle küçük bir kazanım alabilirsin.',
  },
  {
    key: 'rough',
    emoji: '😣',
    label: 'Zor gün',
    supportive: true,
    message:
      'Buradasın ve bu bile büyük bir adım. Senin için en rahat, düşük stresli kolay görevi hazırladık.',
  },
]

export function MoodCheckIn() {
  const navigate = useNavigate()
  const { mood } = useAppStore()
  const { t } = useI18n()

  const selected = mood ? MOODS.find((m) => m.key === mood.key) ?? null : null

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <HeartHandshake className="h-4 w-4 text-emerald-300" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('mood.title')}</span>
        </p>
        {selected && (
          <span className="text-[11px] text-slate-400">
            {selected.emoji} {selected.label}
          </span>
        )}
      </div>

      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={t('mood.title')}>
        {MOODS.map((item) => {
          const active = selected?.key === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => appActions.setMood(item.key)}
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1 text-center transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-400/70 bg-indigo-500/20 text-white'
                  : 'border-white/8 bg-white/[0.03] text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>

      {selected && (
        <div
          className={`flex flex-col gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
            selected.supportive
              ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-100'
              : 'border-white/10 bg-white/[0.03] text-slate-200'
          }`}
        >
          <p className="leading-relaxed">{selected.message}</p>
          {selected.supportive && (
            <button
              type="button"
              onClick={() => navigate('/area/room?easy=1')}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-[11px] font-bold text-[#06281e] hover:bg-emerald-400 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{t('mood.easyCta')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
