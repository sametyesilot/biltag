import { Suspense, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { AreaId } from '@/types'
import { RING_ORDER } from '@/ui/routeRingMath'
import { resolveAreaDef } from './areaContent'

/** Günün sırasıyla mekânlar; ana sayfadaki ve "Günün Rotası"ndaki halka aynı diziyi kullanır. */
export const RING_AREAS = RING_ORDER

export function Model({ url, hide }: { url: string; hide?: string[] }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => {
    const c = scene.clone(true)
    // Alan kabuğundaki varsayılan eşyaları gizle (ör. 'chair_default': yerine kendi sandalyemiz gelir).
    hide?.forEach((n) => { const o = c.getObjectByName(n); if (o) o.visible = false })
    return c
  }, [scene, hide])
  return <primitive object={clone} />
}

/** Diorama: boş kabuk + her slota içerikten bir eşya. */
export function AreaDiorama({ areaId }: { areaId: AreaId }) {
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

interface AreaRingProps {
  /** Her karede okunur: öndeki mekânın (kesirli) sırası ve halkanın 0..1 görünürlüğü. */
  read: () => { index: number; presence: number }
  /** Verilirse mekânlar tıklanabilir olur. */
  onSelect?: (id: AreaId) => void
  /** Verilmezse bütün mekânlar hemen yüklenir. */
  isLoaded?: (i: number) => boolean
}

/** Mekân halkası: öndeki mekân büyür, yandakiler küçülür ve aşağı iner. */
export function AreaRing({ read, onSelect, isLoaded }: AreaRingProps) {
  const ref = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  useCursor(hovered !== null)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const { index, presence: p } = read()
    g.visible = p > 0.005
    g.scale.setScalar(Math.max(0.001, 0.5 * p))
    g.position.y = (1 - p) * -2
    g.rotation.y = -index * STEP
    g.children.forEach((child, i) => {
      const front = (Math.cos(i * STEP + g.rotation.y) + 1) / 2
      const f = front ** 4
      const u = child.userData
      u.hover = THREE.MathUtils.damp(u.hover ?? 0, i === hovered ? 1 : 0, 10, Math.min(dt, 0.05))
      child.scale.setScalar((0.35 + 0.65 * f) * (1 + 0.05 * u.hover))
      child.position.y = (1 - f) * -0.8
    })
  })
  return (
    <group ref={ref} position={[0, 0, -RING_R * 0.5]}>
      {RING_AREAS.map((id, i) => (
        <group key={id} position={[Math.sin(i * STEP) * RING_R, 0, Math.cos(i * STEP) * RING_R]} rotation={[0, i * STEP - Math.PI / 4, 0]}>
          {(!isLoaded || isLoaded(i)) && <Suspense fallback={null}><AreaDiorama areaId={id} /></Suspense>}
          {onSelect && (
            // Görünmez kutu: her ağı tek tek sınamak yerine mekân başına tek tıklama hedefi.
            <mesh
              visible={false}
              position={[0, 1.4, 0]}
              onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onSelect(id) }}
              onPointerOver={(e) => { e.stopPropagation(); setHovered(i) }}
              onPointerOut={() => setHovered((h) => (h === i ? null : h))}
            >
              <boxGeometry args={[4.4, 3, 4.4]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}
