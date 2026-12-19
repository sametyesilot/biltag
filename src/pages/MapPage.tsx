import { useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { AREA_ROUTE_META, getAllAreas } from '@/ui/contentLoader'
import { useAppStore } from '@/ui/appStore'
import { useAdaptiveUser, useAuth } from '@/firebase'
import { useAreaCounts } from '@/multiplayer/lobby'
import { recommendNext } from '@/game/adaptive'
import { isReducedMotionPreferred } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { FloatingNav } from '@/ui/FloatingNav'
import { chip, Stat } from '@/ui/PageHeader'
import { RouteRing } from '@/ui/RouteRing'
import { shortName } from '@/ui/routeRingMath'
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
  const state = useAppStore()
  const adaptiveUser = useAdaptiveUser()
  const { user: authUser } = useAuth()
  // The saved level can reach the page a moment after the test sends the learner here.
  const levelSaved = Boolean((useLocation().state as { levelSaved?: boolean } | null)?.levelSaved)
  const onlineCounts = useAreaCounts()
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

  // A new account has no level yet: the test comes first, and can be skipped there.
  if (!levelSaved && state.user.authMode === 'google' && state.user.uid === authUser?.uid && !state.user.level) {
    return <Navigate to="/seviye" replace />
  }

  const heroArea = recommended?.area ?? allAreas[0]!
  const rec = recommended?.rec

  return (
    <div ref={containerRef} className="relative min-h-[100dvh] bg-day text-white">
      <FloatingNav />

      <main>
        <RouteRing
          startId={heroArea.id}
          note={
            !rec
              ? AREA_ROUTE_META[heroArea.id].tagline
              : rec.kind === 'review'
                ? `Tekrar zamanı: “${rec.term}”. Bu kelimeyi burada pekiştir.`
                : `${rec.scenario.title} (${rec.scenario.level}). ${
                    rec.reason === 'weak-area' ? 'En çok zorlandığın görev türünden.' : 'Seviyene en uygun görev.'
                  }`
          }
        />

        <section className="mx-auto max-w-[1400px] px-5 pb-28 pt-20 md:px-10 md:pt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
            <h2 className="max-w-[26ch] text-2xl font-semibold leading-tight md:text-3xl tracking-tight">{t('map.subtitle')}</h2>
            <div className="flex gap-8 sm:gap-12">
              <Stat value={totalPower} label={t('map.totalPower')} />
              <Stat value={totalCompleted} label={t('map.scenarios')} />
              <Stat value={state.user.coin} label="Coin" />
            </div>
          </div>

          <div
            role="group"
            aria-label="Günün saatine göre süz"
            className="-mx-5 mb-10 mt-8 flex gap-1 overflow-x-auto px-5 md:mx-0 md:px-0"
          >
            {PERIOD_FILTER_KEYS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={period === item.id}
                onClick={() => setPeriod(item.id)}
                className={chip(period === item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>

          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
            {filteredAreas.map((area, idx) => {
              const userArea = state.areas[area.id]
              const onlineCount = onlineCounts[area.id] ?? 0
              const placedCount = Object.keys(userArea?.placed ?? {}).length
              return (
                <Link
                  key={area.id}
                  to={`/area/${area.id}`}
                  className="route-card group block rounded-[28px] focus-visible:outline-offset-8"
                >
                  <div className="overflow-hidden rounded-[28px] bg-white/5">
                    <img
                      src={`/models/thumbs/areas/${area.id}.webp`}
                      alt=""
                      width={1280}
                      height={800}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="mt-5 flex gap-5 sm:gap-7">
                    <p className="pt-1 text-lg tabular-nums text-white/60">{area.timeOfDay}</p>
                    <div className="min-w-0">
                      <h3 className="text-3xl font-semibold tracking-tight">{shortName(area.name)}</h3>
                      <p className="mt-1.5 text-base text-white/75">{AREA_ROUTE_META[area.id].tagline}</p>
                      <p className="mt-3 text-sm tabular-nums text-white/60">
                        {onlineCount} kişi odada · {placedCount}/{area.slots.length} eşya ·{' '}
                        {userArea?.power ?? 0} güç · {userArea?.tokens ?? 0} {area.tokenName}
                      </p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
