import { Suspense, useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaDef, AreaId, RoomPlayer } from '@/types'
import { resolveAreaWithMarkers } from './areaContent.ts'
import { resolvePlacedItems } from './areaSceneUtils.ts'
import { getEnvironmentPresetForTime, SEAT_SPACING } from './areaSceneUtils.ts'
import { BoardAvatar, BoardRoom } from './BoardAvatar.tsx'
import { boardScreen, focusSeat, LAPTOP_SCREEN } from './cameraStore.ts'
import { AreaContent } from './AreaScene.tsx'
import { AvatarModel } from './Avatar.tsx'
import { CameraRig } from './CameraRig.tsx'
import { DuelStageOverlay, useDuelStage } from './duel/DuelStageOverlay.tsx'
import { DuelWalker } from './duel/DuelWalker.tsx'
import { SideDoor } from './door/SideDoor.tsx'
import { CarPickup } from './car/CarPickup.tsx'
import {
  resolveAvatarDuelOutcomeStatus,
  shouldRenderDuelInScene,
} from './duel/duelUtils.ts'
import type { DuelStageState } from './duel/duelUtils.ts'
import { GuestAvatar } from './duel/GuestAvatar.tsx'
import { useKidsMode } from './kidsMode.ts'
import { SafeEnvironment } from './SafeEnvironment.tsx'
import { preloadAreaModels } from './ModelLoader.tsx'
import { computeSeatDetailLevel } from './performanceUtils.ts'
import { buildRoomSeats } from './roomSceneUtils.ts'
import { useCameraMode } from './useCameraMode.ts'
import { useDuelGuests } from '@/multiplayer'
import { firstName } from '@/ui/room/seat'
import { triggerDoorEntry } from './door/doorUtils.ts'

const STATUS_DOT: Record<RoomPlayer['status'], string> = { idle: '#7ddc9a', solving: '#ffd27a', duel: '#ff9bb0' }

