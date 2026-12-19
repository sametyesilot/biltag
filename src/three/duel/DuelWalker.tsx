import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Avatar } from '@/types'
import { applyGltfOutfitVisibility } from '../avatarUtils.ts'
import { SEAT_SPACING } from '../areaSceneUtils.ts'
import { SIDE_DOOR_X, SIDE_DOOR_Z } from '../door/SideDoor.tsx'

/** Yürüyen karakterin dünya konumu: yan kapılar yaklaşınca açılmak için okur. */
export const duelWalkerState: { x: number | null; z: number | null } = { x: null, z: null }

const WALK_SPEED = 1.25 // m/sn
const AVATAR_URL = '/models/avatar/avatar.glb'

/**
 * Düelloya çağrılan oyuncunun yolu: koltuğundan kalkar, kendi odasının yan kapısına yürür,
 * aradaki odaların kapılarından geçer ve ev sahibinin masasının yanında durur.
 * Odalar x ekseninde SEAT_SPACING arayla dizilidir; i. odanın sol duvarı (i-1). odayla ortaktır.
 */
export function buildDuelPath(fromSeat: number, toSeat: number, seat: [number, number, number]): THREE.Vector3[] {
  const P = (x: number, z: number) => new THREE.Vector3(x, 0, z)
  const roomX = (i: number) => i * SEAT_SPACING
  const pts = [P(roomX(fromSeat) + seat[0], seat[2]), P(roomX(fromSeat) + seat[0], SIDE_DOOR_Z)]
  const dir = toSeat < fromSeat ? -1 : 1
  for (let i = fromSeat; i !== toSeat; i += dir) {
    // Sola gidiyorsa bu odanın sol kapısı, sağa gidiyorsa sağdaki odanın sol kapısı.
    const doorX = dir < 0 ? roomX(i) + SIDE_DOOR_X : roomX(i + 1) + SIDE_DOOR_X
    pts.push(P(doorX - dir * 0.6, SIDE_DOOR_Z), P(doorX + dir * 0.6, SIDE_DOOR_Z))
  }
  // Ev sahibinin masasının yanında, ona dönük dur.
  pts.push(P(roomX(toSeat) + seat[0] - dir * 0.95, seat[2] - 0.1))
  return pts
}

function pathPoint(path: THREE.Vector3[], w: number, out: THREE.Vector3) {
  const lens = path.slice(1).map((p, i) => p.distanceTo(path[i]))
  let d = w * lens.reduce((a, b) => a + b, 0)
  for (let i = 1; i < path.length; i++) {
    if (d <= lens[i - 1] || i === path.length - 1) {
      out.lerpVectors(path[i - 1], path[i], lens[i - 1] ? Math.min(1, d / lens[i - 1]) : 1)
      return Math.atan2(-(path[i].x - path[i - 1].x), -(path[i].z - path[i - 1].z)) // avatar -z'ye bakar
    }
    d -= lens[i - 1]
  }
  return 0
}

