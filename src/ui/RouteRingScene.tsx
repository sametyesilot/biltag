import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { AreaId } from '@/types'
import { AreaRing, RING_AREAS } from '@/three/AreaRing'
import { SafeEnvironment } from '@/three/SafeEnvironment'

const N = RING_AREAS.length

function Rig({ target, index, sky, reduced }: { sky: string; target: MutableRefObject<number>; index: MutableRefObject<number>; reduced: boolean }) {
  const fog = useMemo(() => new THREE.Color(sky).multiplyScalar(0.8), [sky])
  useFrame(({ camera, pointer, size, scene }, dt) => {
    scene.fog?.color.lerp(fog, 0.06)
    // Dar ekranda yazı altta çok yer kaplar: kamera uzaklaşır, halka yukarı çıkar.
    const narrow = size.width < size.height
    const d = Math.min(dt, 0.05)
    index.current = reduced ? Math.round(target.current) : THREE.MathUtils.damp(index.current, target.current, 5, d)
    const k = reduced ? 1 : 1 - Math.exp(-d * 4)
    camera.position.x += ((reduced ? 0 : pointer.x * 0.2) - camera.position.x) * k
    camera.position.y += ((narrow ? 3 : 2.9) + (reduced ? 0 : pointer.y * 0.1) - camera.position.y) * k
    camera.position.z = narrow ? 11 : 8.4
    camera.lookAt(0, narrow ? -0.3 : 0.45, 0)
  })
  return null
}

/** "Günün Rotası"ndaki dönen halka: ana sayfadakiyle aynı mekânlar, ışık ve kamera. */
export default function RouteRingScene({ target, sky, active, reduced, onSelect }: {
  target: MutableRefObject<number>
  /** Öndeki mekânın saatindeki gökyüzü: uzaktaki odalar bu renge karışır. */
  sky: string
  active: boolean
  reduced: boolean
  onSelect: (id: AreaId) => void
}) {
  const index = useRef(target.current)
  const [first] = useState(() => Math.round(target.current))
  // Önce öndeki üç mekân gelir, diğerleri onlar ekrana oturduktan sonra yüklenir.
  const [reach, setReach] = useState(1)
  useEffect(() => {
    const timer = window.setInterval(() => setReach((r) => Math.min(N, r + 1)), 700)
    return () => window.clearInterval(timer)
  }, [])
  const isLoaded = (i: number) => {
    const d = (((i - first) % N) + N) % N
    return Math.min(d, N - d) <= reach
  }
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 3, 9], fov: 40 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, alpha: true }}
      style={{ touchAction: 'pan-y' }}
      aria-hidden
    >
      <fog attach="fog" args={['#0b0a14', 9, 34]} />
      <hemisphereLight args={['#c9c3ff', '#1b1626', 0.35]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 3]} intensity={1.4} />
      <Suspense fallback={null}>
        <SafeEnvironment preset="apartment" />
      </Suspense>
      <AreaRing read={() => ({ index: index.current, presence: 1 })} onSelect={onSelect} isLoaded={isLoaded} />
      <Rig sky={sky} target={target} index={index} reduced={reduced} />
    </Canvas>
  )
}
