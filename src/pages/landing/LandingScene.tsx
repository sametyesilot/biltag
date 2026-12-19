import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaId } from '@/types'
import { resolveAreaDef } from '@/three/areaContent'

/** Sayfanın sahneye verdiği hedef değerler; sahne bunlara her karede yumuşakça yaklaşır. */
export interface ScrollPhases {
  story: number // 0..1 hero → eşyalar → diyalog
  ring: number // 0..1 mekân bölümünün ekrandan geçişi
  seats: number // 0..1 5 kişilik oda
  ringIndex: number // öndeki mekân (sağ/sol ile değişir)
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
/** Mekân bölümünün görünürlüğü: girerken artar, çıkarken azalır. */
export const ringPresence = (r: number) => smooth(0.12, 0.38, r) * (1 - smooth(0.62, 0.88, r))

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => scene.clone(true), [scene])
  return <primitive object={clone} />
}

/** Scroll değerlerini her karede yumuşatır; tüm geçişler buradan beslenir. */
function PhaseSmoother({ target, out, reduced }: { target: PhasesRef; out: PhasesRef; reduced: boolean }) {
  useFrame((_, dt) => {
    const t = target.current, o = out.current
    if (reduced) { Object.assign(o, t); return }
    const d = Math.min(dt, 0.05)
    o.story = THREE.MathUtils.damp(o.story, t.story, 5, d)
    o.ring = THREE.MathUtils.damp(o.ring, t.ring, 5, d)
    o.seats = THREE.MathUtils.damp(o.seats, t.seats, 5, d)
    o.ringIndex = THREE.MathUtils.damp(o.ringIndex, t.ringIndex, 4, d)
  })
  return null
}

