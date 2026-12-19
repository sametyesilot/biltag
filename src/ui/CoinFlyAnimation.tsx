import { useEffect, useRef } from 'react'
import { animate } from 'animejs'
import { Coins, Sparkles } from 'lucide-react'

export interface CoinBurstEvent {
  id: number
  coin: number
  areaToken: number
  tokenName: string
}

interface CoinFlyAnimationProps {
  burst: CoinBurstEvent | null
}

const PARTICLE_COUNT = 7

export function CoinFlyAnimation({ burst }: CoinFlyAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!burst || !containerRef.current) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const particles = containerRef.current.querySelectorAll('.coin-orb')
    const badge = containerRef.current.querySelector('.coin-burst-badge')

    const anim1 = animate(particles, {
      translateX: (_el: unknown, i = 0) => (i - 3) * 28 - 180,
      translateY: (_el: unknown, i = 0) => -240 - (i % 3) * 45,
      scale: [0.5, 1.15, 0.3],
      opacity: [0, 1, 0],
      duration: 650,
      delay: (_el: unknown, i = 0) => i * 45,
      ease: 'outExpo',
    })

    const anim2 = badge
      ? animate(badge, {
          translateY: [16, -42],
          opacity: [0, 1, 1, 0],
          scale: [0.9, 1.04, 1],
          duration: 750,
          ease: 'outCubic',
        })
      : null

    return () => {
      anim1.revert()
      anim2?.revert()
    }
  }, [burst])

  if (!burst) return null

  return (
    <div
      key={burst.id}
      ref={containerRef}
      aria-live="polite"
      className="pointer-events-none fixed bottom-28 right-12 sm:right-24 flex items-center justify-center"
      style={{ zIndex: 'var(--z-toast)' }}
    >
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <span
          key={i}
          className={`coin-orb absolute flex h-7 w-7 items-center justify-center rounded-full border opacity-0 ${
            i % 2 === 0
              ? 'border-amber-300/80 bg-amber-400/25 text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
              : 'border-cyan-300/80 bg-cyan-400/25 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.55)]'
          }`}
        >
          {i % 2 === 0 ? (
            <Coins className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </span>
      ))}

      <div className="coin-burst-badge flex items-center gap-2 rounded-full border border-amber-400/40 bg-[rgba(14,10,26,0.94)] px-4 py-2 text-xs font-bold shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
        <span className="text-amber-300 font-[var(--font-mono)]">+{burst.coin} Coin</span>
        {burst.areaToken > 0 && (
          <>
            <span className="text-white/25">·</span>
            <span className="text-cyan-300 font-[var(--font-mono)]">
              +{burst.areaToken} {burst.tokenName}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
