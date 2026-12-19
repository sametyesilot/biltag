import { useEffect, useRef } from 'react'

/**
 * Menü sayfalarının zemini: ana sayfadaki gibi arkada gerçek bir mekân, solda yazı için gölge.
 * Sabit bir görüntüdür (3D değil). Sayfa kaydıkça kararır, böylece listeler rahat okunur.
 */
export function DayBackdrop({ area }: { area: 'gym' | 'room' | 'library' | 'school' | 'transit' }) {
  const shade = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onScroll = () => {
      if (shade.current) shade.current.style.opacity = String(0.6 + 0.27 * Math.min(1, window.scrollY / 420))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div aria-hidden="true" className="day-backdrop pointer-events-none fixed inset-0 overflow-hidden">
      <img
        src={`/models/thumbs/backdrops/${area}.webp`}
        alt=""
        width={1920}
        height={1200}
        className="h-full w-full object-cover"
      />
      <div ref={shade} className="absolute inset-0 bg-[#06060d]" style={{ opacity: 0.6 }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#06060d]/75 via-[#06060d]/35 to-transparent rtl:bg-gradient-to-l" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06060d]/85 via-[#06060d]/30 to-transparent" />
    </div>
  )
}