function DroppingItem({ url, pos, rot, start, phases }: {
  url: string; pos: [number, number, number]; rot: [number, number, number]; start: number; phases: PhasesRef
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const t = smooth(start, start + 0.1, phases.current.story)
    g.position.set(pos[0], pos[1] + (1 - t) * 1.6, pos[2])
    g.scale.setScalar(Math.max(0.001, t))
    g.rotation.set(rot[0], rot[1] + (1 - t) * 1.2, rot[2])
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

const SEAT_GAP = 5.4 // oda genişliğinden büyük: komşu odalar asla iç içe girmez
const NEIGHBOUR_SEATS = [-2, -1, 1, 2]

/** Hikâye odası: mekân bölümünde küçülüp çekilir; sonda komşu odalar kendi yerlerinde belirir. */
function StoryRoom({ phases }: { phases: PhasesRef }) {
  const root = useRef<THREE.Group>(null)
  const neighbours = useRef<THREE.Group>(null)
  useFrame(() => {
    const { ring, seats } = phases.current
    const away = ringPresence(ring)
    const g = root.current
    if (g) {
      g.scale.setScalar(Math.max(0.001, 1 - away))
      g.position.y = -away * 1.5
      g.visible = away < 0.995
    }
    const n = neighbours.current
    if (!n) return
    n.visible = seats > 0.02
    n.children.forEach((child, i) => {
      // İçten dışa sırayla, yerinde büyüyerek ve aşağıdan yükselerek gelir.
      const order = Math.abs(NEIGHBOUR_SEATS[i]) - 1
      const t = smooth(0.15 + order * 0.15, 0.45 + order * 0.15, seats)
      child.position.set(NEIGHBOUR_SEATS[i] * SEAT_GAP, (1 - t) * -1.2, 0)
      child.scale.setScalar(Math.max(0.001, t))
    })
  })
  return (
    <group ref={root}>
      <Model url={ROOM_BASE} />
      {DROPS.map(([url, pos, rot, start]) => (
        <DroppingItem key={url} url={url} pos={pos} rot={rot} start={start} phases={phases} />
      ))}
      <group ref={neighbours}>
        {NEIGHBOUR_SEATS.map((s) => <group key={s}><FilledRoom /></group>)}
      </group>
    </group>
  )
}

/** Diorama: boş kabuk + her slota içerikten bir eşya. */
function AreaDiorama({ areaId }: { areaId: AreaId }) {
  const placements = useMemo(() => {
    const def = resolveAreaDef(areaId)
    const used = new Set<string>()
    return def.slots.flatMap((slot) => {
      const item = def.items.find((it) => !used.has(it.id) && slot.accepts.includes(it.category) && (it.tier ?? 1) <= 2)
      if (!item) return []
      used.add(item.id)
      return [{ key: slot.id, url: item.model, pos: slot.position, rot: (slot.rotation ?? [0, 0, 0]) as [number, number, number] }]
    }).slice(0, 8)
  }, [areaId])
  return (
    <group>
      <Model url={`/models/areas/${areaId}/base.glb`} />
      {placements.map((p) => (
        <Suspense key={p.key} fallback={null}>
          <group position={p.pos} rotation={p.rot}><Model url={p.url} /></group>
        </Suspense>
      ))}
    </group>
  )
}

const RING_R = 11
const STEP = (Math.PI * 2) / RING_AREAS.length

/** Mekân halkası: sağ/sol ile döner; öndeki mekân büyür, yandakiler küçülür ve aşağı iner. */
function AreaRing({ phases }: { phases: PhasesRef }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const { ring, ringIndex } = phases.current
    const p = ringPresence(ring)
    g.visible = p > 0.005
    g.scale.setScalar(Math.max(0.001, 0.5 * p))
    g.position.y = (1 - p) * -2
    g.rotation.y = -ringIndex * STEP
    g.children.forEach((child, i) => {
      const front = (Math.cos(i * STEP + g.rotation.y) + 1) / 2
      const f = front ** 4
      child.scale.setScalar(0.35 + 0.65 * f)
      child.position.y = (1 - f) * -0.8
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

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// Hikâye kamerası: oda ekranın sağında kalır, metin sola nefes alır.
const STORY: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, V(4.4, 3.0, 4.4), V(-1.4, 0.8, -1.0)],
  [0.45, V(2.4, 2.0, 2.4), V(-1.1, 0.9, -1.5)],
  [0.8, V(0.9, 1.35, 0.9), V(-0.9, 0.95, -1.8)],
  [1, V(0.9, 1.35, 0.9), V(-0.9, 0.95, -1.8)],
]
const RING_CAM = { pos: V(0, 3.4, 11), look: V(0, 1.4, 0) }
const SEATS_CAM = { pos: V(0, 10, 17), look: V(0, 2.2, -1.2) }

/** Kamera üç durağı ağırlıklı karıştırır; bölüm geçişlerinde sıçrama olmaz. */
function CameraRig({ phases }: { phases: PhasesRef }) {
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const cur = useMemo(() => V(-1.4, 0.8, -1.0), [])
  useFrame(({ camera, pointer }, dt) => {
    const { story, ring, seats } = phases.current
    let i = 0
    while (i < STORY.length - 2 && story > STORY[i + 1][0]) i++
    const st = smooth(STORY[i][0], STORY[i + 1][0], story)
    pos.lerpVectors(STORY[i][1], STORY[i + 1][1], st)
    look.lerpVectors(STORY[i][2], STORY[i + 1][2], st)
    const r = ringPresence(ring)
    pos.lerp(RING_CAM.pos, r)
    look.lerp(RING_CAM.look, r)
    // Kamera geri çekilmeyi komşular belirmeden önce bitirir.
    const s = smooth(0, 0.35, seats)
    pos.lerp(SEATS_CAM.pos, s)
    look.lerp(SEATS_CAM.look, s)
    pos.x += pointer.x * 0.2
    pos.y += pointer.y * 0.1
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 4)
    camera.position.lerp(pos, k)
    cur.lerp(look, k)
    camera.lookAt(cur)
  })
  return null
}

export function LandingScene({ phases, reduced }: { phases: PhasesRef; reduced: boolean }) {
  const smoothed = useRef<ScrollPhases>({ ...phases.current })
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [4.4, 3, 4.4], fov: 36 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, alpha: true }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden
    >
      <PhaseSmoother target={phases} out={smoothed} reduced={reduced} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 3]} intensity={1.4} castShadow />
      <Suspense fallback={null}>
        <Environment preset="apartment" />
        <StoryRoom phases={smoothed} />
        <ContactShadows position={[0, 0.001, -1]} opacity={0.4} scale={40} blur={2.4} far={4} />
      </Suspense>
      <Suspense fallback={null}>
        <AreaRing phases={smoothed} />
      </Suspense>
      <CameraRig phases={smoothed} />
    </Canvas>
  )
}

useGLTF.preload(ROOM_BASE)
DROPS.forEach(([url]) => useGLTF.preload(url))
