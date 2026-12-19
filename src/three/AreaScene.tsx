import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment } from '@react-three/drei'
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
import { InteractiveItem } from './ItemInteractive.tsx'
import { AvatarModel } from './Avatar.tsx'
import { CameraRig } from './CameraRig.tsx'

export interface AreaContentProps {
  areaId?: AreaId
  areaDef?: AreaDef
  placed?: Record<string, string>
  position?: [number, number, number]
  isOwnSeat?: boolean
  dimmed?: boolean
  lowDetail?: boolean
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  avatar?: Avatar
  avatarStatus?: 'idle' | 'solving'
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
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
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  avatar,
  avatarStatus = 'idle',
  onItemClick,
  onItemHover,
  children,
}: AreaContentProps) {
  const { areaDef, markers } = useMemo(
    () => resolveAreaWithMarkers(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )

  const resolvedItems = useMemo(
    () => resolvePlacedItems(areaDef, placed),
    [areaDef, placed],
  )

  const hiddenBaseNodes = useMemo(
    () => resolveHiddenBaseNodes(areaDef.slots, placed),
    [areaDef.slots, placed],
  )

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
      <SafeModel
        url={areaDef.baseModel}
        castShadow={!lowDetail}
        receiveShadow={!lowDetail}
        dimmed={dimmed}
        hiddenNodes={hiddenBaseNodes}
        fallback={<BaseAreaPlaceholder dimmed={dimmed} />}
      />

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
            highlighted={isHighlighted}
            justPlaced={justPlaced}
            onItemClick={onItemClick}
            onItemHover={onItemHover}
          />
        )
      })}

      {avatar && (
        <AvatarModel
          avatar={avatar}
          status={avatarStatus}
          position={[markers.seat[0], markers.seat[1] - 0.48, markers.seat[2]]}
          dimmed={dimmed}
          lowDetail={lowDetail}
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

  return (
    <div className={className}>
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
          <Environment preset={envPreset} />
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
