import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

/** Scroll ilerlemesi 0..1 — LandingPage GSAP ScrollTrigger ile günceller. */
export type ProgressRef = MutableRefObject<number>

const BASE = '/models/areas/room/base.glb'

// Eşyalar sırayla masaya iner: [model, slot konumu, rotasyon, inişin başladığı ilerleme]
const DROPS: [string, [number, number, number], [number, number, number], number][] = [
  ['/models/items/room/monitor-27.glb', [-0.35, 0.74, -1.76], [0, 0, 0], 0.14],
  ['/models/items/room/mechanical-keyboard.glb', [-0.35, 0.74, -1.42], [0, 0, 0], 0.17],
  ['/models/items/room/desk-lamp.glb', [-0.96, 0.74, -1.7], [0, 0, 0], 0.2],
  ['/models/items/room/succulent.glb', [0.28, 0.74, -1.68], [0, 0, 0], 0.22],
  ['/models/items/room/gaming-chair.glb', [-0.35, 0, -0.95], [0, Math.PI, 0], 0.25],
  ['/models/items/room/poster.glb', [-0.35, 1.9, -2.0], [0, 0, 0], 0.28],
  ['/models/items/room/monstera.glb', [-1.6, 0, -1.78], [0, 0, 0], 0.3],
  ['/models/items/room/round-rug.glb', [-0.35, 0, -0.2], [0, 0, 0], 0.32],
]

const SEATS = 5
const SEAT_GAP = 4.6

const smooth = (a: number, b: number, t: number) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => scene.clone(true), [scene])
  return <primitive object={clone} />
}

function DroppingItem({
  url, pos, rot, start, progress, reduced,
}: {
  url: string; pos: [number, number, number]; rot: [number, number, number]
  start: number; progress: ProgressRef; reduced: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const t = reduced ? 1 : smooth(start, start + 0.06, progress.current)
    g.position.set(pos[0], pos[1] + (1 - t) * 2.2, pos[2])
    g.scale.setScalar(Math.max(0.001, t))
    g.rotation.set(rot[0], rot[1] + (1 - t) * 1.4, rot[2])
  })
  return (
    <group ref={ref}>
      <Model url={url} />
    </group>
  )
}

function Room({ progress, reduced, filled }: { progress: ProgressRef; reduced: boolean; filled: boolean }) {
  return (
    <group>
      <Model url={BASE} />
      {DROPS.map(([url, pos, rot, start]) =>
        filled ? (
          <group key={url} position={pos} rotation={rot}>
            <Model url={url} />
          </group>
        ) : (
          <DroppingItem key={url} url={url} pos={pos} rot={rot} start={start} progress={progress} reduced={reduced} />
        ),
      )}
    </group>
  )
}

/** Komşu masalar: son bölümde yanlara açılır. */
function Neighbours({ progress, reduced }: { progress: ProgressRef; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (!ref.current) return
    const t = reduced ? 1 : smooth(0.72, 0.86, progress.current)
    ref.current.visible = t > 0.01
    ref.current.children.forEach((child, i) => {
      const side = i - Math.floor(SEATS / 2)
      const seat = side >= 0 ? side + 1 : side
      child.position.x = seat * SEAT_GAP * t
      child.scale.setScalar(Math.max(0.001, t))
    })
  })
  return (
    <group ref={ref}>
      {Array.from({ length: SEATS - 1 }, (_, i) => (
        <group key={i}>
          <Room progress={progress} reduced filled />
        </group>
      ))}
    </group>
  )
}

// Kamera durakları: [ilerleme, konum, bakış noktası]
const SHOTS: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, new THREE.Vector3(2.6, 2.1, 2.6), new THREE.Vector3(-0.3, 0.8, -1.2)],
  [0.34, new THREE.Vector3(1.3, 1.5, 1.4), new THREE.Vector3(-0.35, 0.9, -1.6)],
  [0.55, new THREE.Vector3(-0.35, 1.25, 0.35), new THREE.Vector3(-0.35, 0.95, -1.8)],
  [0.7, new THREE.Vector3(2.2, 2.4, 3.2), new THREE.Vector3(-0.3, 0.8, -1.2)],
  [0.9, new THREE.Vector3(0, 7.5, 13), new THREE.Vector3(0, 0.6, -1.2)],
  [1, new THREE.Vector3(0, 7.8, 13.5), new THREE.Vector3(0, 0.6, -1.2)],
]

function CameraRig({ progress }: { progress: ProgressRef }) {
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const curLook = useMemo(() => new THREE.Vector3(-0.3, 0.8, -1.2), [])
  useFrame(({ camera, pointer }, dt) => {
    const p = progress.current
    let i = 0
    while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++
    const [p0, a, la] = SHOTS[i]
    const [p1, b, lb] = SHOTS[i + 1]
    const t = smooth(p0, p1, p)
    pos.lerpVectors(a, b, t)
    look.lerpVectors(la, lb, t)
    // Hafif fare paralaksı — sahne canlı hissettirsin.
    pos.x += pointer.x * 0.15
    pos.y += pointer.y * 0.08
    const k = 1 - Math.exp(-dt * 6)
    camera.position.lerp(pos, k)
    curLook.lerp(look, k)
    camera.lookAt(curLook)
  })
  return null
}

export function LandingScene({ progress, reduced }: { progress: ProgressRef; reduced: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [2.6, 2.1, 2.6], fov: 38 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, alpha: true }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 2]} intensity={1.4} castShadow />
      <Suspense fallback={null}>
        <Environment preset="apartment" />
        <Room progress={progress} reduced={reduced} filled={false} />
        <Neighbours progress={progress} reduced={reduced} />
        <ContactShadows position={[0, 0.001, -1]} opacity={0.45} scale={30} blur={2.4} far={4} />
      </Suspense>
      <CameraRig progress={progress} />
    </Canvas>
  )
}

useGLTF.preload(BASE)
DROPS.forEach(([url]) => useGLTF.preload(url))
