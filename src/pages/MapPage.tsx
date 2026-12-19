import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  ArrowUpRight,
  Clock,
  Coins,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { AREA_ROUTE_META, getAllAreas } from '@/ui/contentLoader'
import { useAppStore } from '@/ui/appStore'
import { useAdaptiveUser } from '@/firebase'
import { recommendNext } from '@/game/adaptive'
import { isReducedMotionPreferred } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

gsap.registerPlugin(useGSAP)

type PeriodFilter = 'all' | 'morning' | 'midday' | 'afternoon' | 'evening'

const PERIOD_FILTERS: { id: PeriodFilter; label: string }[] = [
  { id: 'all', label: 'Tüm Gün (10)' },
  { id: 'morning', label: 'Sabah' },
  { id: 'midday', label: 'Gün İçi' },
  { id: 'afternoon', label: 'Ara' },
  { id: 'evening', label: 'Akşam' },
]

export function MapPage() {
  const navigate = useNavigate()
  const state = useAppStore()
  const adaptiveUser = useAdaptiveUser()
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const [period, setPeriod] = useState<PeriodFilter>('all')

  const allAreas = useMemo(() => getAllAreas(), [])

  const recommended = useMemo(() => {
    const userForAdaptive = {
      level: adaptiveUser.level ?? state.user.level ?? 'A1',
      attempts: adaptiveUser.attempts,
      reviewQueue: adaptiveUser.reviewQueue,
    }
    const candidateArea =
      allAreas.find((a) => (state.areas[a.id]?.completedScenarios.length ?? 0) === 0) ??
      allAreas[0]
    if (!candidateArea) return null
    const rec = recommendNext(userForAdaptive, candidateArea)
    return rec ? { area: candidateArea, rec } : null
  }, [adaptiveUser, allAreas, state.areas, state.user.level])

  const filteredAreas = useMemo(() => {
    if (period === 'all') return allAreas
    return allAreas.filter((area) => AREA_ROUTE_META[area.id].period === period)
  }, [allAreas, period])

  const totalPower = useMemo(
    () => allAreas.reduce((sum, a) => sum + (state.areas[a.id]?.power ?? 0), 0),
    [allAreas, state.areas],
  )

  const totalCompleted = useMemo(
    () =>
      allAreas.reduce(
        (sum, a) => sum + (state.areas[a.id]?.completedScenarios.length ?? 0),
        0,
      ),
    [allAreas, state.areas],
  )

  useGSAP(
    () => {
      if (isReducedMotionPreferred()) return

      gsap.fromTo(
        '.route-card',
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      )
    },
    { scope: containerRef, dependencies: [period] },
  )

  return (
    <div ref={containerRef} className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      {/* Ambient Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute right-0 top-0 h-[30rem] w-[30rem] rounded-full bg-indigo-600/16 blur-[140px]" />
        <div className="absolute left-0 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-amber-500/10 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-28 md:px-8">
        {/* Hero Header */}
        <section className="mb-12 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Tüm 10 Mekân Açık · Kilit Yok</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl font-[var(--font-heading)]">
              {t('map.title')}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t('map.subtitle')}
            </p>
          </div>

          {/* Summary KPI Double-Bezel */}
          <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-1.5">
            <div className="grid grid-cols-3 gap-4 rounded-[calc(1.75rem-0.375rem)] bg-[#101727] px-5 py-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Toplam Güç</p>
                <p className="mt-1 text-xl font-bold text-emerald-300 font-[var(--font-mono)] tabular-nums">
                  {totalPower}
                </p>
              </div>
              <div className="border-l border-white/10 pl-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Senaryo</p>
                <p className="mt-1 text-xl font-bold text-indigo-300 font-[var(--font-mono)] tabular-nums">
                  {totalCompleted}
                </p>
              </div>
              <div className="border-l border-white/10 pl-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-400">Coin</p>
                <p className="mt-1 text-xl font-bold text-amber-300 font-[var(--font-mono)] tabular-nums">
                  {state.user.coin}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personalized "Senin için sıradaki" Recommendation Card (2.01 Adaptive) */}
        {recommended && (
          <section className="mb-8 rounded-[1.75rem] border border-indigo-400/35 bg-indigo-500/10 p-4 sm:p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.5} />
                <span>Senin İçin Sıradaki</span>
              </p>
              {recommended.rec.kind === 'review' ? (
                <>
                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    Tekrar Zamanı: &ldquo;{recommended.rec.term}&rdquo;
                  </h2>
                  <p className="text-xs text-slate-300">
                    1-3-7 gün aralıklı tekrar kuyruğundaki kelimeni pekiştirmek için{' '}
                    {recommended.area.name} alanına geç.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    {recommended.area.name} · {recommended.rec.scenario.title} (
                    {recommended.rec.scenario.level})
                  </h2>
                  <p className="text-xs text-slate-300">
                    {recommended.rec.reason === 'weak-area'
                      ? 'Zayıf olduğun görev türüne göre kişiselleştirilmiş pratik önerisi.'
                      : 'Seviyene en uygun bir sonraki senaryo hazır.'}
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate(`/area/${recommended.area.id}`)}
              className="group inline-flex w-fit shrink-0 items-center gap-2.5 rounded-full bg-indigo-600 pl-5 pr-2 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <span>Hemen Başla</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            </button>
          </section>
        )}

        {/* Time-of-Day Filter Bar */}
        <div className="mb-10 flex flex-wrap items-center gap-2">
          {PERIOD_FILTERS.map((item) => {
            const active = period === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-all duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-[0_0_24px_rgba(79,70,229,0.35)]'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Chronological Timeline Spine + Cards */}
        <div className="relative">
          {/* Vertical Spine on md+ */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute left-6 top-6 bottom-6 w-px bg-gradient-to-b from-amber-400/50 via-sky-400/40 to-indigo-500/50"
          />

          <div className="flex flex-col gap-5">
            {filteredAreas.map((area, idx) => {
              const meta = AREA_ROUTE_META[area.id]
              const userArea = state.areas[area.id]
              const room = state.rooms[area.id]
              const onlineCount = room?.players.filter((p) => p.online).length ?? 1
              const placedCount = Object.keys(userArea?.placed ?? {}).length
              const totalSlots = area.slots.length

              return (
                <article
                  key={area.id}
                  className="route-card relative md:pl-16"
                >
                  {/* Timeline Node */}
                  <div
                    aria-hidden="true"
                    className="hidden md:flex absolute left-0 top-8 h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0f1626] text-xs font-bold font-[var(--font-mono)] text-slate-200 shadow-[0_0_20px_rgba(0,0,0,0.5)]"
                    style={{ borderColor: `${meta.accent}66` }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </div>

                  {/* Double-Bezel Route Card */}
                  <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.035] p-1.5 transition-colors duration-300 hover:border-white/20">
                    <div className="flex flex-col justify-between gap-5 rounded-[calc(1.75rem-0.375rem)] bg-[#101727] p-5 sm:p-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] md:flex-row md:items-center">
                      {/* Left Info */}
                      <div className="flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold font-[var(--font-mono)]"
                            style={{
                              color: meta.accent,
                              borderColor: `${meta.accent}50`,
                              backgroundColor: `${meta.accent}18`,
                            }}
                          >
                            <Clock className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                            {area.timeOfDay} · {meta.periodLabel}
                          </span>

                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <Users className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                            {onlineCount}/5 odada
                          </span>

                          {meta.has3DShowcase && (
                            <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                              3D Vitrin
                            </span>
                          )}
                        </div>

                        <div>
                          <h2 className="text-xl font-bold text-white font-[var(--font-heading)] flex items-baseline gap-2.5">
                            <span>{area.name}</span>
                            <span className="text-xs font-normal text-slate-400 font-[var(--font-body)]">
                              {area.nameEn}
                            </span>
                          </h2>
                          <p className="mt-1 text-sm text-slate-300">{meta.tagline}</p>
                        </div>
                      </div>

                      {/* Right Stats + Button-in-Button CTA */}
                      <div className="flex flex-wrap items-center justify-between gap-4 md:flex-nowrap md:gap-6">
                        <div className="flex items-center gap-4 text-xs">
                          <div className="flex flex-col">
                            <span className="text-slate-400 flex items-center gap-1">
                              <ShieldCheck
                                className="h-3.5 w-3.5 text-emerald-400"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              Güç Skoru
                            </span>
                            <span className="mt-0.5 text-base font-bold text-emerald-300 font-[var(--font-mono)] tabular-nums">
                              {userArea?.power ?? 0}
                            </span>
                          </div>

                          <div className="flex flex-col border-l border-white/10 pl-4">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Coins
                                className="h-3.5 w-3.5 text-cyan-300"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              {area.tokenName}
                            </span>
                            <span className="mt-0.5 text-base font-bold text-cyan-200 font-[var(--font-mono)] tabular-nums">
                              {userArea?.tokens ?? 0}
                            </span>
                          </div>

                          <div className="hidden sm:flex flex-col border-l border-white/10 pl-4">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Layers
                                className="h-3.5 w-3.5 text-slate-400"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              Eşya
                            </span>
                            <span className="mt-0.5 text-base font-bold text-slate-200 font-[var(--font-mono)] tabular-nums">
                              {placedCount}/{totalSlots}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(`/area/${area.id}`)}
                          className="group inline-flex items-center gap-3 rounded-full bg-indigo-600 pl-5 pr-1.5 py-1.5 text-xs font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-indigo-500 active:scale-[0.98] cursor-pointer shrink-0"
                        >
                          <span>{t('map.enterRoom')}</span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                            <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
