import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaId } from '@/types'
import { resolveAreaDef } from '@/three/areaContent'

/** Her bölümün kendi scroll ilerlemesi (0..1) — LandingPage ScrollTrigger ile günceller. */
export interface ScrollPhases {
  story: number // hero → eşyalar → diyalog
  ring: number // mekân turu
  seats: number // 5 kişilik oda
}
export type PhasesRef = MutableRefObject<ScrollPhases>

export const RING_AREAS: AreaId[] = [
  'room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'market', 'gym', 'pizzeria', 'pharmacy',
]

const ROOM_BASE = '/models/areas/room/base.glb'
const DROPS: [string, [number, number, number], [number, number, number], number][] = [
  ['/models/items/room/monitor-27.glb', [-0.35, 0.74, -1.76], [0, 0, 0], 0.18],
  ['/models/items/room/mechanical-keyboard.glb', [-0.35, 0.74, -1.42], [0, 0, 0], 0.22],
  ['/models/items/room/desk-lamp.glb', [-0.96, 0.74, -1.7], [0, 0, 0], 0.26],
  ['/models/items/room/succulent.glb', [0.28, 0.74, -1.68], [0, 0, 0], 0.29],
  ['/models/items/room/gaming-chair.glb', [-0.35, 0, -0.95], [0, Math.PI, 0], 0.32],
  ['/models/items/room/poster.glb', [-0.35, 1.9, -2.0], [0, 0, 0], 0.36],
  ['/models/items/room/monstera.glb', [-1.6, 0, -1.78], [0, 0, 0], 0.39],
  ['/models/items/room/round-rug.glb', [-0.35, 0, -0.2], [0, 0, 0], 0.42],
]

const smooth = (a: number, b: number, t: number) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => scene.clone(true), [scene])
  return <primitive object={clone} />
}

function DroppingItem({ url, pos, rot, start, phases, reduced }: {
  url: string; pos: [number, number, number]; rot: [number, number, number]; start: number; phases: PhasesRef; reduced: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const t = reduced ? 1 : smooth(start, start + 0.08, phases.current.story)
    g.position.set(pos[0], pos[1] + (1 - t) * 2.2, pos[2])
    g.scale.setScalar(Math.max(0.001, t))
    g.rotation.set(rot[0], rot[1] + (1 - t) * 1.4, rot[2])
  })
  return <group ref={ref}><Model url={url} /></group>
}

function FilledRoom() {
  return (
    <group>
      <Model url={ROOM_BASE} />
      {DROPS.map(([url, pos, rot]) => (
        <group key={url} position={pos} rotation={rot}><Model url={url} /></group>
      ))}
    </group>
  )
}

/** Mekân turundaki her alan: boş kabuk + her slota içerikten bir sıradan eşya. */
function AreaDiorama({ areaId }: { areaId: AreaId }) {
  const placements = useMemo(() => {
    const def = resolveAreaDef(areaId)
    const used = new Set<string>()
    return def.slots.flatMap((slot) => {
      const item = def.items.find((it) => !used.has(it.id) && slot.accepts.includes(it.category) && (it.tier ?? 1) <= 2)
      if (!item) return []
      used.add(item.id)
      return [{ key: slot.id, url: item.model, pos: slot.position, rot: slot.rotation ?? [0, 0, 0] }]
    }).slice(0, 8)
  }, [areaId])
  return (
    <group>
      <Model url={`/models/areas/${areaId}/base.glb`} />
      {placements.map((p) => (
        <Suspense key={p.key} fallback={null}>
          <group position={p.pos} rotation={p.rot as [number, number, number]}><Model url={p.url} /></group>
        </Suspense>
      ))}
    </group>
  )
}

const RING_R = 9
const STEP = (Math.PI * 2) / RING_AREAS.length

/** Dönen mekân halkası: scroll halkayı çevirir, öndeki mekân kameraya döner. */
function AreaRing({ phases, reduced }: { phases: PhasesRef; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const r = phases.current.ring
    g.visible = r > 0.001 && r < 0.999
    const target = -r * STEP * (RING_AREAS.length - 1)
    g.rotation.y = reduced ? target : THREE.MathUtils.damp(g.rotation.y, target, 6, dt)
    const enter = smooth(0, 0.05, r) * (1 - smooth(0.95, 1, r))
    g.scale.setScalar(Math.max(0.001, 0.5 * enter))
    g.children.forEach((child, i) => {
      // Öndeki diorama tam boy, diğerleri küçülür.
      const ang = i * STEP + g.rotation.y
      const front = (Math.cos(ang) + 1) / 2
      child.scale.setScalar(0.55 + 0.45 * front ** 3)
    })
  })
  return (
    <group ref={ref} position={[0, 0, -RING_R * 0.5]}>
      {RING_AREAS.map((id, i) => (
        <group key={id} position={[Math.sin(i * STEP) * RING_R, 0, Math.cos(i * STEP) * RING_R]} rotation={[0, i * STEP - Math.PI / 4, 0]}>
          <Suspense fallback={null}><AreaDiorama areaId={id} /></Suspense>
        </group>
      ))}
    </group>
  )
}

