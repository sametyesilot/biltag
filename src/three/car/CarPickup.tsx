import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import type { Avatar } from '@/types'
import { AvatarModel } from '../Avatar.tsx'
import { DuelWalker } from '../duel/DuelWalker.tsx'
import { SEAT_SPACING } from '../areaSceneUtils.ts'
import { carRide } from './CarRoad.tsx'

/** Yolcu koltuğu (blender/slots/car.json passenger-seat) ve sağ kaldırım. */
const PASSENGER: [number, number, number] = [0.707, 0.578 - 0.48, 0.2295]
const CURB_X = 2.3

/**
 * Araba mekânında düelloya gelen oyuncu: sağ kaldırımda belirir, araba durur,
 * misafir yolcu kapısına yürüyüp biner, araba yeniden yola koyulur.
 */
export function CarPickup({ hostSeat, fromSeat, avatar, seat }: { hostSeat: number; fromSeat: number; avatar?: Avatar; seat: [number, number, number] }) {
  const [seated, setSeated] = useState(false)
  const x0 = hostSeat * SEAT_SPACING
  const path = useMemo(
    () => [new THREE.Vector3(x0 + CURB_X, 0, -2.2), new THREE.Vector3(x0 + CURB_X, 0, 0.2), new THREE.Vector3(x0 + 1.35, 0, 0.25)],
    [x0],
  )

  useEffect(() => {
    carRide.stopped = true
    return () => { carRide.stopped = false }
  }, [])
  useEffect(() => {
    if (!seated) return
    const t = window.setTimeout(() => { carRide.stopped = false }, 600)
    return () => window.clearTimeout(t)
  }, [seated])

  if (seated && avatar) {
    return <AvatarModel avatar={avatar} position={[x0 + PASSENGER[0], PASSENGER[1], PASSENGER[2]]} />
  }
  return (
    <DuelWalker
      fromSeat={fromSeat}
      toSeat={hostSeat}
      avatar={avatar}
      seat={seat}
      customPath={path}
      onArrive={() => window.setTimeout(() => setSeated(true), 1800)}
    />
  )
}
