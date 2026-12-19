import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import type { AreaDef, AreaId, Avatar } from '@/types'
import { resolveAreaWithMarkers } from '../areaContent.ts'
import type { DuelAvatarStatus } from '../duel/duelUtils.ts'
import {
  getRarityAccentColor,
  resolvePlacedItems,
} from '../areaSceneUtils.ts'
import {
  getItemThumbUrl,
  getLiteBackdropGradient,
  projectSlotTo2D,
} from './liteUtils.ts'

export interface LiteAreaSceneProps {
  areaId?: AreaId
  areaDef?: AreaDef
  placed?: Record<string, string>
  dimmed?: boolean
  kidsMode?: boolean
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  avatar?: Avatar
  avatarStatus?: DuelAvatarStatus
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  onKidsSpeak?: (word: string) => void
  className?: string
  compact?: boolean
}

export function LiteAreaScene({
  areaId,
  areaDef: explicitAreaDef,
  placed = {},
  dimmed = false,
  kidsMode = false,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  avatar,
  avatarStatus = 'idle',
  onItemClick,
  onItemHover,
  onKidsSpeak,
  className = 'h-full w-full',
  compact = false,
}: LiteAreaSceneProps) {
  const { areaDef } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const resolvedItems = useMemo(
    () => resolvePlacedItems(areaDef, placed),
    [areaDef, placed],
  )
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [bouncingId, setBouncingId] = useState<string | null>(null)
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})

  const gradient = getLiteBackdropGradient(areaDef.timeOfDay)

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-b ${gradient} select-none ${dimmed ? 'opacity-45' : ''} ${className}`}
    >
      {/* 2D Room Stage Backdrop (Back Wall + Window + Floor + Desk) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[64%] border-b border-white/10 bg-slate-900/35"
      >
        <div className="mx-auto mt-6 h-24 w-40 rounded-lg border border-white/15 bg-sky-400/10 shadow-inner" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-b from-slate-800/80 to-slate-950"
      />
      {/* Desk / Table Silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[58%] h-14 w-[58%] -translate-x-1/2 rounded-xl border border-amber-200/20 bg-amber-900/45 shadow-lg"
      />

      {/* Empty area prompt */}
      {resolvedItems.length === 0 && !compact && !kidsMode && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-1.5 text-xs text-slate-300">
            {areaDef.name} — Boş Alan (2D Hafif Mod)
          </span>
        </div>
      )}

      {/* Placed Item PNG Thumbnails */}
      {resolvedItems.map(({ slot, item, position }) => {
        const coords = projectSlotTo2D(position)
        const accent = getRarityAccentColor(item.rarity)
        const isHighlighted =
          highlightedItemId === item.id || recentlyPlacedItemId === item.id
        const isHovered = hoveredId === item.id
        const isBouncing = bouncingId === item.id
        const thumbUrl = getItemThumbUrl(areaDef.id, item.id)
        const broken = Boolean(brokenImages[item.id])

        const scaleSize = compact
          ? coords.sizePx * 0.56
          : kidsMode
            ? coords.sizePx * 1.25
            : coords.sizePx

        return (
          <motion.button
            key={slot.id}
            type="button"
            aria-label={item.nameEn}
            onClick={() => {
              if (kidsMode) {
                setBouncingId(item.id)
                window.setTimeout(() => setBouncingId((cur) => (cur === item.id ? null : cur)), 520)
                onKidsSpeak?.(item.nameEn)
              }
              onItemClick?.(item.id)
            }}
            onMouseEnter={() => {
              setHoveredId(item.id)
              onItemHover?.(item.id)
            }}
            onMouseLeave={() => {
              setHoveredId(null)
              onItemHover?.(null)
            }}
            animate={
              isBouncing
                ? { y: [0, -20, 0], scale: [1, 1.2, 1] }
                : isHighlighted
                  ? { scale: [1, 1.12, 1] }
                  : { scale: isHovered ? 1.08 : 1 }
            }
            transition={{ duration: 0.35, ease: 'easeOut' }}
            style={{
              left: `${coords.leftPct}%`,
              top: `${coords.topPct}%`,
              zIndex: isHovered ? 35 : coords.zIndex,
              width: `${scaleSize}px`,
              height: `${scaleSize}px`,
            }}
            className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-2xl transition-shadow cursor-pointer ${
              kidsMode ? 'p-3' : 'p-1.5'
            } ${
              isHighlighted || isHovered
                ? 'ring-2 ring-amber-300 bg-slate-900/65 shadow-xl'
                : 'hover:bg-slate-900/45'
            }`}
          >
            {!broken ? (
              <img
                src={thumbUrl}
                alt={item.nameEn}
                loading="lazy"
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                }
                className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
              />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl border text-xs font-bold text-white"
                style={{
                  borderColor: accent,
                  backgroundColor: 'rgba(15, 23, 42, 0.8)',
                }}
              >
                {item.nameEn.slice(0, 3).toUpperCase()}
              </div>
            )}

            {!kidsMode && !compact && isHovered && (
              <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-lg bg-slate-950/90 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20 whitespace-nowrap shadow-lg">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                {item.nameEn}
              </span>
            )}
          </motion.button>
        )
      })}

      {/* Avatar status pill in 2D */}
      {avatar && !kidsMode && !compact && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/85 px-3 py-1 text-xs text-slate-200 shadow">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span>{avatarStatus === 'solving' ? 'Görev çözüyor...' : 'Hazır'}</span>
        </div>
      )}
    </div>
  )
}
