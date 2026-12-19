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
        <div className="flex items-center gap-4 whitespace-nowrap rounded-xl bg-[#1d1730] px-4 py-2 text-sm text-white">
          <p className="text-right">
            <span className="block font-medium">{duel.hostName}</span>
            <span className="text-base font-semibold tabular-nums">{duel.hostScore}</span>
          </p>
          <span className="text-white/70">
            {duel.winner === 'draw' ? 'Berabere' : duel.winner ? 'Bitti' : 'VS'}
          </span>
          <p>
            <span className="block font-medium">{duel.guestName}</span>
            <span className="text-base font-semibold tabular-nums">{duel.guestScore}</span>
          </p>
        </div>
      </Html>
    </group>
  )
}