/** Hikâye odası + son bölümde yanlara açılan 4 komşu masa. */
function StoryRoom({ phases, reduced }: { phases: PhasesRef; reduced: boolean }) {
  const root = useRef<THREE.Group>(null)
  const neighbours = useRef<THREE.Group>(null)
  useFrame(() => {
    const { ring, seats } = phases.current
    if (root.current) root.current.visible = ring < 0.001 || seats > 0.001
    const t = reduced ? 1 : smooth(0, 0.6, seats)
    const n = neighbours.current
    if (!n) return
    n.visible = t > 0.01
    n.children.forEach((child, i) => {
      const seat = i < 2 ? i - 2 : i - 1
      child.position.x = seat * 4.6 * t
      child.scale.setScalar(Math.max(0.001, t))
    })
  })
  return (
    <group ref={root}>
      <Model url={ROOM_BASE} />
      {DROPS.map(([url, pos, rot, start]) => (
        <DroppingItem key={url} url={url} pos={pos} rot={rot} start={start} phases={phases} reduced={reduced} />
      ))}
      <group ref={neighbours}>
        {[0, 1, 2, 3].map((i) => <group key={i}><FilledRoom /></group>)}
      </group>
    </group>
  )
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// Hikâye kamerası: oda ekranın sağ yarısında kalır, metin sola nefes alır.
const STORY: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, V(4.4, 3.0, 4.4), V(-1.4, 0.8, -1.0)],
  [0.45, V(2.4, 2.0, 2.4), V(-1.1, 0.9, -1.5)],
  [0.8, V(0.9, 1.35, 0.9), V(-0.9, 0.95, -1.8)],
  [1, V(0.9, 1.35, 0.9), V(-0.9, 0.95, -1.8)],
]
const RING_CAM = { pos: V(0, 3.2, 10.5), look: V(0, 1.6, 0) }
const SEATS_CAM = { pos: V(0, 9, 15), look: V(0, 2.6, -1.2) }

function CameraRig({ phases }: { phases: PhasesRef }) {
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const cur = useMemo(() => V(-1.4, 0.8, -1.0), [])
  useFrame(({ camera, pointer }, dt) => {
    const { story, ring, seats } = phases.current
    if (seats > 0.001) {
      const t = smooth(0, 0.7, seats)
      pos.lerpVectors(STORY[2][1], SEATS_CAM.pos, t)
      look.lerpVectors(STORY[2][2], SEATS_CAM.look, t)
    } else if (ring > 0.001) {
      pos.copy(RING_CAM.pos)
      look.copy(RING_CAM.look)
    } else {
      let i = 0
      while (i < STORY.length - 2 && story > STORY[i + 1][0]) i++
      const t = smooth(STORY[i][0], STORY[i + 1][0], story)
      pos.lerpVectors(STORY[i][1], STORY[i + 1][1], t)
      look.lerpVectors(STORY[i][2], STORY[i + 1][2], t)
    }
    pos.x += pointer.x * 0.2
    pos.y += pointer.y * 0.1
    const k = 1 - Math.exp(-dt * 5)
    camera.position.lerp(pos, k)
    cur.lerp(look, k)
    camera.lookAt(cur)
  })
  return null
}

export function LandingScene({ phases, reduced }: { phases: PhasesRef; reduced: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [4.4, 3, 4.4], fov: 36 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, alpha: true }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 3]} intensity={1.4} castShadow />
      <Suspense fallback={null}>
        <Environment preset="apartment" />
        <StoryRoom phases={phases} reduced={reduced} />
        <ContactShadows position={[0, 0.001, -1]} opacity={0.4} scale={30} blur={2.4} far={4} />
      </Suspense>
      <Suspense fallback={null}>
        <AreaRing phases={phases} reduced={reduced} />
      </Suspense>
      <CameraRig phases={phases} />
    </Canvas>
  )
}

useGLTF.preload(ROOM_BASE)
DROPS.forEach(([url]) => useGLTF.preload(url))
