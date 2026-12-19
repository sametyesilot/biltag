import { useState } from 'react'
import type { CSSProperties } from 'react'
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

  const detail = size === 'detail'

  return (
    <div
      className={`item-stage relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 ${
        detail ? 'h-44 sm:h-56' : 'h-28'
      } ${className}`}
      style={{ '--stage': rarity.color } as CSSProperties}
    >
      {!imgError ? (
        <img
          src={thumbUrl}
          alt=""
          loading={detail ? 'eager' : 'lazy'}
          onError={() => setImgError(true)}
          className={`object-contain transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            detail ? 'h-40 w-40 sm:h-52 sm:w-52' : 'h-24 w-24 group-hover:scale-105'
          }`}
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-slate-200">
          <Box className={detail ? 'h-10 w-10' : 'h-7 w-7'} strokeWidth={1.5} aria-hidden="true" />
          <span className="text-xs">Görsel yüklenemedi</span>
        </div>
      )}
    </div>
  )
}