/** Avatar modeli oturur pozda; yürürken bacak/kolları dünya uzayında aşağı çevirip adım salınımı ekler. */
export function DuelWalker({ fromSeat, toSeat, avatar, seat, customPath, onArrive }: { fromSeat: number; toSeat: number; avatar?: Avatar; seat: [number, number, number]; customPath?: THREE.Vector3[]; onArrive?: () => void }) {
  const gltf = useGLTF(AVATAR_URL)
  const root = useRef<THREE.Group>(null)
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene])
  const path = useMemo(() => customPath ?? buildDuelPath(fromSeat, toSeat, seat), [customPath, fromSeat, toSeat, seat])
  const arrived = useRef(false)
  const length = useMemo(() => path.slice(1).reduce((s, p, i) => s + p.distanceTo(path[i]), 0), [path])
  const start = useRef<number | null>(null)
  const bones = useMemo(() => {
    const get = (n: string) => scene.getObjectByName(n) as THREE.Bone | undefined
    return { tl: get('thigh_L'), tr: get('thigh_R'), sl: get('shin_L'), sr: get('shin_R'), fl: get('foot_L'), fr: get('foot_R'),
      al: get('upperarm_L'), ar: get('upperarm_R'), fal: get('forearm_L'), far: get('forearm_R'), hl: get('hand_L'), hr: get('hand_R') }
  }, [scene])
  const rest = useMemo(() => {
    const m = new Map<THREE.Bone, THREE.Quaternion>()
    scene.traverse((o) => { if ((o as THREE.Bone).isBone) m.set(o as THREE.Bone, o.quaternion.clone()) })
    return m
  }, [scene])
  useMemo(() => applyGltfOutfitVisibility(scene, avatar), [scene, avatar])
  const tmp = useMemo(() => ({ v1: new THREE.Vector3(), v2: new THREE.Vector3(), q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), q3: new THREE.Quaternion(), pos: new THREE.Vector3(), right: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0), wq: new THREE.Quaternion() }), [])

  useEffect(() => () => { duelWalkerState.x = null; duelWalkerState.z = null }, [])

  useFrame(({ clock }) => {
    const g = root.current
    if (!g) return
    if (start.current === null) start.current = clock.elapsedTime
    const t = clock.elapsedTime - start.current
    const rise = 0.6 // koltuktan kalkış
    const w = Math.min(1, Math.max(0, (t - rise) / (length / WALK_SPEED)))
    const yaw = pathPoint(path, w, tmp.pos)
    g.position.set(tmp.pos.x, 0, tmp.pos.z)
    if (w >= 1 && !arrived.current) { arrived.current = true; onArrive?.() }
    // Varınca ev sahibine dön.
    const faceHost = toSeat < fromSeat ? Math.PI / 2 : -Math.PI / 2
    g.rotation.y = w >= 1 ? faceHost : yaw
    g.getWorldPosition(tmp.v1)
    duelWalkerState.x = w < 1 ? tmp.v1.x : null
    duelWalkerState.z = w < 1 ? tmp.v1.z : null

    const applyWorld = (bone: THREE.Bone, delta: THREE.Quaternion) => {
      bone.getWorldQuaternion(tmp.q2); tmp.q2.premultiply(delta)
      bone.parent!.getWorldQuaternion(tmp.q3); bone.quaternion.copy(tmp.q3.invert().multiply(tmp.q2)); bone.updateMatrixWorld(true)
    }
    const aim = (bone?: THREE.Bone, child?: THREE.Bone) => {
      if (!bone || !child) return
      bone.getWorldPosition(tmp.v1); child.getWorldPosition(tmp.v2)
      tmp.q1.setFromUnitVectors(tmp.v2.sub(tmp.v1).normalize(), tmp.down); applyWorld(bone, tmp.q1)
    }
    const turn = (bone: THREE.Bone | undefined, angle: number) => { if (bone) { tmp.q1.setFromAxisAngle(tmp.right, angle); applyWorld(bone, tmp.q1) } }

    rest.forEach((q, b) => b.quaternion.copy(q))
    g.updateMatrixWorld(true)
    const stand = Math.min(1, t / rise) // kalkarken oturuştan ayakta duruşa geçiş
    if (stand >= 1) {
      aim(bones.tl, bones.sl); aim(bones.sl, bones.fl); aim(bones.tr, bones.sr); aim(bones.sr, bones.fr)
      aim(bones.al, bones.fal); aim(bones.fal, bones.hl); aim(bones.ar, bones.far); aim(bones.far, bones.hr)
    }
    tmp.right.set(1, 0, 0).applyQuaternion(g.getWorldQuaternion(tmp.wq))
    const phase = (w * length / 0.7) * Math.PI
    const amp = w > 0 && w < 1 ? 0.42 : 0
    const s = Math.sin(phase)
    turn(bones.tl, s * amp); turn(bones.tr, -s * amp)
    turn(bones.sl, -Math.max(0, -s) * amp * 1.3); turn(bones.sr, -Math.max(0, s) * amp * 1.3)
    turn(bones.al, -s * amp * 0.7); turn(bones.ar, s * amp * 0.7)
    // Ayakları zemine oturt.
    let minY = Infinity
    for (const f of [bones.fl, bones.fr]) { if (f) { f.getWorldPosition(tmp.v2); minY = Math.min(minY, tmp.v2.y) } }
    const parentY = g.parent ? g.parent.getWorldPosition(tmp.v1).y : 0
    if (stand >= 1 && Number.isFinite(minY)) g.position.y = parentY - minY + 0.04 + Math.abs(Math.cos(phase)) * 0.02 * amp
  })

  return (
    <group ref={root}>
      <primitive object={scene} />
    </group>
  )
}
