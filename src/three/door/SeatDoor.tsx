import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { SafeModel, useModelAvailable } from '../ModelLoader.tsx'
import {
  computeDoorSwingAngle,
  getDoorSnapshot,
  subscribeDoors,
  triggerDoorEntry,
  triggerKnock,
} from './doorUtils.ts'

const DOOR_MODEL_PRIMARY = '/models/door/door.glb'
const DOOR_MODEL_ALT = '/models/door.glb'

export function useDoorState(seatIndex: number) {
  return useSyncExternalStore(
    subscribeDoors,
    () => getDoorSnapshot(seatIndex),
    () => getDoorSnapshot(seatIndex),
  )
}

export interface SeatDoorProps {
  seatIndex: number
  position?: [number, number, number]
  isOwnSeat?: boolean
  occupied?: boolean
  dimmed?: boolean
  showSign?: boolean
  onKnock?: (seatIndex: number) => void
}

export function SeatDoor({
  seatIndex,
  position = [-1.52, 0, 1.38],
  isOwnSeat = false,
  occupied = true,
  dimmed = false,
  showSign = true,
  onKnock,
}: SeatDoorProps) {
  const doorState = useDoorState(seatIndex)
  const [hovered, setHovered] = useState(false)
  const leafRef = useRef<THREE.Group>(null)
  const targetAngleRef = useRef(0)

  const primaryAvailable = useModelAvailable(DOOR_MODEL_PRIMARY)
  const altAvailable = useModelAvailable(!primaryAvailable ? DOOR_MODEL_ALT : undefined)
  const doorModelUrl = primaryAvailable
    ? DOOR_MODEL_PRIMARY
    : altAvailable
      ? DOOR_MODEL_ALT
      : undefined

  // Open own door automatically on area entry
  useEffect(() => {
    if (isOwnSeat) {
      triggerDoorEntry(seatIndex)
    }
  }, [isOwnSeat, seatIndex])

  useEffect(() => {
    targetAngleRef.current = computeDoorSwingAngle(doorState.status, 1)
  }, [doorState.status])

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame(({ clock }, delta) => {
    if (!leafRef.current) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let target = targetAngleRef.current
    if (doorState.status === 'knocking' && !prefersReducedMotion) {
      target += Math.sin(clock.getElapsedTime() * 32) * 0.055
    }
    if (prefersReducedMotion) {
      leafRef.current.rotation.y = target
    } else {
      leafRef.current.rotation.y = THREE.MathUtils.lerp(
        leafRef.current.rotation.y,
        target,
        Math.min(1, delta * 9),
      )
    }
  })

  const opacity = dimmed ? 0.35 : 1

  const proceduralDoor = (
    <group>
      {/* Door Frame */}
      <mesh position={[-0.44, 1.05, 0]} castShadow>
        <boxGeometry args={[0.07, 2.1, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.6} transparent={dimmed} opacity={opacity} />
      </mesh>
      <mesh position={[0.44, 1.05, 0]} castShadow>
        <boxGeometry args={[0.07, 2.1, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.6} transparent={dimmed} opacity={opacity} />
      </mesh>
      <mesh position={[0, 2.08, 0]} castShadow>
        <boxGeometry args={[0.95, 0.08, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.6} transparent={dimmed} opacity={opacity} />
      </mesh>

      {/* Hinged Door Leaf */}
      <group ref={leafRef} position={[-0.4, 0, 0]}>
        <mesh position={[0.4, 1.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 2.02, 0.05]} />
          <meshStandardMaterial
            color={doorState.status === 'knocking' ? '#b45309' : '#78350f'}
            roughness={0.55}
            transparent={dimmed}
            opacity={opacity}
          />
        </mesh>
        {/* Brass Handle */}
        <mesh position={[0.7, 0.96, 0.045]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )

  return (
    <group
      position={position}
      onClick={(e) => {
        if (isOwnSeat || !occupied) return
        e.stopPropagation()
        triggerKnock(seatIndex)
        onKnock?.(seatIndex)
      }}
      onPointerOver={(e) => {
        if (isOwnSeat || !occupied) return
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={(e) => {
        if (isOwnSeat || !occupied) return
        e.stopPropagation()
        setHovered(false)
      }}
    >
      {doorModelUrl ? (
        <SafeModel
          url={doorModelUrl}
          dimmed={dimmed}
          fallback={proceduralDoor}
        />
      ) : (
        proceduralDoor
      )}

      {showSign && !dimmed && (hovered || doorState.status === 'knocking') && (
        <Html position={[0, 2.3, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="rounded-full border border-amber-400/50 bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 shadow whitespace-nowrap">
            {doorState.status === 'knocking'
              ? '🚪 Tak tak! Kapı çalınıyor...'
              : isOwnSeat
                ? '🚪 Giriş'
                : '🚪 Kapıyı Çal'}
          </div>
        </Html>
      )}
    </group>
  )
}
