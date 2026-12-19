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

const PERIOD_FILTER_KEYS = [
  { id: 'all', key: 'map.period.all' },
  { id: 'morning', key: 'map.period.morning' },
  { id: 'midday', key: 'map.period.midday' },
  { id: 'afternoon', key: 'map.period.afternoon' },
  { id: 'evening', key: 'map.period.evening' },
] as const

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
        <section className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium uppercase tracking-[0.18em] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{t('map.badge')}</span>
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
                <p className="text-xs uppercase tracking-[0.12em] text-slate-400">
                  {t('map.totalPower')}
                </p>
                <p className="mt-1 text-xl font-bold text-emerald-300 font-[var(--font-mono)] tabular-nums">
                  {totalPower}
                </p>
              </div>
              <div className="border-s border-white/10 ps-4">
                <p className="text-xs uppercase tracking-[0.12em] text-slate-400">
                  {t('map.scenarios')}
                </p>
                <p className="mt-1 text-xl font-bold text-indigo-300 font-[var(--font-mono)] tabular-nums">
                  {totalCompleted}
                </p>
              </div>
              <div className="border-s border-white/10 ps-4">
                <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Coin</p>
                <p className="mt-1 text-xl font-bold text-amber-300 font-[var(--font-mono)] tabular-nums">
                  {state.user.coin}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personalized "Senin için sıradaki" Recommendation Card (2.01 Adaptive) */}
        {recommended && (
          <section className="mb-8 flex flex-col gap-4 overflow-hidden rounded-[1.75rem] border border-indigo-400/35 bg-indigo-500/10 p-3 sm:flex-row sm:items-center sm:gap-5 sm:pe-5">
            <img
              src={`/models/thumbs/areas/${recommended.area.id}.webp`}
              alt=""
              width={640}
              height={400}
              className="hidden rounded-2xl object-cover sm:block sm:h-28 sm:w-44 sm:shrink-0"
            />
            <div className="flex-1 space-y-1 px-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.5} />
                <span>{t('map.nextForYou')}</span>
              </p>
              {recommended.rec.kind === 'review' ? (
                <>
                  <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                    Tekrar Zamanı: &ldquo;{recommended.rec.term}&rdquo;
                  </h2>
                  <p className="text-sm text-slate-300">
                    1-3-7 gün aralıklı tekrar kuyruğundaki kelimeni pekiştirmek için{' '}
                    {recommended.area.name} alanına geç.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                    {recommended.area.name} · {recommended.rec.scenario.title} (
                    {recommended.rec.scenario.level})
                  </h2>
                  <p className="text-sm text-slate-300">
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
              className="group inline-flex w-fit shrink-0 items-center min-h-11 gap-2.5 rounded-full bg-indigo-600 ps-5 pe-2 py-2 text-sm font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <span>{t('map.startNow')}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            </button>
          </section>
        )}

        {/* Time-of-Day Filter Bar */}
        <div role="group" aria-label="Günün saatine göre süz" className="mb-6 flex flex-wrap items-center gap-2">
          {PERIOD_FILTER_KEYS.map((item) => {
            const active = period === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPeriod(item.id)}
                className={`min-h-10 rounded-full px-4 text-sm font-medium transition-all duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white/[0.07] text-slate-200 hover:bg-white/15 hover:text-white'
                }`}
              >
                {t(item.key)}
              </button>
            )
          })}
        </div>

        {/* Chronological Timeline Spine + Cards */}
        <div className="relative">
          {/* Vertical Spine on md+ */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute start-6 top-6 bottom-6 w-px bg-gradient-to-b from-amber-400/50 via-sky-400/40 to-indigo-500/50"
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
                  className="route-card relative md:ps-16"
                >
                  {/* Timeline Node */}
                  <div
                    aria-hidden="true"
                    className="hidden md:flex absolute start-0 top-8 h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0f1626] text-xs font-bold font-[var(--font-mono)] text-slate-200 shadow-[0_0_20px_rgba(0,0,0,0.5)]"
                    style={{ borderColor: `${meta.accent}66` }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </div>

                  {/* Double-Bezel Route Card */}
                  <div className="group/card flex flex-col gap-4 rounded-[1.75rem] border border-white/10 bg-[#101727] p-3 transition-colors duration-300 hover:border-white/25 sm:flex-row sm:gap-5">
                    <div className="relative h-40 shrink-0 overflow-hidden rounded-2xl bg-[#172033] sm:h-auto sm:min-h-36 sm:w-52 lg:w-60">
                      <img
                        src={`/models/thumbs/areas/${area.id}.webp`}
                        alt=""
                        width={640}
                        height={400}
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/card:scale-[1.04]"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 px-2 pb-2 sm:px-0 sm:py-2 sm:pe-3 lg:flex-row lg:items-center lg:gap-5">
                      {/* Left Info */}
                      <div className="flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold font-[var(--font-mono)]"
                            style={{
                              color: meta.accent,
                              borderColor: `${meta.accent}50`,
                              backgroundColor: `${meta.accent}18`,
                            }}
                          >
                            <Clock className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                            {area.timeOfDay} · {meta.periodLabel}
                          </span>

                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <Users className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                            {onlineCount}/5 odada
                          </span>
                        </div>

                        <div>
                          <h2 className="text-xl font-bold text-white font-[var(--font-heading)] flex flex-wrap items-baseline gap-x-2.5">
                            <span>{area.name}</span>
                            <span className="text-xs font-normal text-slate-400 font-[var(--font-body)]">
                              {area.nameEn}
                            </span>
                          </h2>
                          <p className="mt-1 text-sm text-slate-300">{meta.tagline}</p>
                        </div>
                      </div>

                      {/* Right Stats + Button-in-Button CTA */}
                      <div className="flex flex-wrap items-center justify-between gap-4 lg:flex-nowrap lg:gap-5">
                        <div className="flex items-center gap-4 text-xs">
                          <div className="flex flex-col">
                            <span className="text-slate-300 flex items-center gap-1 whitespace-nowrap">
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

                          <div className="flex flex-col border-s border-white/10 ps-4">
                            <span className="text-slate-300 flex items-center gap-1 whitespace-nowrap">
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

                          <div className="hidden sm:flex flex-col border-s border-white/10 ps-4">
                            <span className="text-slate-300 flex items-center gap-1 whitespace-nowrap">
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
                          className="group inline-flex items-center gap-3 whitespace-nowrap rounded-full bg-indigo-600 ps-5 pe-1.5 py-1.5 text-sm font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-indigo-500 active:scale-[0.98] cursor-pointer shrink-0"
                        >
                          <span>
                            {t('map.enterRoom')}
                            <span className="sr-only">: {area.name}</span>
                          </span>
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