export interface RoomSceneProps {
  areaId?: AreaId
  areaDef?: AreaDef
  seats?: number
  /** Live players also carry `uid`, and `duelHost` while they duel as a guest. */
  players?: (RoomPlayer & { uid?: string; duelHost?: string })[]
  activeSeat?: number
  className?: string
  kidsMode?: boolean
  duel?: DuelStageState
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  onItemClick?: (itemId: string) => void
  /** Masadaki laptopun ekranına çizilen etkileşimli arayüz. */
  laptopScreen?: ReactNode
  /** Akıllı tahtanın ekranı; tahtanın üstünde gösterilir. */
  /** Akıllı tahta sohbeti açık: Mia tahtanın önünde durur. */
  boardOpen?: boolean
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
  duel: explicitDuel,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  onItemClick,
  laptopScreen,
  boardOpen,
  onItemHover,
  onKidsSpeak,
  onDoorKnock,
  renderSeatOverlay,
  controls,
}: RoomSceneProps) {
  const { kidsMode: storeKidsMode } = useKidsMode()
  const storeDuel = useDuelStage()
  const duel = explicitDuel ?? storeDuel
  const kidsMode = explicitKidsMode ?? storeKidsMode
  const showDuel = shouldRenderDuelInScene(duel.active, kidsMode)
  // Aynı odadaki rakip düello başlayınca kalkıp kapılardan geçerek ev sahibinin odasına yürür.
  const guestWalking =
    showDuel && !duel.isCrossAreaGuest && duel.opponentSeat !== undefined && duel.opponentSeat !== duel.hostSeat
  // Duels of the others in this room. Our own is drawn from the duel stage.
  const visitors = useDuelGuests()
  const watched = kidsMode
    ? []
    : players.flatMap((guest) => {
        if (guest.status !== 'duel' || !guest.duelHost || guest.seat === activeSeat) return []
        const host = players.find((p) => p.uid === guest.duelHost)
        const visitor = host ? undefined : visitors.find((v) => v.uid === guest.duelHost)
        return host?.seat === activeSeat || (!host && !visitor) ? [] : [{ guest, host, visitor }]
      })
  const away = new Set(watched.filter((w) => w.host).map((w) => w.guest.seat as number))
  if (guestWalking) away.add(duel.opponentSeat!)

  // The door opens for someone who has just arrived, not for those already here.
  const known = useRef<Set<string> | null>(null)
  useEffect(() => {
    const here = new Set(players.flatMap((p) => p.uid ?? []))
    if (!here.size) return
    if (known.current) {
      for (const p of players) if (p.uid && !known.current.has(p.uid)) triggerDoorEntry(p.seat)
    }
    known.current = here
  }, [players])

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
    preloadAreaModels(areaDef)
  }, [areaDef])

  const activePlacedItems = useMemo(() => {
    const activePlayer = seatViews.find((s) => s.seatIndex === activeSeat)?.player
    return resolvePlacedItems(areaDef, activePlayer?.placed ?? {})
  }, [areaDef, seatViews, activeSeat])

  return (
    <div
      className={`relative ${className}`}
      role="region"
      aria-label={`${areaDef.name} ${seats} koltuklu 3D oda sahnesi`}
    >
      {/* Klavye erişilebilirliği: koltuklar, kapılar ve aktif koltuk eşyaları */}
      <div
        role="toolbar"
        aria-label="3D oda klavye kontrolleri"
        className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-16 focus-within:left-4 focus-within:z-50 focus-within:flex focus-within:max-w-md focus-within:flex-wrap focus-within:gap-1.5 focus-within:rounded-xl focus-within:border focus-within:border-amber-400/50 focus-within:bg-slate-950/95 focus-within:p-2.5 focus-within:shadow-xl"
      >
        {seatViews.map(({ seatIndex, player, isEmpty }) => (
          <div key={seatIndex} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => focusSeat(seatIndex)}
              className="rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Koltuk {seatIndex + 1}
              {player ? ` (${player.displayName})` : ' (Boş)'}
            </button>
            {!isEmpty && seatIndex !== activeSeat && (
              <button
                type="button"
                onClick={() => onDoorKnock?.(seatIndex)}
                className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Düelloya çağır
              </button>
            )}
          </div>
        ))}
        {activePlacedItems.map(({ item }) => (
          <button
            key={item.id}
            type="button"
            onFocus={() => onItemHover?.(item.id)}
            onBlur={() => onItemHover?.(null)}
            onClick={() => onItemClick?.(item.id)}
            className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-xs font-medium text-sky-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {item.nameEn}
          </button>
        ))}
      </div>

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
        {areaId === 'car' && <fog attach="fog" args={['#0b1120', 16, 50]} />}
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
          <SafeEnvironment preset={envPreset} />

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
                    {/* 1. şahısta kendi avatarını çizme: kameranın içinde kalan yüz (burun) ekranın altında görünüyordu. */}
                    {!(isOwnOrActiveSeat && (mode === '1P' || mode === 'laptop')) && !away.has(seatIndex) && <AvatarModel
                      avatar={player.avatar}
                      status={avatarStatus}
                      position={[
                        markers.seat[0],
                        markers.seat[1] - 0.48,
                        markers.seat[2],
                      ]}
                      lowDetail={detail.lowDetail}
                      hideHeadAccessories={isOwnOrActiveSeat && mode === '1P'}
                    />}
                    {detail.showLabel && !kidsMode && (
                      <Html
                        position={[0, 2.2, -0.4]}
                        center
                        style={{ pointerEvents: 'none' }}
                      >
                        <div className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-2 py-0.5 text-sm font-medium text-white">
                          <span className="size-2 rounded-full" style={{ backgroundColor: STATUS_DOT[player.status] }} />
                          {firstName(player.displayName)}
                        </div>
                      </Html>
                    )}
                  </>
                )}
                {renderSeatOverlay?.(seatIndex, player)}
                {/* Sol duvar soldaki komşuyla ortak: ilk oda hariç her odada komşuya açılan kapı */}
                {seatIndex > 0 && !detail.lowDetail && areaId !== 'car' && (() => {
                  // Bu kapı (seatIndex-1) ile seatIndex arasında. Kendi odanın kapısıysa karşı taraftaki komşuyu çalarsın.
                  const target = activeSeat === seatIndex ? seatIndex - 1 : activeSeat === seatIndex - 1 ? seatIndex : null
                  const neighbour = target === null ? null : seatViews.find((v) => v.seatIndex === target)?.player
                  return (
                    <SideDoor
                      dimmed={isEmpty}
                      onKnock={neighbour && onDoorKnock && !kidsMode ? () => onDoorKnock(target!) : undefined}
                    />
                  )
                })()}
              </AreaContent>
            )
          })}

          {showDuel && <DuelStageOverlay duel={duel} />}
          {guestWalking && areaId === 'car' && (
            <CarPickup
              key={`car-${duel.hostSeat}-${duel.opponentSeat}`}
              hostSeat={duel.hostSeat}
              fromSeat={duel.opponentSeat!}
              avatar={seatViews.find((v) => v.seatIndex === duel.opponentSeat)?.player?.avatar ?? duel.guestAvatar}
              seat={markers.seat as [number, number, number]}
            />
          )}
          {guestWalking && areaId !== 'car' && (
            <DuelWalker
              key={`${duel.hostSeat}-${duel.opponentSeat}`}
              fromSeat={duel.opponentSeat!}
              toSeat={duel.hostSeat}
              avatar={seatViews.find((v) => v.seatIndex === duel.opponentSeat)?.player?.avatar ?? duel.guestAvatar}
              seat={markers.seat as [number, number, number]}
            />
          )}
          {watched.map(({ guest, host, visitor }) =>
            host ? (
              <DuelWalker
                key={guest.uid}
                fromSeat={guest.seat}
                toSeat={host.seat}
                avatar={guest.avatar}
                seat={markers.seat as [number, number, number]}
              />
            ) : (
              <GuestAvatar
                key={guest.uid}
                visible
                hostSeat={guest.seat}
                guestName={visitor!.displayName}
                guestAvatar={visitor!.avatar}
              />
            ),
          )}
          {duel.isCrossAreaGuest && !kidsMode && (
            <GuestAvatar
              visible={showDuel}
              hostSeat={duel.hostSeat}
              guestName={duel.guestName}
              guestAvatar={duel.guestAvatar}
              winner={duel.winner}
            />
          )}

          {boardOpen &&
            (() => {
              const b = boardScreen()
              return (
                <group position={[activeSeat * SEAT_SPACING + b.center[0], b.center[1], b.center[2]]}>
                  <group position={[0, -b.height / 2, 0.04]}>
                    <Suspense fallback={null}>
                      <BoardAvatar height={b.height * 0.96} />
                      <BoardRoom width={b.width} height={b.height} />
                    </Suspense>
                  </group>
                </group>
              )
            })()}

          {laptopScreen && (
            <group
              position={[activeSeat * SEAT_SPACING + LAPTOP_SCREEN.center[0], LAPTOP_SCREEN.center[1], LAPTOP_SCREEN.center[2]]}
              rotation={[LAPTOP_SCREEN.tilt, 0, 0]}
            >
              {/* 1 css px = distanceFactor/400 m; 640 px = ekran genişliği */}
              <Html transform distanceFactor={(LAPTOP_SCREEN.width / 640) * 400} zIndexRange={[40, 0]}>
                <div style={{ width: 640, height: 410 }}>{laptopScreen}</div>
              </Html>
            </group>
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

        {controls ?? (
          <CameraRig ownSeat={activeSeat} totalSeats={seats} markers={markers} />
        )}
      </Canvas>
    </div>
  )
}
