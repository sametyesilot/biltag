import { Suspense, useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaDef, AreaId, RoomPlayer } from '@/types'
import { resolveAreaWithMarkers } from './areaContent.ts'
import { getEnvironmentPresetForTime, SEAT_SPACING } from './areaSceneUtils.ts'
import { AreaContent } from './AreaScene.tsx'
import { AvatarModel } from './Avatar.tsx'
import { CameraRig } from './CameraRig.tsx'
import { DuelStageOverlay, useDuelStage } from './duel/DuelStageOverlay.tsx'
import {
  resolveAvatarDuelOutcomeStatus,
  shouldRenderDuelInScene,
} from './duel/duelUtils.ts'
import type { DuelStageState } from './duel/duelUtils.ts'
import { GuestAvatar } from './duel/GuestAvatar.tsx'
import { FpsWatch } from './FpsWatch.tsx'
import { useKidsMode } from './kidsMode.ts'
import { LiteRoomScene } from './lite/LiteRoomScene.tsx'
import { useLiteMode } from './lite/useLiteMode.ts'
import { preloadAreaModels } from './ModelLoader.tsx'
import { computeSeatDetailLevel } from './performanceUtils.ts'
import { buildRoomSeats } from './roomSceneUtils.ts'
import { useCameraMode } from './useCameraMode.ts'

export interface RoomSceneProps {
  areaId?: AreaId
  areaDef?: AreaDef
  seats?: number
  players?: RoomPlayer[]
  activeSeat?: number
  className?: string
  kidsMode?: boolean
  force3D?: boolean
  duel?: DuelStageState
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  onKidsSpeak?: (word: string) => void
  onDoorKnock?: (seatIndex: number) => void
  renderSeatOverlay?: (seatIndex: number, player: RoomPlayer | null) => ReactNode
  controls?: ReactNode
}

export function RoomScene({
  areaId,
  areaDef: explicitAreaDef,
  seats = 5,
  players = [],
  activeSeat = 0,
  className = 'h-full w-full',
  kidsMode: explicitKidsMode,
  force3D = false,
  duel: explicitDuel,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  onItemClick,
  onItemHover,
  onKidsSpeak,
  onDoorKnock,
  renderSeatOverlay,
  controls,
}: RoomSceneProps) {
  const { enabled: liteEnabled } = useLiteMode()
  const { kidsMode: storeKidsMode } = useKidsMode()
  const storeDuel = useDuelStage()
  const duel = explicitDuel ?? storeDuel
  const kidsMode = explicitKidsMode ?? storeKidsMode
  const showDuel = shouldRenderDuelInScene(duel.active, kidsMode)
  const { areaDef, markers } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const seatViews = useMemo(
    () => buildRoomSeats(seats, players),
    [seats, players],
  )
  const envPreset = getEnvironmentPresetForTime(areaDef.timeOfDay)
  const { mode, focusedSeat } = useCameraMode()

  useEffect(() => {
    if (liteEnabled && !force3D) return
    preloadAreaModels(areaDef)
  }, [areaDef, liteEnabled, force3D])

  if (liteEnabled && !force3D) {
    return (
      <LiteRoomScene
        areaId={areaId}
        areaDef={areaDef}
        seats={seats}
        players={players}
        activeSeat={activeSeat}
        kidsMode={kidsMode}
        duel={showDuel ? duel : undefined}
        highlightedItemId={highlightedItemId}
        recentlyPlacedItemId={recentlyPlacedItemId}
        onItemClick={onItemClick}
        onItemHover={onItemHover}
        onKidsSpeak={onKidsSpeak}
        className={className}
      />
    )
  }

  return (
    <div className={className}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: [activeSeat * SEAT_SPACING, 1.8, 3.4],
          fov: 50,
          near: 0.1,
          far: 150,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#0b1120']} />
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[8, 10, 8]}
          intensity={1.3}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-12}
          shadow-camera-right={22}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <Environment preset={envPreset} />

          {seatViews.map(({ seatIndex, position, player, isEmpty }) => {
            const isOwnOrActiveSeat = seatIndex === activeSeat
            const detail = computeSeatDetailLevel(seatIndex, focusedSeat)
            const isHostDuel = showDuel && seatIndex === duel.hostSeat
            const isGuestDuel = showDuel && seatIndex === duel.opponentSeat
            const avatarStatus = isHostDuel
              ? resolveAvatarDuelOutcomeStatus(duel.winner, 'host')
              : isGuestDuel
                ? resolveAvatarDuelOutcomeStatus(duel.winner, 'guest')
                : player?.status

            return (
              <AreaContent
                key={seatIndex}
                areaId={areaId}
                areaDef={areaDef}
                placed={player?.placed ?? {}}
                position={position}
                seatIndex={seatIndex}
                doorOccupied={!isEmpty}
                onDoorKnock={onDoorKnock}
                isOwnSeat={isOwnOrActiveSeat}
                dimmed={isEmpty}
                lowDetail={detail.lowDetail}
                kidsMode={kidsMode}
                highlightedItemId={isOwnOrActiveSeat ? highlightedItemId : null}
                recentlyPlacedItemId={recentlyPlacedItemId}
                onItemClick={isOwnOrActiveSeat ? onItemClick : undefined}
                onItemHover={isOwnOrActiveSeat ? onItemHover : undefined}
                onKidsSpeak={onKidsSpeak}
              >
                {player && (
                  <>
                    <AvatarModel
                      avatar={player.avatar}
                      status={avatarStatus}
                      position={[
                        markers.seat[0],
                        markers.seat[1] - 0.48,
                        markers.seat[2],
                      ]}
                      lowDetail={detail.lowDetail}
                      hideHeadAccessories={isOwnOrActiveSeat && mode === '1P'}
                    />
                    {detail.showLabel && !kidsMode && (
                      <Html
                        position={[0, 2.2, -0.4]}
                        center
                        distanceFactor={8}
                        style={{ pointerEvents: 'none' }}
                      >
                        <div className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-medium text-white shadow ring-1 ring-white/15 whitespace-nowrap">
                          {player.displayName} · ⚡{player.power}
                          {player.status === 'solving' ? ' ✏️' : ''}
                        </div>
                      </Html>
                    )}
                  </>
                )}
                {renderSeatOverlay?.(seatIndex, player)}
              </AreaContent>
            )
          })}

          {showDuel && <DuelStageOverlay duel={duel} />}
          {showDuel && duel.isCrossAreaGuest && (
            <GuestAvatar
              visible={duel.active}
              hostSeat={duel.hostSeat}
              guestName={duel.guestName}
              guestAvatar={duel.guestAvatar}
              winner={duel.winner}
            />
          )}

          <ContactShadows
            position={[((seats - 1) * SEAT_SPACING) / 2, 0.002, 0]}
            opacity={0.38}
            scale={seats * 5}
            frames={2}
            resolution={512}
            blur={2.2}
            far={4}
          />
        </Suspense>

        <FpsWatch />
        {controls ?? (
          <CameraRig ownSeat={activeSeat} totalSeats={seats} markers={markers} />
        )}
      </Canvas>
    </div>
  )
}
