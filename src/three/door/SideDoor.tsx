import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { duelWalkerState } from '../duel/DuelWalker.tsx'

/** Kapının oda içindeki yeri: sol duvarın (x = -2.05) ortasının biraz önü. Duvar iki komşu odanın ortak duvarıdır. */
export const SIDE_DOOR_X = -2.05
export const SIDE_DOOR_Z = 0.9
const WIDTH = 0.92
const HEIGHT = 2.06

/**
 * Komşu odaya açılan yan kapı. Her oda (ilk oda hariç) sol duvarında bir kapı taşır;
 * sağdaki komşunun sol duvarı da bu odanın sağ sınırıdır, böylece her komşu arasında bir kapı olur.
 * Düelloda yürüyen karakter yaklaşınca kendiliğinden açılır.
 */
export function SideDoor({ dimmed = false, onKnock }: { dimmed?: boolean; onKnock?: () => void }) {
  const root = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const leaf = useRef<THREE.Group>(null)
  const world = useMemo(() => new THREE.Vector3(), [])
  const mats = useMemo(() => {
    const k = dimmed ? 0.55 : 1
    return {
      frame: new THREE.MeshStandardMaterial({ color: new THREE.Color('#e8e2d6').multiplyScalar(k), roughness: 0.6 }),
      leaf: new THREE.MeshStandardMaterial({ color: new THREE.Color('#9a6b45').multiplyScalar(k), roughness: 0.55 }),
      panel: new THREE.MeshStandardMaterial({ color: new THREE.Color('#87593a').multiplyScalar(k), roughness: 0.6 }),
      metal: new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.25 }),
    }
  }, [dimmed])

  useFrame((_, dt) => {
    const g = root.current
    const l = leaf.current
    if (!g || !l) return
    g.getWorldPosition(world)
    const wx = duelWalkerState.x
    const near = wx !== null && Math.abs(wx - world.x) < 1.4 && Math.abs((duelWalkerState.z ?? 0) - world.z) < 1.6
    const target = near ? -1.45 : 0
    l.rotation.y = THREE.MathUtils.damp(l.rotation.y, target, 7, Math.min(dt, 0.05))
  })

  return (
    <group
      ref={root}
      position={[SIDE_DOOR_X, 0, SIDE_DOOR_Z]}
      onClick={onKnock ? (e) => { e.stopPropagation(); onKnock() } : undefined}
      onPointerOver={onKnock ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; setHovered(true) } : undefined}
      onPointerOut={onKnock ? () => { document.body.style.cursor = 'auto'; setHovered(false) } : undefined}
    >
      {onKnock && hovered && (
        <Html position={[0, HEIGHT + 0.2, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-lg bg-[#1d1730] px-2.5 py-1 text-sm font-medium text-white">Düelloya çağır</div>
        </Html>
      )}
      {/* Kasa: duvarın iki yüzünden de görünür (komşu odadan da) */}
      <mesh position={[0, HEIGHT + 0.05, 0]} material={mats.frame}><boxGeometry args={[0.16, 0.1, WIDTH + 0.2]} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, HEIGHT / 2, s * (WIDTH / 2 + 0.05)]} material={mats.frame}><boxGeometry args={[0.16, HEIGHT, 0.1]} /></mesh>
      ))}
      {/* Kanat: arka kenarından menteşeli */}
      <group ref={leaf} position={[0, 0, -WIDTH / 2]}>
        <group position={[0, 0, WIDTH / 2]}>
          <mesh position={[0, HEIGHT / 2, 0]} material={mats.leaf} castShadow><boxGeometry args={[0.13, HEIGHT - 0.02, WIDTH]} /></mesh>
          {[0.55, 1.45].map((y) => [-1, 1].map((s) => (
            <mesh key={`${y}${s}`} position={[s * 0.068, y, 0]} material={mats.panel}><boxGeometry args={[0.01, 0.62, WIDTH - 0.24]} /></mesh>
          )))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.09, 1.0, WIDTH / 2 - 0.12]} material={mats.metal}><sphereGeometry args={[0.035, 16, 12]} /></mesh>
          ))}
        </group>
      </group>
    </group>
  )
}
