import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { isSpeaking, voiceLevel } from '../ui/board/voiceLevel.ts'

const URL = '/models/avatar/mia.glb'
/** blender/avatar_mia.py: 1 birim ~ 0.105 m, bel z=-5.75 (glTF'te y). */
const UNIT = 0.105
const WAIST = 5.75
const TOP = 1.15
const TOTAL = (WAIST + TOP) * UNIT

/** Tahtanın önünde duran Mia (belden yukarı). Konum belin ortası, metre cinsinden: konuşurken çenesi sesin şiddetiyle açılır, arada göz kırpar ve başını hafifçe oynatır. */
/** `height`: belden saçın tepesine kadar metre. Derinlik ekranın önünde fazla taşmasın diye inceltilir. */
export function BoardAvatar({ height }: { height: number }) {
  const k = height / TOTAL
  const { scene } = useGLTF(URL)
  const model = useMemo(() => scene.clone(true), [scene])
  const root = useRef<THREE.Group>(null)
  const parts = useMemo(() => {
    let face: THREE.Mesh | undefined
    const lids: THREE.Object3D[] = []
    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && m.morphTargetDictionary && 'jawOpen' in m.morphTargetDictionary) face = m
      if (/^(eye|iris|pupil)_/.test(o.name)) lids.push(o)
    })
    return { face, lids }
  }, [model])
  const jaw = useRef(0)
  const nextBlink = useRef(2)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const target = isSpeaking() ? Math.min(1, voiceLevel() * 1.4) : 0
    jaw.current += (target - jaw.current) * Math.min(1, dt * 18)
    const f = parts.face
    if (f?.morphTargetInfluences && f.morphTargetDictionary) {
      const d = f.morphTargetDictionary
      f.morphTargetInfluences[d.jawOpen] = jaw.current * 0.85
      f.morphTargetInfluences[d.mouthRound] = jaw.current * (0.35 + 0.35 * Math.sin(t * 7.3))
      f.morphTargetInfluences[d.mouthWide] = jaw.current * (0.25 + 0.25 * Math.sin(t * 5.1 + 1))
    }
    // göz kırpma
    let lid = 1 // 1 = açık
    if (t > nextBlink.current) {
      const p = (t - nextBlink.current) / 0.16
      lid = p < 1 ? 1 - Math.sin(p * Math.PI) : 1
      if (p >= 1) nextBlink.current = t + 2.5 + Math.random() * 3
    }
    for (const l of parts.lids) l.scale.y = 1 - 0.9 * (1 - lid)
    if (root.current) {
      root.current.rotation.y = Math.sin(t * 0.5) * 0.05
      root.current.rotation.z = Math.sin(t * 0.37) * 0.012
      const b = UNIT * k * (1 + Math.sin(t * 1.6) * 0.004) // nefes
      root.current.scale.set(b, b, b * 0.45)
    }
  })

  return (
    <group ref={root} scale={[UNIT * k, UNIT * k, UNIT * k * 0.45]}>
      <primitive object={model} position={[0, WAIST, 0]} />
    </group>
  )
}

useGLTF.preload(URL)

/** Görüntülü sohbet hissi: Mia'nın arkasındaki bulanık oda (blender/avatar_backdrop.py). Konum: ekranın alt ortası. */
export function BoardRoom({ width, height }: { width: number; height: number }) {
  const map = useTexture('/models/avatar/mia-room.jpg')
  map.colorSpace = THREE.SRGBColorSpace
  return (
    <mesh position={[0, height / 2, -0.035]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  )
}
