import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import type { AreaMarkers } from './areaSceneUtils.ts'
import {
  clampHeadAngles,
  computeCameraPose,
  getLastStepTimeMs,
  setSeatBounds,
  stepSeat,
} from './cameraStore.ts'
import { useCameraMode } from './useCameraMode.ts'

export interface CameraRigProps {
  ownSeat?: number
  totalSeats?: number
  markers?: AreaMarkers
}

export function CameraRig({
  ownSeat = 0,
  totalSeats = 5,
  markers,
}: CameraRigProps) {
  const { camera, gl } = useThree()
  const { mode, focusedSeat, duelSeats } = useCameraMode()

  const lookTargetRef = useRef(new THREE.Vector3(0, 0.9, -0.2))
  const headAnglesRef = useRef({ yaw: 0, pitch: 0 })
  const draggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    setSeatBounds(ownSeat, totalSeats)
  }, [ownSeat, totalSeats])

  // Reset 1P head turn when switching modes or seats
  useEffect(() => {
    headAnglesRef.current = { yaw: 0, pitch: 0 }
    const pose = computeCameraPose(mode, focusedSeat, 0, 0, undefined, markers)
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const duration = prefersReducedMotion ? 0 : 0.55

    const tweenPos = gsap.to(camera.position, {
      x: pose.position[0],
      y: pose.position[1],
      z: pose.position[2],
      duration,
      ease: 'power3.out',
      overwrite: 'auto',
    })
    const tweenTarget = gsap.to(lookTargetRef.current, {
      x: pose.target[0],
      y: pose.target[1],
      z: pose.target[2],
      duration,
      ease: 'power3.out',
      overwrite: 'auto',
    })

    return () => {
      tweenPos.kill()
      tweenTarget.kill()
    }
  }, [camera, mode, focusedSeat, duelSeats, markers])

  // 1P limited head rotation (±60°) on pointer drag without moving position
  useEffect(() => {
    if (mode !== '1P') return
    const dom = gl.domElement

    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }

      const next = clampHeadAngles(
        headAnglesRef.current.yaw - dx * 0.0045,
        headAnglesRef.current.pitch - dy * 0.0035,
      )
      headAnglesRef.current = next
      const pose = computeCameraPose(
        '1P',
        focusedSeat,
        next.yaw,
        next.pitch,
        undefined,
        markers,
      )
      lookTargetRef.current.set(pose.target[0], pose.target[1], pose.target[2])
    }
    const onPointerUp = () => {
      draggingRef.current = false
    }

    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [gl, mode, focusedSeat, markers])

  // Room mode keyboard ArrowLeft / ArrowRight seat sliding
  useEffect(() => {
    if (mode !== 'room') return

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (performance.now() - getLastStepTimeMs() >= 20) {
          stepSeat(-1)
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (performance.now() - getLastStepTimeMs() >= 20) {
          stepSeat(1)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode])

  useFrame(() => {
    camera.lookAt(lookTargetRef.current)
  })

  return null
}
