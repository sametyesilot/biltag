import { useState } from 'react'
import { Box } from 'lucide-react'
import type { ItemDef } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'

export interface ShopItemPreviewProps {
  item: ItemDef
  size: 'card' | 'detail'
  className?: string
}

/**
 * Adapter for item previews in ShopDrawer (T-10).
 * Uses yunusclaude's 256px transparent PNG thumbnails (/models/thumbs/<areaId>/<itemId>.png)
 * and matches sametanti T-07's <ItemPreview size="card" | "detail" /> contract so it can
 * switch to live 3D <ItemPreview /> in one line once sametanti pushes T-07.
 */
export function ShopItemPreview({ item, size, className = '' }: ShopItemPreviewProps) {
  const [imgError, setImgError] = useState(false)
  const rarity = RARITY_META[item.rarity]
  const thumbUrl = `/models/thumbs/${item.areaId}/${item.id}.png`

  const containerHeight = size === 'detail' ? 'h-48 sm:h-56' : 'h-28'

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0b101b]/90 ${containerHeight} ${className}`}
    >
      {/* Subtle rarity studio spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background: `radial-gradient(circle at 50% 60%, ${rarity.color}55 0%, transparent 70%)`,
        }}
      />

      {!imgError ? (
        <img
          src={thumbUrl}
          alt={item.nameTr}
          loading={size === 'detail' ? 'eager' : 'lazy'}
          onError={() => setImgError(true)}
          className={`relative z-10 object-contain transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            size === 'detail'
              ? 'h-40 w-40 sm:h-48 sm:w-48 hover:scale-105'
              : 'h-24 w-24 group-hover:scale-105'
          }`}
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center gap-1.5 text-slate-400">
          <Box className={size === 'detail' ? 'h-10 w-10' : 'h-7 w-7'} strokeWidth={1.5} />
          <span className="text-[10px] font-[var(--font-mono)]">{item.id}</span>
        </div>
      )}

      {size === 'detail' && (
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-full border border-white/12 bg-black/55 px-2.5 py-0.5 text-[10px] text-slate-300 font-[var(--font-mono)]">
          3D Model Hazır
        </span>
      )}
    </div>
  )
}
