import { motion } from 'motion/react'

export interface CoinBurstEvent {
  id: number
  coin: number
  areaToken: number
  tokenName: string
}

/** What was just earned, rising towards the balance in the top bar. */
export function CoinFlyAnimation({ burst }: { burst: CoinBurstEvent | null }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-[4.75rem] sm:top-20"
      style={{ zIndex: 'var(--z-toast)' }}
    >
      {burst && (
        <motion.p
          key={burst.id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: [0, 1, 1, 0], y: [24, 0, 0, -16] }}
          transition={{ duration: 1.8, times: [0, 0.15, 0.8, 1], ease: 'easeOut' }}
          className="room-surface rounded-lg px-4 py-2.5 text-sm font-semibold tabular-nums"
        >
          <span className="text-gold">+{burst.coin} coin</span>
          {burst.areaToken > 0 && <span className="ml-3">+{burst.areaToken} {burst.tokenName}</span>}
        </motion.p>
      )}
    </div>
  )
}
