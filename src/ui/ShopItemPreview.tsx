import { useState } from 'react'
import { Box } from 'lucide-react'
import type { ItemDef } from '@/types'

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
  const thumbUrl = `/models/thumbs/${item.areaId}/${item.id}.png`

  const detail = size === 'detail'

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden rounded-lg bg-white/8 transition-colors group-hover:bg-white/15 ${
        detail ? 'h-44' : 'h-28'
      } ${className}`}
    >
      {!imgError ? (
        <img
          src={thumbUrl}
          alt=""
          loading={detail ? 'eager' : 'lazy'}
          onError={() => setImgError(true)}
          className={`object-contain transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            detail ? 'h-40 w-40' : 'h-24 w-24 group-hover:scale-105'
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
