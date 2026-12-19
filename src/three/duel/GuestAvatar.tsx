import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { Avatar } from '@/types'
import { AvatarModel } from '../Avatar.tsx'
import { SEAT_SPACING } from '../areaSceneUtils.ts'
import { acceptDoorKnock } from '../door/doorUtils.ts'
import { firstName } from '@/ui/room/seat'
import { resolveAvatarDuelOutcomeStatus } from './duelUtils.ts'

export interface GuestAvatarProps {
  visible: boolean
  hostSeat: number
  guestName: string
  guestAvatar?: Avatar
  winner?: 'host' | 'guest' | 'draw' | null
}

export function GuestAvatar({
  visible,
  hostSeat,
  guestName,
  guestAvatar,
  winner = null,
}: GuestAvatarProps) {
  const [mounted, setMounted] = useState(visible)
  const groupRef = useRef<THREE.Group>(null)

  const hostX = hostSeat * SEAT_SPACING
  const insideX = hostX - 1.05
  const outsideX = hostX - 1.9

  useEffect(() => {
    if (visible) {
      setMounted(true)
      acceptDoorKnock(hostSeat)
      return
    }
    if (!mounted) return
    acceptDoorKnock(hostSeat)
    const timer = window.setTimeout(() => setMounted(false), 750)
    return () => window.clearTimeout(timer)
  }, [visible, mounted, hostSeat])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    const targetX = visible ? insideX : outsideX
    const targetZ = visible ? 1.15 : 2.15
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      groupRef.current.position.x = targetX
      groupRef.current.position.z = targetZ
      return
    }
    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX,
      Math.min(1, delta * 5),
    )
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetZ,
      Math.min(1, delta * 5),
    )
  })

  if (!mounted) return null

  const status = resolveAvatarDuelOutcomeStatus(winner, 'guest')

  return (
    <group ref={groupRef} position={[outsideX, 0, 2.15]} rotation={[0, -0.45, 0]}>
      <AvatarModel
        avatar={guestAvatar}
        status={status}
        position={[0, 0, 0]}
      />
      <Html position={[0, 1.85, 0]} center style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-lg bg-[#1d1730] px-2.5 py-1 text-sm font-medium text-white">
          {firstName(guestName)}, misafir
        </div>
      </Html>
    </group>
  )
}
