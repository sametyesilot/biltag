import type { AreaDef, AreaId } from '@/types'
import { shouldRenderDuelInScene } from '../duel/duelUtils.ts'
import type { DuelStageState } from '../duel/duelUtils.ts'
import { LiteAreaScene } from './LiteAreaScene.tsx'

export interface LiteDuelViewProps {
  areaId?: AreaId
  areaDef?: AreaDef
  duel: DuelStageState
  hostPlaced?: Record<string, string>
  guestPlaced?: Record<string, string>
  kidsMode?: boolean
  className?: string
}

export function LiteDuelView({
  areaId,
  areaDef,
  duel,
  hostPlaced = {},
  guestPlaced = {},
  kidsMode = false,
  className = 'h-full w-full',
}: LiteDuelViewProps) {
  if (!shouldRenderDuelInScene(duel.active, kidsMode)) {
    return null
  }

  return (
    <div
      className={`flex flex-col justify-center gap-4 bg-slate-950 p-4 pt-20 pb-24 ${className}`}
    >
      {/* Scoreboard Header */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-2xl border border-amber-400/40 bg-slate-900/90 px-5 py-3 shadow-lg">
        <div>
          <p className="text-xs font-semibold text-indigo-300">
            {duel.winner === 'host' ? '🏆 ' : ''}
            {duel.hostName}
          </p>
          <p className="font-mono text-2xl font-bold text-white">{duel.hostScore}</p>
        </div>
        <span className="rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 px-3.5 py-1.5 font-mono text-sm font-black text-slate-950 shadow">
          {duel.winner === 'draw' ? 'BERABERE' : 'VS'}
        </span>
        <div className="text-right">
          <p className="text-xs font-semibold text-pink-300">
            {duel.guestName}
            {duel.winner === 'guest' ? ' 🏆' : ''}
          </p>
          <p className="font-mono text-2xl font-bold text-white">{duel.guestScore}</p>
        </div>
      </div>

      {/* Two Compact 2D Area Thumbnails Side-by-Side */}
      <div className="mx-auto grid w-full max-w-4xl flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-indigo-400/40">
          <div className="bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-indigo-200">
            {duel.hostName}
          </div>
          <LiteAreaScene
            areaId={areaId}
            areaDef={areaDef}
            placed={hostPlaced}
            compact
            className="min-h-[240px] flex-1"
          />
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl border border-pink-400/40">
          <div className="flex items-center justify-between bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-pink-200">
            <span>{duel.guestName}</span>
            {duel.isCrossAreaGuest && (
              <span className="rounded bg-pink-500/25 px-1.5 py-0.5 text-[10px]">
                Misafir
              </span>
            )}
          </div>
          <LiteAreaScene
            areaId={areaId}
            areaDef={areaDef}
            placed={guestPlaced}
            compact
            className="min-h-[240px] flex-1"
          />
        </div>
      </div>
    </div>
  )
}
