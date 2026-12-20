import { useEffect, useMemo, useRef, useState } from 'react'
import { isSmartboard } from './cameraStore.ts'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { ItemDef } from '@/types'
import { getRarityAccentColor } from './areaSceneUtils.ts'
import {
  computeItemEffectState,
  shouldEnableItemInteraction,
} from './itemInteractionUtils.ts'
import { getKidsSpeechMap, speakEnglishWord } from './kidsMode.ts'
import {
  computeKidsBounceOffset,
  resolveKidsSpeechText,
  shouldShowItemTextLabel,
} from './kidsModeUtils.ts'
import { ItemPlaceholder, SafeModel } from './ModelLoader.tsx'
import { useCameraMode } from './useCameraMode.ts'

export interface InteractiveItemProps {
  item: ItemDef
  fallbackModel?: string
  position: [number, number, number]
  rotation: [number, number, number]
  isOwnSeat?: boolean
  dimmed?: boolean
  lowDetail?: boolean
  kidsMode?: boolean
  highlighted?: boolean
  justPlaced?: boolean
  onItemClick?: (itemId: string) => void
  onItemHover?: (itemId: string | null) => void
  onKidsSpeak?: (word: string) => void
}

const POP_DURATION_SEC = 0.72
const BOUNCE_DURATION_SEC = 0.52

export function InteractiveItem({
  item,
  fallbackModel,
  position,
  rotation,
  isOwnSeat = true,
  dimmed = false,
  lowDetail = false,
  kidsMode = false,
  highlighted = false,
  justPlaced = false,
  onItemClick,
  onItemHover,
  onKidsSpeak,
}: InteractiveItemProps) {
  const { mode } = useCameraMode()
  // Laptop her görünümde tıklanır: üstünde çalışmak için kamerayı ona yaklaştırır.
  const interactive =
    shouldEnableItemInteraction(mode, isOwnSeat) || (isOwnSeat && item.id.includes('laptop') && mode !== 'laptop') || (isOwnSeat && isSmartboard(item.id) && mode !== 'board')

  const [hovered, setHovered] = useState(false)
  const [popping, setPopping] = useState(false)
  const groupRef = useRef<THREE.Group>(null)
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const popElapsedRef = useRef(0)
  const isPoppingRef = useRef(false)
  const bounceElapsedRef = useRef(0)
  const isBouncingRef = useRef(false)
  const speechMap = useMemo(() => getKidsSpeechMap(), [])

  useEffect(() => {
    if (!interactive && hovered) {
      setHovered(false)
      onItemHover?.(null)
    }
  }, [interactive, hovered, onItemHover])

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useEffect(() => {
    if (!justPlaced) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return
    popElapsedRef.current = 0
    isPoppingRef.current = true
    setPopping(true)
  }, [justPlaced, item.id])

  useFrame((_, delta) => {
    if (isBouncingRef.current && groupRef.current) {
      bounceElapsedRef.current += delta
      const p = bounceElapsedRef.current / BOUNCE_DURATION_SEC
      if (p >= 1) {
        isBouncingRef.current = false
        groupRef.current.position.set(position[0], position[1], position[2])
        groupRef.current.scale.setScalar(1)
      } else {
        const { yOffset, scale } = computeKidsBounceOffset(p)
        groupRef.current.position.set(position[0], position[1] + yOffset, position[2])
        groupRef.current.scale.setScalar(scale)
      }
    }

    if (!isPoppingRef.current) return
    popElapsedRef.current += delta
    const p = popElapsedRef.current / POP_DURATION_SEC
    if (p >= 1) {
      isPoppingRef.current = false
      setPopping(false)
      if (groupRef.current) {
        groupRef.current.scale.setScalar(1)
      }
      if (ringMatRef.current) {
        ringMatRef.current.opacity = 0
      }
      return
    }
    const effect = computeItemEffectState(hovered, highlighted, p)
    if (groupRef.current) {
      groupRef.current.scale.setScalar(effect.scale)
    }
    if (ringMatRef.current) {
      ringMatRef.current.opacity = effect.glowOpacity
    }
  })

  const effect = computeItemEffectState(hovered, highlighted, null)
  const accent = getRarityAccentColor(item.rarity)
  const showRing = popping || effect.glowOpacity > 0
  const showTextLabel = shouldShowItemTextLabel(effect.showLabel, kidsMode)

  const handleActivate = () => {
    if (!interactive) return
    if (kidsMode) {
      const spoken = resolveKidsSpeechText(item.id, item.nameEn, speechMap)
      if (onKidsSpeak) onKidsSpeak(spoken)
      else speakEnglishWord(spoken)
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!prefersReducedMotion) {
        bounceElapsedRef.current = 0
        isBouncingRef.current = true
      }
    }
    onItemClick?.(item.id)
  }

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={popping ? undefined : effect.scale}
      onClick={(e) => {
        if (!interactive) return
        if (!onItemClick && !kidsMode) return
        e.stopPropagation()
        handleActivate()
      }}
      onPointerOver={(e) => {
        if (!interactive) return
        e.stopPropagation()
        setHovered(true)
        onItemHover?.(item.id)
      }}
      onPointerOut={(e) => {
        if (!interactive) return
        e.stopPropagation()
        setHovered(false)
        onItemHover?.(null)
      }}
    >
      <SafeModel
        url={item.model}
        fallbackUrl={fallbackModel}
        castShadow={!lowDetail}
        receiveShadow={!lowDetail}
        dimmed={dimmed}
        fallback={
          <ItemPlaceholder
            rarity={item.rarity}
            category={item.category}
            highlighted={hovered || highlighted || popping}
            dimmed={dimmed}
          />
        }
      />

      {/* Enlarged touch/click hit area in Kids Mode */}
      {kidsMode && interactive && (
        <mesh position={[0, 0.2, 0]}>
          <sphereGeometry args={[0.52, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {showRing && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.34, 24]} />
          <meshBasicMaterial
            ref={ringMatRef}
            color={popping ? '#fde047' : accent}
            transparent
            opacity={popping ? 0.85 : effect.glowOpacity}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {showTextLabel && (
        <Html
          position={[0, position[1] > 2 ? -0.28 : 0.42, 0]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/90 px-2.5 py-1 text-xs font-semibold text-white shadow-lg ring-1 ring-white/20 whitespace-nowrap">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <span>{item.nameEn}</span>
          </div>
        </Html>
      )}
    </group>
  )
}
