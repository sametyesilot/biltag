import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { reportFrameFps } from './lite/liteStore.ts'

export function FpsWatch() {
  const framesRef = useRef(0)
  const elapsedRef = useRef(0)

  useFrame((_, delta) => {
    framesRef.current += 1
    elapsedRef.current += delta
    if (elapsedRef.current >= 2) {
      const fps = framesRef.current / elapsedRef.current
      framesRef.current = 0
      elapsedRef.current = 0
      reportFrameFps(fps)
    }
  })

  return null
}
