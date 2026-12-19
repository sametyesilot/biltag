import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { AreaId } from '@/types'
import { useLiteMode } from '@/three/lite/useLiteMode'
import { RING_ORDER, ringSettle, ringStop, shortName } from './routeRingMath'
import { skyForTime } from './daySky'
import { AREA_ROUTE_META, getAreaById } from './contentLoader'
import { useAccessibility } from './accessibility'
import { AreaErrorBoundary, detectWebGLAvailable } from './AreaErrorBoundary'
import { useI18n } from './i18n'
import { cta } from './PageHeader'

const RingScene = lazy(() => import('./RouteRingScene'))
const N = RING_ORDER.length
const PX_PER_STOP = 350 // bir mekân ilerlemek için gereken kaydırma

/**
 * Günün rotası halkası. Odaların üstünde kaydırınca (telefonda yana kaydırınca) sonsuz döner;
 * alttaki yazı şeridinde kaydırınca sayfa normal biçimde aşağı iner.
 * Mekâna ya da düğmeye tıklayınca o odaya girilir. `startId` önde başlar.
 */
export function RouteRing({ startId, note }: { startId: AreaId; note: string }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const { reducedMotion } = useAccessibility()
  const { enabled: lite } = useLiteMode()
  const [webgl] = useState(detectWebGLAvailable)
  const section = useRef<HTMLElement>(null)
  const zone = useRef<HTMLDivElement>(null)
  const start = Math.max(0, RING_ORDER.indexOf(startId))
  const target = useRef(start)
  const touched = useRef(false)
  const [stop, setStop] = useState(start)
  const [active, setActive] = useState(true)

  const turnTo = (pos: number) => {
    target.current = pos
    setStop(ringStop(pos, N))
  }
  const step = (dir: number) => {
    touched.current = true
    turnTo(Math.round(target.current) + dir)
  }

  // Öneri sonradan gelirse, oyuncu halkaya dokunmadıysa tur oradan başlar.
  useEffect(() => {
    if (!touched.current) turnTo(start)
  }, [start])

  useEffect(() => {
    const el = section.current
    if (!el) return
    const seen = new IntersectionObserver(([entry]) => setActive(entry!.isIntersecting))
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    const el = zone.current
    if (!el) return
    let from: number | null = null // hareketin başladığı mekân
    let timer = 0
    let away = -1000
    let drag: { id: number; x: number } | null = null
    const begin = () => {
      touched.current = true
      from ??= Math.round(target.current)
    }
    const end = () => {
      if (from !== null) turnTo(ringSettle(target.current, from))
      from = null
    }
    const onWheel = (e: WheelEvent) => {
      // Sayfa aşağıdayken önce yukarı dönülsün; yakınlaştırma da tarayıcıya kalsın.
      if (e.ctrlKey) return
      if (window.scrollY > 4 || e.timeStamp - away < 200) {
        away = e.timeStamp
        return
      }
      e.preventDefault()
      begin()
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      turnTo(target.current + (raw * (e.deltaMode === 1 ? 34 : 1)) / PX_PER_STOP)
      window.clearTimeout(timer)
      timer = window.setTimeout(end, 140)
    }
    // Sayfa az önce hareket ettiyse kalan hız halkayı çevirmesin.
    const onScroll = () => {
      away = performance.now()
    }
    const onDown = (e: PointerEvent) => {
      drag = { id: e.pointerId, x: e.clientX }
    }
    const onMove = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId || e.clientX === drag.x) return
      begin()
      turnTo(target.current - (e.clientX - drag.x) / (el.clientWidth * 0.45))
      drag.x = e.clientX
    }
    const onUp = () => {
      if (!drag) return
      drag = null
      end()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.clearTimeout(timer)
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  const goDown = () => {
    const el = section.current
    if (el)
      window.scrollTo({ top: el.offsetTop + el.offsetHeight, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const id = RING_ORDER[stop]!
  const area = getAreaById(id)!

  // Ana sayfadaki gibi gökyüzü, öndeki mekânın saatine döner.
  useEffect(() => {
    const page = section.current?.closest<HTMLElement>('.bg-day')
    const [sky, glow] = skyForTime(area.timeOfDay)
    page?.style.setProperty('--sky', sky!)
    page?.style.setProperty('--glow', glow!)
  }, [area.timeOfDay])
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
      className="relative h-[100dvh] overflow-hidden"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
    >
      <div
        ref={zone}
        className="day-horizon absolute inset-0 touch-pan-y select-none [mask-image:linear-gradient(to_top,transparent,#000_30%)]"
      >
        {lite || !webgl ? (
          poster
        ) : (
          <AreaErrorBoundary label={t('map.title')} fallback={poster}>
            <Suspense fallback={null}>
              <RingScene
                target={target}
                  sky={skyForTime(area.timeOfDay)[0]!}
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
        <div className="pointer-events-auto -mx-5 -mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-5 pb-10 md:-mx-10 md:-mb-14 md:px-10 md:pb-14">
          <div aria-live="polite" className="max-w-[36ch]">
            <p className="text-base tabular-nums text-white/75">
              {area.timeOfDay}
              {id === startId && <span className="ms-2">{t('map.nextForYou')}</span>}
            </p>
            <h2 className="display mt-2 text-[clamp(2.2rem,5vw,4rem)]">{shortName(area.name)}</h2>
            <p className="mt-3 text-base text-white/80 sm:text-lg">
              {id === startId ? note : AREA_ROUTE_META[id].tagline}
            </p>
            <button type="button" onClick={() => navigate(`/area/${id}`)} className={`${cta} mt-6`}>
              {t('map.enterRoom')}
            </button>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <div className="flex items-center gap-3">
              {[-1, 1].map((dir) => {
                const Icon = dir < 0 ? ChevronLeft : ChevronRight
                return (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => step(dir)}
                    aria-label={dir < 0 ? 'Önceki mekân' : 'Sonraki mekân'}
                    className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/10 backdrop-blur-md transition-colors hover:bg-white/20"
                  >
                    <Icon className="h-5 w-5 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )
              })}
              <span className="ms-2 text-sm tabular-nums text-white/70">
                {stop + 1}/{N}
              </span>
              <button
                type="button"
                onClick={goDown}
                className="ms-2 inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-white/20"
              >
                {t('map.allRooms')}
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-white/60">
              <span className="hidden pointer-fine:inline">{t('map.hintWheel')}</span>
              <span className="pointer-fine:hidden">{t('map.hintSwipe')}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
