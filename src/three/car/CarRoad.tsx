import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/**
 * Araba mekânı için sonsuz, 3 şeritli akşam yolu. Araba yerinde durur; yol çizgileri,
 * direkler ve binalar arkaya kayar, böylece araba ilerliyormuş gibi görünür.
 * Araba -z yönüne bakar (glb'de ön kısım -z), dünya +z yönüne akar.
 */
const LANE = 1.1
const ROAD_CENTER_X = 0.35 // araba orta şeritte
const ROAD_W = LANE * 3
const LEN = 60 // görünen yol uzunluğu
const SPEED = 9 // m/s
const LOOP = 6 // tekrar eden nesne aralığı

/** Düello misafiri alınırken yol durur. */
export const carRide = { stopped: false }

function makeRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#2c2f35'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1400; i++) {
    const v = 36 + Math.random() * 22
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  // Kenar çizgileri (sürekli) ve şerit çizgileri (kesikli)
  g.fillStyle = '#e8e2c8'
  g.fillRect(4, 0, 5, 256)
  g.fillRect(247, 0, 5, 256)
  for (const x of [256 / 3, (256 * 2) / 3]) g.fillRect(x - 2, 0, 4, 128)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.ClampToEdgeWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, LEN / LOOP)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

interface Props {
  moving?: boolean
  /** Binalar ve lambalar: yalnızca kendi koltuğunda (komşu yola taşmasın diye). */
  scenery?: boolean
}

export function CarRoad({ moving = true, scenery = true }: Props) {
  const tex = useMemo(makeRoadTexture, [])
  const items = useRef<(THREE.Group | null)[]>([])
  const offset = useRef(0)
  const speed = useRef(SPEED)

  const buildings = useMemo(
    () =>
      Array.from({ length: LEN / LOOP }, (_, i) => ({
        h: 3 + ((i * 7) % 5) * 1.3,
        w: 2.2 + ((i * 3) % 3) * 0.6,
        lit: i % 3 !== 1,
        hue: ['#4a3b3a', '#3a4150', '#54483c', '#3d3a48'][i % 4],
      })),
    [],
  )

  useFrame((_, dt) => {
    // Yolcu alırken araba yavaşça durur, sonra yeniden hızlanır.
    const want = moving && !carRide.stopped ? SPEED : 0
    speed.current += (want - speed.current) * Math.min(1, dt * 1.5)
    const d = Math.min(dt, 0.1) * speed.current
    tex.offset.y += d / LOOP
    offset.current = (offset.current + d) % LEN
    // Her bina kendi başına geriye kayar; yolun sonuna gelince en öne sarar (atlama görünmez, sisin içinde).
    items.current.forEach((g, i) => {
      if (g) g.position.z = 8 - ((((LEN - i * LOOP) + offset.current) % LEN))
    })
  })

  const half = ROAD_W / 2
  const left = ROAD_CENTER_X - half
  const right = ROAD_CENTER_X + half

  return (
    <group>
      {/* Asfalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_CENTER_X, 0.001, -LEN / 2 + 8]} receiveShadow>
        <planeGeometry args={[ROAD_W, LEN]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {/* Kaldırımlar */}
      <mesh position={[left - 0.25, 0.06, -LEN / 2 + 8]} receiveShadow>
        <boxGeometry args={[0.5, 0.12, LEN]} />
        <meshStandardMaterial color="#8f8a80" roughness={0.85} />
      </mesh>
      <mesh position={[right + 0.3, 0.06, -LEN / 2 + 8]} receiveShadow>
        <boxGeometry args={[0.6, 0.12, LEN]} />
        <meshStandardMaterial color="#8f8a80" roughness={0.85} />
      </mesh>

      {/* Akan nesneler: lambalar ve binalar */}
      {scenery && <group>
        {buildings.map((b, i) => {
          return (
            <group key={i} ref={(g) => { items.current[i] = g }} position={[0, 0, 8 - i * LOOP]}>
              <mesh position={[left - 0.6 - b.w / 2, b.h / 2, 0]} castShadow>
                <boxGeometry args={[b.w, b.h, LOOP - 0.4]} />
                <meshStandardMaterial color={b.hue} roughness={0.9} />
              </mesh>
              {b.lit && (
                <mesh position={[left - 0.59, b.h * 0.6, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[LOOP * 0.6, b.h * 0.35]} />
                  <meshStandardMaterial color="#ffd28a" emissive="#ffb85c" emissiveIntensity={0.9} />
                </mesh>
              )}
              {i % 2 === 0 && (
                <group position={[left - 0.3, 0, -LOOP / 2]}>
                  <mesh position={[0, 1.5, 0]}>
                    <cylinderGeometry args={[0.04, 0.05, 3, 10]} />
                    <meshStandardMaterial color="#3d434a" metalness={0.7} roughness={0.45} />
                  </mesh>
                  <mesh position={[0.45, 3, 0]}>
                    <boxGeometry args={[0.9, 0.06, 0.14]} />
                    <meshStandardMaterial color="#3d434a" />
                  </mesh>
                  <mesh position={[0.8, 2.96, 0]}>
                    <boxGeometry args={[0.24, 0.02, 0.12]} />
                    <meshStandardMaterial color="#ffe0a8" emissive="#ffe0a8" emissiveIntensity={4} />
                  </mesh>
                </group>
              )}
            </group>
          )
        })}
      </group>}
    </group>
  )
}

/** Araba yolda hafifçe titrer: hareket hissi verir. */
export function useCarBob(ref: React.RefObject<THREE.Group | null>, on: boolean) {
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.position.y = on ? Math.sin(t * 9) * 0.004 + Math.sin(t * 2.3) * 0.003 : 0
  })
}
