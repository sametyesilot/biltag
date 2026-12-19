import { useSyncExternalStore } from 'react'
import { Html } from '@react-three/drei'
import { SEAT_SPACING } from '../areaSceneUtils.ts'
import {
  clearDuelStage,
  getDuelStageSnapshot,
  setDuelStage,
  subscribeDuelStage,
} from './duelUtils.ts'
import type { DuelStageState } from './duelUtils.ts'

export function useDuelStage() {
  const snapshot = useSyncExternalStore(
    subscribeDuelStage,
    getDuelStageSnapshot,
    getDuelStageSnapshot,
  )
  return {
    ...snapshot,
    setDuelStage,
    clearDuelStage,
  }
}

export function DuelStageOverlay({ duel }: { duel: DuelStageState }) {
  if (!duel.active) return null

  const hostX = duel.hostSeat * SEAT_SPACING
  const guestX =
    typeof duel.opponentSeat === 'number'
      ? duel.opponentSeat * SEAT_SPACING
      : hostX - 0.9
  const midX = (hostX + guestX) / 2

  return (
    <group>
      {/* Dramatic VS Spotlights */}
      <spotLight
        position={[hostX, 4.2, 1.8]}
        angle={0.48}
        penumbra={0.65}
        intensity={45}
        color="#818cf8"
        distance={9}
      />
      <spotLight
        position={[guestX, 4.2, 1.8]}
        angle={0.48}
        penumbra={0.65}
        intensity={45}
        color="#f472b6"
        distance={9}
      />

      {/* Floating VS + Live Score Banner */}
      <Html position={[midX, 2.55, 0.2]} center style={{ pointerEvents: 'none' }}>
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-slate-950/90 px-4 py-2 text-xs text-white shadow-2xl backdrop-blur-md whitespace-nowrap">
          <div className="text-right">
            <p className="font-semibold text-indigo-200">
              {duel.winner === 'host' ? '🏆 ' : ''}
              {duel.hostName}
            </p>
            <p className="font-mono text-base font-bold text-white">{duel.hostScore}</p>
          </div>
          <span className="rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 px-2.5 py-1 font-mono text-xs font-black tracking-wider text-slate-950 shadow">
            {duel.winner === 'draw' ? 'BERABERE' : 'VS'}
          </span>
          <div className="text-left">
            <p className="font-semibold text-pink-200">
              {duel.guestName}
              {duel.winner === 'guest' ? ' 🏆' : ''}
            </p>
            <p className="font-mono text-base font-bold text-white">{duel.guestScore}</p>
          </div>
        </div>
      </Html>
    </group>
  )
}
