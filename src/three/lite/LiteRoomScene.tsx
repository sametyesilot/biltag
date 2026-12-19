import { useMemo } from 'react'
import type { AreaDef, AreaId, RoomPlayer } from '@/types'
import { resolveAreaWithMarkers } from '../areaContent.ts'
import { buildRoomSeats } from '../roomSceneUtils.ts'
import { useCameraMode } from '../useCameraMode.ts'
import { LiteAreaScene } from './LiteAreaScene.tsx'

export interface LiteRoomSceneProps {
  areaId?: AreaId
  areaDef?: AreaDef
  seats?: number
  players?: RoomPlayer[]
  activeSeat?: number
  kidsMode?: boolean
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  onKidsSpeak?: (word: string) => void
  className?: string
}

export function LiteRoomScene({
  areaId,
  areaDef: explicitAreaDef,
  seats = 5,
  players = [],
  activeSeat = 0,
  kidsMode = false,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  onItemClick,
  onItemHover,
  onKidsSpeak,
  className = 'h-full w-full',
}: LiteRoomSceneProps) {
  const { areaDef } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const seatViews = useMemo(
    () => buildRoomSeats(seats, players),
    [seats, players],
  )
  const { mode, focusedSeat, focusSeat } = useCameraMode()

  if (mode !== 'room') {
    const activePlayer =
      seatViews[activeSeat]?.player ?? seatViews[0]?.player ?? null

    return (
      <div className={`relative ${className}`}>
        <LiteAreaScene
          areaId={areaId}
          areaDef={areaDef}
          placed={activePlayer?.placed ?? {}}
          avatar={mode === '3P' ? activePlayer?.avatar : undefined}
          avatarStatus={activePlayer?.status ?? 'idle'}
          kidsMode={kidsMode}
          highlightedItemId={highlightedItemId}
          recentlyPlacedItemId={recentlyPlacedItemId}
          onItemClick={onItemClick}
          onItemHover={onItemHover}
          onKidsSpeak={onKidsSpeak}
        />
      </div>
    )
  }

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 bg-slate-950 p-3 pt-20 pb-24 ${className}`}
    >
      {seatViews.map(({ seatIndex, player, isEmpty }) => {
        const isFocused = seatIndex === focusedSeat
        const isOwn = seatIndex === activeSeat
        return (
          <div
            key={seatIndex}
            role="button"
            tabIndex={0}
            onClick={() => focusSeat(seatIndex)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                focusSeat(seatIndex)
              }
            }}
            className={`relative flex flex-col overflow-hidden rounded-2xl border transition ${
              isFocused
                ? 'border-indigo-400 ring-2 ring-indigo-400/50'
                : 'border-white/10 hover:border-white/25'
            } ${isEmpty ? 'opacity-50' : ''}`}
          >
            <div className="flex items-center justify-between bg-slate-900/90 px-3 py-1.5 text-xs">
              <span className="font-semibold text-white truncate">
                {player ? player.displayName : `Koltuk ${seatIndex + 1}`}
              </span>
              {player && (
                <span className="text-emerald-300 font-mono">
                  ⚡{player.power}
                </span>
              )}
            </div>
            <div className="relative flex-1 min-h-[220px]">
              <LiteAreaScene
                areaId={areaId}
                areaDef={areaDef}
                placed={player?.placed ?? {}}
                dimmed={isEmpty}
                kidsMode={kidsMode}
                compact
                highlightedItemId={isOwn ? highlightedItemId : null}
                recentlyPlacedItemId={recentlyPlacedItemId}
                onItemClick={isOwn ? onItemClick : undefined}
                onItemHover={isOwn ? onItemHover : undefined}
                onKidsSpeak={onKidsSpeak}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
