import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaDef, AreaId, Avatar } from '@/types'
import { resolveAreaWithMarkers } from './areaContent.ts'
import {
  getEnvironmentPresetForTime,
  resolveHiddenBaseNodes,
  resolvePlacedItems,
} from './areaSceneUtils.ts'
import { detectNewlyPlacedSlots } from './itemInteractionUtils.ts'
import {
  BaseAreaPlaceholder,
  preloadAreaModels,
  SafeModel,
} from './ModelLoader.tsx'
import { CarRoad, useCarBob } from './car/CarRoad.tsx'
import { carTints, useCarStyle } from '../ui/carStyle.ts'

const CAR_STATIC_NODES = ['shell', 'facade', 'street_lamp']
import { InteractiveItem } from './ItemInteractive.tsx'
import { AvatarModel } from './Avatar.tsx'
import { CameraRig } from './CameraRig.tsx'
import { SeatDoor } from './door/SeatDoor.tsx'
import { useKidsMode } from './kidsMode.ts'
import { SafeEnvironment } from './SafeEnvironment.tsx'
import { MentorCharacter } from './MentorCharacter.tsx'
import { useCameraMode } from './useCameraMode.ts'

export interface AreaContentProps {
  areaId?: AreaId
  areaDef?: AreaDef
  placed?: Record<string, string>
  position?: [number, number, number]
  isOwnSeat?: boolean
  dimmed?: boolean
  lowDetail?: boolean
  kidsMode?: boolean
  seatIndex?: number
  showDoor?: boolean
  doorOccupied?: boolean
  onDoorKnock?: (seatIndex: number) => void
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  avatar?: Avatar
  avatarStatus?: 'idle' | 'solving'
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  onKidsSpeak?: (word: string) => void
  children?: ReactNode
}

export function AreaContent({
  areaId,
  areaDef: explicitAreaDef,
  placed = {},
  position = [0, 0, 0],
  isOwnSeat = true,
  dimmed = false,
  lowDetail = false,
  kidsMode: explicitKidsMode,
  seatIndex = 0,
  showDoor = false, // ön köşedeki turuncu kapı kaldırıldı; komşu geçişi yan duvar kapılarıyla (SideDoor)
  doorOccupied = true,
  onDoorKnock,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  avatar,
  avatarStatus = 'idle',
  onItemClick,
  onItemHover,
  onKidsSpeak,
  children,
}: AreaContentProps) {
  const { areaDef, markers } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const { mode } = useCameraMode()
  const { kidsMode: storeKidsMode } = useKidsMode()
  const kidsMode = explicitKidsMode ?? storeKidsMode
  const hideHeadIn1P = isOwnSeat && mode === '1P'

  const resolvedItems = useMemo(
    () => resolvePlacedItems(areaDef, placed),
    [areaDef, placed],
  )

  const isCar = areaDef.id === 'car'
  const hiddenBaseNodes = useMemo(
    () => [...resolveHiddenBaseNodes(areaDef.slots, placed), ...(isCar ? CAR_STATIC_NODES : [])],
    [areaDef.slots, placed, isCar],
  )
  const carStyle = useCarStyle()
  const carBody = useRef<THREE.Group>(null)
  useCarBob(carBody, isCar && !dimmed)

  const prevPlacedRef = useRef<Record<string, string>>(placed)
  const [recentSlots, setRecentSlots] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const added = detectNewlyPlacedSlots(prevPlacedRef.current, placed)
    prevPlacedRef.current = placed
    if (added.length === 0) return

    const nextFlags: Record<string, boolean> = {}
    for (const slotId of added) {
      nextFlags[slotId] = true
    }
    setRecentSlots((prev) => ({ ...prev, ...nextFlags }))
    const timer = window.setTimeout(() => {
      setRecentSlots((prev) => {
        const copy = { ...prev }
        for (const slotId of added) delete copy[slotId]
        return copy
      })
    }, 800)
    return () => window.clearTimeout(timer)
  }, [placed])

  return (
    <group position={position}>
      {isCar && <CarRoad scenery={isOwnSeat && !lowDetail} moving={!dimmed} />}
      <group ref={carBody}>
      <SafeModel
        tints={isCar && isOwnSeat ? carTints(carStyle) : undefined}
        url={areaDef.baseModel}
        castShadow={!lowDetail}
        receiveShadow={!lowDetail}
        dimmed={dimmed}
        hiddenNodes={hiddenBaseNodes}
        fallback={<BaseAreaPlaceholder dimmed={dimmed} />}
      />
      </group>

      {resolvedItems.map(({ slot, item, fallbackModel, position: slotPos, rotation }) => {
        const isHighlighted =
          highlightedItemId === item.id || recentlyPlacedItemId === item.id
        const justPlaced =
          Boolean(recentSlots[slot.id]) || recentlyPlacedItemId === item.id

        return (
          <InteractiveItem
            key={slot.id}
            item={item}
            fallbackModel={fallbackModel}
            position={slotPos}
            rotation={rotation}
            isOwnSeat={isOwnSeat}
            dimmed={dimmed}
            lowDetail={lowDetail}
            kidsMode={kidsMode}
            highlighted={isHighlighted}
            justPlaced={justPlaced}
            onItemClick={onItemClick}
            onItemHover={onItemHover}
            onKidsSpeak={onKidsSpeak}
          />
        )
      })}

      {avatar && !hideHeadIn1P && (
        <AvatarModel
          avatar={avatar}
          status={avatarStatus}
          position={[markers.seat[0], markers.seat[1] - 0.48, markers.seat[2]]}
          dimmed={dimmed}
          lowDetail={lowDetail}
          hideHeadAccessories={hideHeadIn1P}
        />
      )}

      {isOwnSeat && !dimmed && !lowDetail && (
        <MentorCharacter kidsMode={kidsMode} dimmed={dimmed} />
      )}

      {showDoor && !lowDetail && (
        <SeatDoor
          seatIndex={seatIndex}
          isOwnSeat={isOwnSeat}
          occupied={doorOccupied}
          dimmed={dimmed}
          showSign={!kidsMode}
          onKnock={onDoorKnock}
        />
      )}

      {children}
    </group>
  )
}

