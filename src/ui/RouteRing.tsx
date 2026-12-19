import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { AreaId } from '@/types'
import { useLiteMode } from '@/three/lite/useLiteMode'
import { RING_ORDER, ringPosition, shortName } from './routeRingMath'
import { AREA_ROUTE_META, getAreaById } from './contentLoader'
import { useAccessibility } from './accessibility'
import { AreaErrorBoundary, detectWebGLAvailable } from './AreaErrorBoundary'
import { useI18n } from './i18n'
import { cta } from './PageHeader'

const RingScene = lazy(() => import('./RouteRingScene'))
const N = RING_ORDER.length
const STOP_VH = 60 // bir mekândan diğerine geçmek için gereken scroll (ekran yüksekliğinin yüzdesi)

/**
 * Günün rotası halkası: aşağı kaydırdıkça döner, her mekân önde kısa süre durur.
 * Mekâna (ya da düğmeye) tıklayınca o odaya girilir. Tur `startId` ile başlar.
 */
export function RouteRing({ startId, note }: { startId: AreaId; note: string }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const { reducedMotion } = useAccessibility()
  const { enabled: lite } = useLiteMode()
  const [webgl] = useState(detectWebGLAvailable)
  const section = useRef<HTMLElement>(null)
  const start = Math.max(0, RING_ORDER.indexOf(startId))
  const target = useRef(start)
  const [stop, setStop] = useState(0)
  const [active, setActive] = useState(true)

  useEffect(() => {
    const onScroll = () => {
      const el = section.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const room = box.height - window.innerHeight
      const pos = ringPosition(-box.top / room, N)
      target.current = start + pos
      setStop(Math.round(pos))
      setActive(box.bottom > 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [start])

  const goTo = (i: number) => {
    const el = section.current
    if (!el || i < 0 || i >= N) return
    const room = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: el.offsetTop + (room * i) / (N - 1), behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const id = RING_ORDER[(start + stop) % N]!
  const area = getAreaById(id)!
  const poster = (
    <img
      key={id}
      src={`/models/thumbs/areas/${id}.webp`}
      alt=""
      onClick={() => navigate(`/area/${id}`)}
      className="h-full w-full cursor-pointer object-cover brightness-[0.45]"
    />
  )

  return (
    <section
      ref={section}
      aria-label={t('map.title')}
      className="relative"
      style={{ height: `${100 + STOP_VH * (N - 1)}dvh` }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') goTo(stop + 1)
        if (e.key === 'ArrowLeft') goTo(stop - 1)
      }}
    >
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        <div className="absolute inset-0 [mask-image:linear-gradient(to_top,transparent,#000_30%)]">
          {lite || !webgl ? (
            poster
          ) : (
            <AreaErrorBoundary label={t('map.title')} fallback={poster}>
              <Suspense fallback={null}>
                <RingScene
                  target={target}
                  active={active}
                  reduced={reducedMotion}
                  onSelect={(areaId) => navigate(`/area/${areaId}`)}
                />
              </Suspense>
            </AreaErrorBoundary>
          )}
        </div>

        <div className="pointer-events-none relative mx-auto flex h-full max-w-[1400px] flex-col justify-between px-5 pb-10 pt-24 md:px-10 md:pb-14 md:pt-28">
          <h1 className="display max-w-[12ch] text-[clamp(2.2rem,5vw,4.5rem)]">{t('map.title')}</h1>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
            <div aria-live="polite" className="max-w-[36ch]">
              <p className="text-base tabular-nums text-white/75">
                {area.timeOfDay}
                {stop === 0 && <span className="ms-2">{t('map.nextForYou')}</span>}
              </p>
              <h2 className="display mt-2 text-[clamp(2.2rem,5vw,4rem)]">{shortName(area.name)}</h2>
              <p className="mt-3 text-base text-white/80 sm:text-lg">
                {stop === 0 ? note : AREA_ROUTE_META[id].tagline}
              </p>
              <button type="button" onClick={() => navigate(`/area/${id}`)} className={`${cta} pointer-events-auto mt-6`}>
                {t('map.enterRoom')}
              </button>
            </div>
            <div className="pointer-events-auto flex items-center gap-3">
              {[-1, 1].map((dir) => {
                const Icon = dir < 0 ? ChevronLeft : ChevronRight
                return (
                  <button
                    key={dir}
                    type="button"
                    disabled={stop + dir < 0 || stop + dir >= N}
                    onClick={() => goTo(stop + dir)}
                    aria-label={dir < 0 ? 'Önceki mekân' : 'Sonraki mekân'}
                    className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/10 backdrop-blur-md transition-colors hover:bg-white/20 disabled:cursor-default disabled:opacity-35"
                  >
                    <Icon className="h-5 w-5 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )
              })}
              <span className="ms-2 text-sm tabular-nums text-white/70">
                {stop + 1}/{N}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
