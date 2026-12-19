import { Suspense, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaDef, AreaId } from '@/types'
import { resolveAreaDef } from './areaContent.ts'
import {
  getEnvironmentPresetForTime,
  resolvePlacedItems,
} from './areaSceneUtils.ts'
import {
  BaseAreaPlaceholder,
  ItemPlaceholder,
  SafeModel,
} from './ModelLoader.tsx'
import { CameraRig } from './CameraRig.tsx'

export interface AreaContentProps {
  areaId?: AreaId
  areaDef?: AreaDef
  placed?: Record<string, string>
  position?: [number, number, number]
  dimmed?: boolean
  lowDetail?: boolean
  highlightedItemId?: string | null
  recentlyPlacedItemId?: string | null
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  children?: ReactNode
}

export function AreaContent({
  areaId,
  areaDef: explicitAreaDef,
  placed = {},
  position = [0, 0, 0],
  dimmed = false,
  lowDetail = false,
  highlightedItemId = null,
  recentlyPlacedItemId = null,
  onItemClick,
  onItemHover,
  children,
}: AreaContentProps) {
  const areaDef = useMemo(
    () => resolveAreaDef(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )

  const resolvedItems = useMemo(
    () => resolvePlacedItems(areaDef, placed),
    [areaDef, placed],
  )

  return (
    <group position={position}>
      <SafeModel
        url={areaDef.baseModel}
        castShadow={!lowDetail}
        receiveShadow={!lowDetail}
        dimmed={dimmed}
        fallback={<BaseAreaPlaceholder dimmed={dimmed} />}
      />

      {resolvedItems.map(({ slot, item, position: slotPos, rotation }) => {
        const isHighlighted =
          highlightedItemId === item.id || recentlyPlacedItemId === item.id

        return (
          <group
            key={slot.id}
            position={slotPos}
            rotation={rotation}
            onClick={(e) => {
              if (!onItemClick) return
              e.stopPropagation()
              onItemClick(item.id)
            }}
            onPointerOver={(e) => {
              if (!onItemHover) return
              e.stopPropagation()
              onItemHover(item.id)
            }}
            onPointerOut={(e) => {
              if (!onItemHover) return
              e.stopPropagation()
              onItemHover(null)
            }}
          >
            <SafeModel
              url={item.model}
              castShadow={!lowDetail}
              receiveShadow={!lowDetail}
              dimmed={dimmed}
              fallback={
                <ItemPlaceholder
                  rarity={item.rarity}
                  category={item.category}
                  highlighted={isHighlighted}
                  dimmed={dimmed}
                />
              }
            />
          </group>
        )
      })}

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
  const areaDef = useMemo(
    () => resolveAreaDef(areaId, explicitAreaDef),
    [areaId, explicitAreaDef],
  )
  const envPreset = getEnvironmentPresetForTime(areaDef.timeOfDay)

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

        {controls ?? <CameraRig ownSeat={0} totalSeats={1} />}
      </Canvas>
    </div>
  )
}