export interface AreaSceneProps extends AreaContentProps {
  className?: string
  showShadows?: boolean
  controls?: ReactNode
}

export function AreaScene({
  areaId,
  areaDef: explicitAreaDef,
  placed = {},
  className = 'h-full w-full',
  showShadows = true,
  controls,
  children,
  ...rest
}: AreaSceneProps) {
  const { areaDef, markers } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const envPreset = getEnvironmentPresetForTime(areaDef.timeOfDay)

  useEffect(() => {
    preloadAreaModels(areaDef)
  }, [areaDef])

  const placedAccessibilityItems = useMemo(
    () => resolvePlacedItems(areaDef, placed),
    [areaDef, placed],
  )

  return (
    <div
      className={`relative ${className}`}
      role="region"
      aria-label={`${areaDef.name} 3D etkileşimli öğrenme sahnesi`}
    >
      {/* Klavye erişilebilirliği: Tab ile odaklanınca görünen eşya ve kapı kontrolleri */}
      <div
        role="toolbar"
        aria-label="3D sahne klavye kontrolleri"
        className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-16 focus-within:left-4 focus-within:z-50 focus-within:flex focus-within:max-w-sm focus-within:flex-wrap focus-within:gap-1.5 focus-within:rounded-xl focus-within:border focus-within:border-amber-400/50 focus-within:bg-slate-950/95 focus-within:p-2.5 focus-within:shadow-xl"
      >
        {placedAccessibilityItems.map(({ item }) => (
          <button
            key={item.id}
            type="button"
            onFocus={() => rest.onItemHover?.(item.id)}
            onBlur={() => rest.onItemHover?.(null)}
            onClick={() => rest.onItemClick?.(item.id)}
            className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {item.nameEn}
          </button>
        ))}
        {rest.showDoor === true && (
          <button
            type="button"
            onClick={() => rest.onDoorKnock?.(rest.seatIndex ?? 0)}
            className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Kapı ({rest.seatIndex ?? 0})
          </button>
        )}
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.5, 2.6], fov: 50, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#0f172a']} />
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <SafeEnvironment preset={envPreset} />
          <AreaContent
            areaId={areaId}
            areaDef={areaDef}
            placed={placed}
            {...rest}
          >
            {children}
          </AreaContent>
          {showShadows && (
            <ContactShadows
              position={[0, 0.002, 0]}
              opacity={0.42}
              scale={10}
              blur={2}
              far={4}
            />
          )}
        </Suspense>

        {controls ?? <CameraRig ownSeat={0} totalSeats={1} markers={markers} />}
      </Canvas>
    </div>
  )
}
