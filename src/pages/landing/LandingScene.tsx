import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Html, RoundedBox, useAnimations, useGLTF } from '@react-three/drei'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { applyGltfOutfitVisibility } from '@/three/avatarUtils'
import { AvatarModel } from '@/three/Avatar'
import * as THREE from 'three'
import type { AreaId } from '@/types'
import { resolveAreaDef } from '@/three/areaContent'

/** Sayfanın sahneye verdiği hedef değerler; sahne bunlara her karede yumuşakça yaklaşır. */
export interface ScrollPhases {
  story: number // 0..1 hero → eşyalar → diyalog
  ring: number // 0..1 mekân bölümünün ekrandan geçişi
  seats: number // 0..1 5 kişilik oda
  ringIndex: number // öndeki mekân (sağ/sol ile değişir)
  drive: number // 0..1 trafik sahnesi
}
export type PhasesRef = MutableRefObject<ScrollPhases>

export const RING_AREAS: AreaId[] = [
  'room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'market', 'gym', 'pizzeria', 'pharmacy',
]

const ROOM_BASE = '/models/areas/room/base.glb'
const UPGRADE_URL = '/models/items/room/ultrawide-curved-monitor.glb'
const DROPS: [string, [number, number, number], [number, number, number], number][] = [
  ['/models/items/room/monitor-27.glb', [-0.35, 0.74, -1.76], [0, 0, 0], 0.08],
  ['/models/items/room/mechanical-keyboard.glb', [-0.35, 0.74, -1.42], [0, 0, 0], 0.1],
  ['/models/items/room/desk-lamp.glb', [-0.96, 0.74, -1.7], [0, 0, 0], 0.12],
  ['/models/items/room/succulent.glb', [0.28, 0.74, -1.68], [0, 0, 0], 0.14],
  ['/models/items/room/poster.glb', [-0.35, 1.9, -2.0], [0, 0, 0], 0.18],
  ['/models/items/room/monstera.glb', [-1.6, 0, -1.78], [0, 0, 0], 0.2],
  ['/models/items/room/round-rug.glb', [-0.35, 0, -0.2], [0, 0, 0], 0.22],
]

const smooth = (a: number, b: number, t: number) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}
/** Mekân bölümünün görünürlüğü: girerken artar, çıkarken azalır. */
export const ringPresence = (r: number) => smooth(0.12, 0.38, r) * (1 - smooth(0.62, 0.88, r))

function Model({ url, hide }: { url: string; hide?: string[] }) {
  const { scene } = useGLTF(url)
  const clone = useMemo(() => {
    const c = scene.clone(true)
    // Alan kabuğundaki varsayılan eşyaları gizle (ör. 'chair_default': yerine kendi sandalyemiz gelir).
    hide?.forEach((n) => { const o = c.getObjectByName(n); if (o) o.visible = false })
    return c
  }, [scene, hide])
  return <primitive object={clone} />
}
const NO_DEFAULT_CHAIR = ['chair_default']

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
    o.drive = THREE.MathUtils.damp(o.drive, t.drive, 5, d)
  })
  return null
}

function DroppingItem({ url, pos, rot, start, end, phases }: {
  url: string; pos: [number, number, number]; rot: [number, number, number]; start: number; end?: number; phases: PhasesRef
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const story = phases.current.story
    const t = smooth(start, start + 0.05, story) * (end === undefined ? 1 : 1 - smooth(end, end + 0.025, story))
    g.visible = t > 0.002
    g.position.set(pos[0], pos[1] + (1 - t) * 1.6, pos[2])
    g.scale.setScalar(Math.max(0.001, t))
    g.rotation.set(rot[0], rot[1] + (1 - t) * 1.2, rot[2])
  })
  return <group ref={ref}><Model url={url} /></group>
}

function FilledRoom({ avatar }: { avatar?: { outfitIds: string[]; hair: string } }) {
  return (
    <group>
      {avatar && <AvatarModel avatar={avatar} status="solving" position={[-0.35, 0, -0.95]} rotation={[0, 0, 0]} lowDetail />}
      <Model url={ROOM_BASE} />
      {DROPS.map(([url, pos, rot]) => (
        <group key={url} position={pos} rotation={rot}><Model url={url} /></group>
      ))}
    </group>
  )
}

/** Sohbet sahnesi zamanlaması (story ilerlemesi). */
export const BEATS = {
  playerIn: [0.26, 0.31] as const,
  friendIn: [0.34, 0.42] as const,
  bubbles: [0.43, 0.48, 0.52, 0.57] as const,
  chatEnd: 0.61,
  friendOut: [0.615, 0.66] as const, // Emma kalkıp kapıdan çıkar
  coins: [0.63, 0.72] as const,
  upgrade: 0.83,
}

const V3 = (x: number, z: number) => new THREE.Vector3(x, 0, z)
const DOOR = V3(2.6, -0.3)

/** Bir karakterin girişi: kapıdan yol boyunca yürür, döner, sandalyesine geriye doğru oturur; isterse kalkıp çıkar. */
interface WalkPlan {
  path: THREE.Vector3[] // son nokta: oturmadan önce durduğu yer (sandalyenin önü)
  seat: () => THREE.Vector3 // oturduğu nokta (sandalye kayabilir)
  seatYaw: number // otururken baktığı yön (avatar varsayılan -z'ye bakar)
  enter: readonly [number, number] // story aralığı: [yürümeye başla, oturmuş ol]
  exit?: readonly [number, number] // story aralığı: [kalk, kapıdan çık]
  seatedClip: 'typing' | 'rest'
  progress?: (p: ScrollPhases) => number // varsayılan: story // rest: modelin kendi oturuş pozu (animasyon karışmasına bağlı değil)
}

const tmpA = new THREE.Vector3()
function pathPoint(path: THREE.Vector3[], w: number, out: THREE.Vector3) {
  const lens = path.slice(1).map((p, i) => p.distanceTo(path[i]))
  let d = w * lens.reduce((x, y) => x + y, 0)
  for (let i = 1; i < path.length; i++) {
    if (d <= lens[i - 1] || i === path.length - 1) {
      out.lerpVectors(path[i - 1], path[i], Math.min(1, d / lens[i - 1]))
      return Math.atan2(-(path[i].x - path[i - 1].x), -(path[i].z - path[i - 1].z))
    }
    d -= lens[i - 1]
  }
  return 0
}
const lerpAngle = (a: number, b: number, t: number) => a + (Math.atan2(Math.sin(b - a), Math.cos(b - a))) * t

function WalkingAvatar({ phases, avatar, plan }: { phases: PhasesRef; avatar: { outfitIds: string[]; hair: string }; plan: WalkPlan }) {
  const gltf = useGLTF('/models/avatar/avatar.glb')
  const root = useRef<THREE.Group>(null)
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene])
  const { actions } = useAnimations(gltf.animations, root)
  const bones = useMemo(() => {
    const get = (n: string) => scene.getObjectByName(n) as THREE.Bone | undefined
    return {
      tl: get('thigh_L'), tr: get('thigh_R'), sl: get('shin_L'), sr: get('shin_R'), fl: get('foot_L'), fr: get('foot_R'),
      al: get('upperarm_L'), ar: get('upperarm_R'), fal: get('forearm_L'), far: get('forearm_R'), hl: get('hand_L'), hr: get('hand_R'),
    }
  }, [scene])
  const rest = useMemo(() => {
    const m = new Map<THREE.Bone, THREE.Quaternion>()
    scene.traverse((o) => { if ((o as THREE.Bone).isBone) m.set(o as THREE.Bone, o.quaternion.clone()) })
    return m
  }, [scene])
  useMemo(() => applyGltfOutfitVisibility(scene, avatar), [scene, avatar])
  const seated = useRef(false)
  // Kemik yardımcıları (dünya uzayında): model oturur pozda modellendiği için ayakta duruşu kodla kurarız.
  const h = useMemo(() => {
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion()
    const applyWorld = (bone: THREE.Bone, delta: THREE.Quaternion) => {
      bone.getWorldQuaternion(q2)
      q2.premultiply(delta)
      bone.parent!.getWorldQuaternion(q3)
      bone.quaternion.copy(q3.invert().multiply(q2))
      bone.updateMatrixWorld(true)
    }
    return {
      aim(bone?: THREE.Bone, child?: THREE.Bone, dir?: THREE.Vector3) {
        if (!bone || !child || !dir) return
        bone.getWorldPosition(v1); child.getWorldPosition(v2)
        q1.setFromUnitVectors(v2.sub(v1).normalize(), dir)
        applyWorld(bone, q1)
      },
      turn(bone: THREE.Bone | undefined, axis: THREE.Vector3, angle: number) {
        if (!bone) return
        q1.setFromAxisAngle(axis, angle)
        applyWorld(bone, q1)
      },
    }
  }, [])
  const DOWN = useMemo(() => new THREE.Vector3(0, -1, 0), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const foot = useMemo(() => new THREE.Vector3(), [])
  const pos = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const g = root.current
    if (!g) return
    const story = plan.progress ? plan.progress(phases.current) : phases.current.story
    const ring = plan.progress ? 0 : phases.current.ring
    const [a, b] = plan.enter
    const walkEnd = a + (b - a) * 0.62
    const turnEnd = a + (b - a) * 0.78
    const exitA = plan.exit?.[0] ?? 9
    const exitB = plan.exit?.[1] ?? 10
    const stand = plan.path[plan.path.length - 1]
    g.visible = story > a - 0.003 && story < exitB && ringPresence(ring) < 0.98

    let walking = false
    let w = 0 // yol üzerindeki ilerleme (yürürken)
    let yaw = plan.seatYaw
    if (story < walkEnd) {
      walking = true
      w = THREE.MathUtils.clamp((story - a) / (walkEnd - a), 0, 1)
      yaw = pathPoint(plan.path, w, pos)
    } else if (story < turnEnd) {
      // Sandalyenin önünde dur, oturacağı yöne dön.
      const walkYaw = pathPoint(plan.path, 1, pos)
      yaw = lerpAngle(walkYaw, plan.seatYaw, smooth(walkEnd, turnEnd, story))
    } else if (story < exitA) {
      // Geriye yaslanarak otur (oturma noktası sandalyeyle birlikte kayabilir).
      pos.lerpVectors(stand, plan.seat(), smooth(turnEnd, b, story))
    } else {
      // Kalk, dön, geldiği yoldan çık.
      const rise = exitA + (exitB - exitA) * 0.2
      if (story < rise) {
        pos.lerpVectors(plan.seat(), stand, smooth(exitA, rise, story))
      } else {
        walking = true
        w = 1 - THREE.MathUtils.clamp((story - rise) / (exitB - rise), 0, 1)
        yaw = pathPoint(plan.path, w, pos) + Math.PI
        const turnBack = smooth(rise, rise + (exitB - rise) * 0.15, story)
        yaw = lerpAngle(plan.seatYaw, yaw, turnBack)
      }
    }
    g.position.set(pos.x, 0, pos.z)
    g.rotation.y = yaw

    const sit = !walking && story >= turnEnd && story < (plan.exit ? exitA + (exitB - exitA) * 0.2 : 99)
    const action = plan.seatedClip === 'typing' ? actions.typing : undefined
    if (sit !== seated.current) {
      seated.current = sit
      if (action) { if (sit) action.reset().fadeIn(0.35).play(); else action.stop() }
    }
    if (sit) {
      // Model oturur pozda modellendi: animasyon yoksa doğrudan o poza dön (her karede, kesin).
      if (!action) { rest.forEach((q, bone) => bone.quaternion.copy(q)); g.position.y = 0 }
      return
    }

    // Ayakta: oturuş pozundan dik duruşa geç, yürürken adım salınımı ekle.
    rest.forEach((q, bone) => bone.quaternion.copy(q))
    g.updateMatrixWorld(true)
    h.aim(bones.tl, bones.sl, DOWN); h.aim(bones.sl, bones.fl, DOWN)
    h.aim(bones.tr, bones.sr, DOWN); h.aim(bones.sr, bones.fr, DOWN)
    h.aim(bones.al, bones.fal, DOWN); h.aim(bones.fal, bones.hl, DOWN)
    h.aim(bones.ar, bones.far, DOWN); h.aim(bones.far, bones.hr, DOWN)
    right.set(1, 0, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()))
    const phase = w * 10 * Math.PI
    const amp = walking ? 0.42 * (1 - smooth(0.9, 1, w)) * smooth(0, 0.08, w) : 0
    const sL = Math.sin(phase)
    h.turn(bones.tl, right, sL * amp)
    h.turn(bones.tr, right, -sL * amp)
    h.turn(bones.sl, right, -Math.max(0, -sL) * amp * 1.3)
    h.turn(bones.sr, right, -Math.max(0, sL) * amp * 1.3)
    h.turn(bones.al, right, -sL * amp * 0.7)
    h.turn(bones.ar, right, sL * amp * 0.7)
    // Ayakları zemine oturt + hafif yaylanma.
    let minY = Infinity
    for (const f of [bones.fl, bones.fr]) { if (f) { f.getWorldPosition(foot); minY = Math.min(minY, foot.y) } }
    const rootY = g.parent ? g.parent.getWorldPosition(tmpA).y : 0
    if (Number.isFinite(minY)) g.position.y = rootY - minY + 0.04 + Math.abs(Math.cos(phase)) * 0.02 * amp
  })
  return (
    <group ref={root}>
      <primitive object={scene} />
    </group>
  )
}

/** Sandalyeler: oyuncunun sandalyesi o gelirken geri çekilir, oturunca masaya yanaşır. */
const PLAYER_CHAIR = V3(-0.35, -0.95)
const CHAIR_PULL = 0.5
const FRIEND_CHAIR = V3(0.75, -0.75)
const playerChairPos = new THREE.Vector3()
function playerChairAt(story: number) {
  const [a, b] = BEATS.playerIn
  const out = smooth(a, a + (b - a) * 0.4, story)
  const back = smooth(b, b + 0.02, story)
  return playerChairPos.set(PLAYER_CHAIR.x, 0, PLAYER_CHAIR.z + CHAIR_PULL * out * (1 - back))
}

const FRIEND_AVATAR = { outfitIds: ['hair-long', 'top-shirt', 'bottom-cargo', 'shoes-boots', 'acc-glasses'], hair: 'hair-long' }
const PLAYER_AVATAR = { outfitIds: ['hair-short', 'top-hoodie', 'bottom-jeans', 'shoes-sneakers', 'acc-headphones'], hair: 'hair-short' }

type BubbleKind = 'npc' | 'wrong' | 'me' | 'note'
const BUBBLES: { at: number; kind: BubbleKind; who?: string; text: string; pos: [number, number, number] }[] = [
  { at: BEATS.bubbles[0], kind: 'npc', who: 'Emma', text: "Hi! I'm Emma, your new roommate. What's your name?", pos: [0.75, 1.75, -0.75] },
  { at: BEATS.bubbles[1], kind: 'wrong', text: 'Name is good.', pos: [-0.35, 1.62, -0.95] },
  { at: BEATS.bubbles[2], kind: 'me', who: 'Sen', text: "Hi Emma, I'm Deniz. Nice to meet you!", pos: [-0.35, 1.62, -0.95] },
  { at: BEATS.bubbles[3], kind: 'npc', who: 'Emma', text: 'Nice to meet you too! Where are you from?', pos: [0.75, 1.75, -0.75] },
]
const BUBBLE_STYLE: Record<BubbleKind, string> = {
  npc: 'background:#fff;color:#14102a;border-radius:20px 20px 20px 6px',
  me: 'background:var(--glow,#4f8dff);color:#fff;border-radius:20px 20px 6px 20px;font-weight:600',
  wrong: 'background:rgba(255,255,255,.12);color:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.3);border-radius:20px;text-decoration:line-through',
  note: 'background:#14102a;color:#fff;border-radius:999px;font-size:13px',
}

/** Oyuncu masasına oturur; ev arkadaşı sandalyesiyle yanına kayar; 3D baloncuklarla konuşurlar. */
function Characters({ phases }: { phases: PhasesRef }) {
  const playerChair = useRef<THREE.Group>(null)
  const friendChair = useRef<THREE.Group>(null)
  const bubbleEls = useRef<(HTMLDivElement | null)[]>([])
  const storyRef = useRef(0)
  const plans = useMemo(() => {
    const player: WalkPlan = {
      // Kapıdan, boş sandalyelerin önünden dolaşarak kendi masasının önüne.
      path: [DOOR, V3(0.95, -0.2), V3(-0.35, -0.98)],
      seat: () => playerChairAt(storyRef.current),
      seatYaw: 0,
      enter: BEATS.playerIn,
      seatedClip: 'typing',
    }
    const friend: WalkPlan = {
      path: [DOOR, V3(1.6, 0.45), V3(0.3, -0.75)],
      seat: () => FRIEND_CHAIR,
      seatYaw: Math.PI / 2,
      enter: BEATS.friendIn,
      exit: BEATS.friendOut,
      seatedClip: 'rest',
    }
    return { player, friend }
  }, [])
  useFrame(() => {
    const { story, ring } = phases.current
    storyRef.current = story
    const hide = 1 - ringPresence(ring)
    // Sandalyeler eşyalarla birlikte belirir.
    const c = smooth(0.16, 0.21, story) * hide
    for (const [ref, p] of [[playerChair, playerChairAt(story)], [friendChair, FRIEND_CHAIR]] as const) {
      const g = ref.current
      if (!g) continue
      g.visible = c > 0.01
      g.scale.setScalar(Math.max(0.001, c))
      g.position.set(p.x, (1 - c) * 1.2, p.z)
    }
    BUBBLES.forEach((b, i) => {
      const el = bubbleEls.current[i]
      if (!el) return
      // Her baloncuk zamanında belirir; sohbet bitince hepsi birlikte söner.
      const v = smooth(b.at, b.at + 0.025, story) * (1 - smooth(BEATS.chatEnd, BEATS.chatEnd + 0.025, story)) * hide
      const dim = b.kind === 'wrong' ? 1 - 0.5 * smooth(BEATS.bubbles[2], BEATS.bubbles[2] + 0.02, story) : 1
      el.style.opacity = String(v * dim)
      el.style.transform = `translate(-50%, -100%) translateY(${(1 - v) * 14}px) scale(${0.92 + 0.08 * v})`
    })
  })
  return (
    <group>
      <group ref={playerChair} rotation={[0, Math.PI, 0]}><Model url="/models/items/room/gaming-chair.glb" /></group>
      {/* Aynı model ve aynı hizalama: avatar sandalyenin tam üstüne oturur. */}
      <group ref={friendChair} rotation={[0, -Math.PI / 2, 0]}><Model url="/models/items/room/gaming-chair.glb" /></group>
      <WalkingAvatar phases={phases} avatar={PLAYER_AVATAR} plan={plans.player} />
      <WalkingAvatar phases={phases} avatar={FRIEND_AVATAR} plan={plans.friend} />
      {BUBBLES.map((b, i) => (
        <Html key={i} position={b.pos} zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
          <div
            ref={(el) => { bubbleEls.current[i] = el }}
            style={{ opacity: 0, width: 'max-content', maxWidth: 280, padding: '10px 16px', fontSize: 15, lineHeight: 1.35, boxShadow: '0 12px 40px -12px rgba(0,0,0,.5)', fontFamily: '"Geist Variable", system-ui, sans-serif', ...Object.fromEntries(BUBBLE_STYLE[b.kind].split(';').map((kv) => { const [k, v] = kv.split(':'); return [k.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase()), v] })) }}
          >
            {b.who && <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 2 }}>{b.who}</div>}
            {b.text}
          </div>
        </Html>
      ))}
    </group>
  )
}

/** Doğru cevaptan sonra masadan sarmal çizerek yükselen altın coinler. */
const COIN_N = 14
function CoinBurst({ phases }: { phases: PhasesRef }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const story = phases.current.story
    const [a, b] = BEATS.coins
    mesh.visible = story > a - 0.01 && story < b + 0.04
    for (let i = 0; i < COIN_N; i++) {
      const t = smooth(a + i * 0.003, b - 0.02 + i * 0.002, story)
      const ang = i * 2.4 + t * 5
      const r = 0.25 + 0.35 * t
      m.position.set(-0.1 + Math.cos(ang) * r, 0.95 + t * 1.7 + Math.sin(i) * 0.05, -1.3 + Math.sin(ang) * r)
      m.rotation.set(Math.PI / 2, clock.elapsedTime * 3 + i, 0)
      const pop = smooth(a + i * 0.003, a + 0.015 + i * 0.003, story) * (1 - smooth(b, b + 0.03, story))
      m.scale.setScalar(Math.max(0.001, pop))
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COIN_N]} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 0.015, 32]} />
      <meshStandardMaterial color="#f5c14b" metalness={0.9} roughness={0.25} emissive="#7a4b00" emissiveIntensity={0.25} />
    </instancedMesh>
  )
}

/** Stüdyo zemini: hikâyede odanın altında; mekân halkasında halkanın altına iner. */
function StudioFloor({ phases }: { phases: PhasesRef }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (ref.current) ref.current.position.y = -0.12 - ringPresence(phases.current.ring) * 1.4
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -1]} receiveShadow>
      <circleGeometry args={[60, 96]} />
      <meshStandardMaterial color="#2a2438" roughness={0.95} metalness={0} />
    </mesh>
  )
}

const SEAT_GAP = 5.4 // oda genişliğinden büyük: komşu odalar asla iç içe girmez
const NEIGHBOUR_SEATS = [-2, -1, 1, 2]

/** Hikâye odası: mekân bölümünde küçülüp çekilir; sonda komşu odalar kendi yerlerinde belirir. */
/** Oda sahnesi zamanlaması (seats ilerlemesi). */
export const ODA = {
  neon: [0.3, 0.4] as const, // Mert neon tabela alır
  emoji: [0.49, 0.58] as const, // senden Mert'e tepki
  invite: 0.63, // Zeynep düelloya çağırır
  duel: [0.76, 0.84] as const, // iki oda karşı karşıya
  win: 0.9,
}
const NEIGHBOUR_AVATARS = [
  { outfitIds: ['hair-bun', 'top-leather-jacket', 'bottom-jeans', 'shoes-boots'], hair: 'hair-bun' }, // Zeynep (-2)
  { outfitIds: ['hair-curly', 'top-shirt', 'bottom-cargo', 'shoes-sneakers', 'acc-watch'], hair: 'hair-curly' }, // -1
  { outfitIds: ['hair-short', 'top-hoodie', 'bottom-shorts', 'shoes-gold-sneakers', 'acc-cap'], hair: 'hair-short' }, // Mert (+1)
  { outfitIds: ['hair-long', 'top-tshirt', 'bottom-jeans', 'shoes-sneakers', 'acc-glasses'], hair: 'hair-long' }, // +2
]
const MERT = 2 // NEIGHBOUR_SEATS[2] = +1

/** Düello mekânı: Pizzacı yükselir; sen ve Zeynep aynı masada karşılıklı oturursunuz. */
function DuelArena({ phases, vsRef }: { phases: PhasesRef; vsRef: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const { seats, ring } = phases.current
    const t = smooth(ODA.duel[0] + 0.025, ODA.duel[1], seats) * (1 - ringPresence(ring))
    g.visible = t > 0.01
    g.position.y = (1 - t) * -2.5
    g.scale.setScalar(Math.max(0.001, 1.25 * t))
  })
  return (
    <group ref={ref} position={[0, 0, -1]}>
      <Suspense fallback={null}><AreaDiorama areaId="pizzeria" /></Suspense>
      <AvatarModel avatar={PLAYER_AVATAR} status="duel" position={[0, 0, 0.78]} rotation={[0, 0, 0]} />
      <AvatarModel avatar={NEIGHBOUR_AVATARS[ZEYNEP]} status="duel" position={[0, 0, -0.82]} rotation={[0, Math.PI, 0]} />
      <Html position={[0, 1.55, 0]} center zIndexRange={[20, 10]}>
        <div ref={vsRef} style={{ fontFamily: '"Geist Variable", system-ui, sans-serif', opacity: 0, pointerEvents: 'none', fontSize: 64, fontWeight: 800, letterSpacing: '-0.04em', color: '#fff', textShadow: '0 10px 40px rgba(0,0,0,.6)' }}>VS</div>
      </Html>
    </group>
  )
}
const ZEYNEP = 1 // NEIGHBOUR_SEATS[1] = -1

/** Hikâye odası + çevrimiçi oda sahnesi: komşular belirir, Mert neon alır, tepki uçar, düello, zafer. */
function StoryRoom({ phases, children }: { phases: PhasesRef; children?: React.ReactNode }) {
  const root = useRef<THREE.Group>(null)
  const self = useRef<THREE.Group>(null)
  const neighbours = useRef<THREE.Group>(null)
  const neon = useRef<THREE.Group>(null)
  const emoji = useRef<HTMLDivElement>(null)
  const invite = useRef<HTMLDivElement>(null)
  const vs = useRef<HTMLDivElement>(null)
  const emojiPos = useRef<THREE.Group>(null)
  useFrame(() => {
    const { ring, seats } = phases.current
    const away = ringPresence(ring)
    const g = root.current
    if (g) {
      g.scale.setScalar(Math.max(0.001, 1 - away))
      g.position.y = -away * 1.5
      g.visible = away < 0.995
    }
    // Düello: sen ve Zeynep ortada karşı karşıya döner, diğerleri aşağı iner.
    // Önce tüm masalar tamamen iner, sonra Pizzacı yükselir: iki sahne hiç üst üste binmez.
    const d = smooth(ODA.duel[0], ODA.duel[0] + 0.03, seats)
    // Düello: tüm masalar aşağı iner, yerine düello mekânı (Pizzacı) yükselir.
    if (self.current) {
      self.current.position.y = -d * 3
      self.current.scale.setScalar(Math.max(0.001, 1 - d * 0.6))
      self.current.visible = d < 0.995
    }
    const n = neighbours.current
    if (!n) return
    n.visible = seats > 0.01
    n.children.forEach((child, i) => {
      const order = Math.abs(NEIGHBOUR_SEATS[i]) - 1
      const t = smooth(0.03 + order * 0.07, 0.13 + order * 0.07, seats)
      child.position.set(NEIGHBOUR_SEATS[i] * SEAT_GAP, (1 - t) * -1.2 - d * 3, 0)
      child.scale.setScalar(Math.max(0.001, t * (1 - d * 0.6)))
      child.visible = d < 0.995
    })
    // Mert'in neon tabelası iner.
    const nt = smooth(ODA.neon[0], ODA.neon[0] + 0.05, seats)
    if (neon.current) {
      neon.current.visible = nt > 0.01
      neon.current.position.y = 1.55 + (1 - nt) * 1.2
      neon.current.scale.setScalar(Math.max(0.001, nt * 1.5))
    }
    // Tepki: senin odandan Mert'in odasına kavis çizerek uçar.
    const e = smooth(ODA.emoji[0], ODA.emoji[1], seats)
    if (emojiPos.current) emojiPos.current.position.set(THREE.MathUtils.lerp(-0.35, SEAT_GAP - 0.35, e), 2.4 + Math.sin(e * Math.PI) * 1.6, -1.2)
    const fade = (a: number, b: number) => smooth(a, a + 0.03, seats) * (1 - smooth(b, b + 0.03, seats))
    if (emoji.current) emoji.current.style.opacity = String(fade(ODA.emoji[0] - 0.02, ODA.emoji[1]))
    if (invite.current) invite.current.style.opacity = String(fade(ODA.invite, ODA.duel[0]))
    if (vs.current) vs.current.style.opacity = String(fade(ODA.duel[1] - 0.02, 0.97))
  })
  const bubble = { fontFamily: '"Geist Variable", system-ui, sans-serif', opacity: 0, pointerEvents: 'none' as const, width: 'max-content' }
  return (
    <group ref={root}>
      <group ref={self}>
        {children}
        <Model url={ROOM_BASE} hide={NO_DEFAULT_CHAIR} />
        {DROPS.map(([url, pos, rot, start]) => (
          <DroppingItem key={url} url={url} pos={pos} rot={rot} start={start} end={url.includes('monitor-27') ? BEATS.upgrade : undefined} phases={phases} />
        ))}
        <DroppingItem url={UPGRADE_URL} pos={[-0.35, 0.74, -1.76]} rot={[0, 0, 0]} start={BEATS.upgrade + 0.02} phases={phases} />
      </group>
      <group ref={neighbours}>
        {NEIGHBOUR_SEATS.map((seat, i) => (
          <group key={seat}>
            <FilledRoom avatar={NEIGHBOUR_AVATARS[i]} />
            {i === MERT && (
              <group ref={neon} position={[0.75, 1.65, -1.95]} rotation={[0, 0, 0]}>
                <Model url="/models/items/room/neon-sign.glb" />
              </group>
            )}
            {i === ZEYNEP && (
              <Html position={[0.6, 2.2, -1.2]} center zIndexRange={[20, 10]}>
                <div ref={invite} style={{ ...bubble, background: '#fff', color: '#14102a', borderRadius: 20, padding: '10px 16px', fontSize: 15, boxShadow: '0 12px 40px -12px rgba(0,0,0,.6)' }}>
                  <div style={{ fontSize: 11, opacity: 0.6 }}>Zeynep</div>Pizzacı düellosu? ⚔️
                </div>
              </Html>
            )}
          </group>
        ))}
      </group>
      <group ref={emojiPos}>
        <Html center zIndexRange={[20, 10]}>
          <div ref={emoji} style={{ ...bubble, fontSize: 44, filter: 'drop-shadow(0 8px 20px rgba(0,0,0,.5))' }}>🔥</div>
        </Html>
      </group>
      <DuelArena phases={phases} vsRef={vs} />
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


/* ───────────────────────── Trafik sahnesi ───────────────────────── */

const TRAFFIC_X = 400 // diğer sahnelerden uzakta kurulur
const OUR_LANE = 3.5
export const DRIVE = {
  stop: [0.24, 0.3] as const, // kaldırıma yanaşıp durur
  board: [0.32, 0.5] as const, // yolcu yürür ve biner
  go: [0.52, 0.58] as const, // tekrar yola çıkar
  bubbles: [0.6, 0.67, 0.74] as const,
  win: 0.84,
}
const ourCarWorld = new THREE.Vector3(TRAFFIC_X + OUR_LANE, 0, 0)
const drivePresence = (d: number) => smooth(0, 0.05, d)

/** Togg tarzı kompakt SUV: kodla kurulur (dikey krom ızgara, ince farlar, cam tavan). */
function ToggCar({ color }: { color: string }) {
  const body = useMemo(() => new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }), [color])
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#0d1117', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }), [])
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9dde3', metalness: 1, roughness: 0.15 }), [])
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.6 }), [])
  const light = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf2ff', emissiveIntensity: 1.6 }), [])
  const tail = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff1a1a', emissiveIntensity: 1.2 }), [])
  return (
    <group>
      {/* Gövde + alt koruma */}
      <RoundedBox args={[1.9, 0.72, 4.45]} radius={0.22} smoothness={4} position={[0, 0.62, 0]} material={body} castShadow />
      <RoundedBox args={[1.94, 0.2, 4.3]} radius={0.08} position={[0, 0.32, 0]} material={dark} />
      {/* Kabin: koyu cam tavan, içi görünür */}
      <RoundedBox args={[1.72, 0.58, 2.5]} radius={0.2} smoothness={4} position={[0, 1.22, 0.15]} material={glass} />
      {/* Ön: dikey krom ızgara + ince LED farlar */}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-0.6 + i * 0.1, 0.6, -2.23]} material={chrome}><boxGeometry args={[0.035, 0.36, 0.04]} /></mesh>
      ))}
      <mesh position={[0, 0.6, -2.215]} material={dark}><boxGeometry args={[1.3, 0.4, 0.02]} /></mesh>
      <mesh position={[-0.72, 0.84, -2.2]} material={light}><boxGeometry args={[0.42, 0.05, 0.04]} /></mesh>
      <mesh position={[0.72, 0.84, -2.2]} material={light}><boxGeometry args={[0.42, 0.05, 0.04]} /></mesh>
      <mesh position={[0, 0.84, 2.22]} material={tail}><boxGeometry args={[1.6, 0.06, 0.04]} /></mesh>
      {/* İç: iki ön koltuk */}
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 0.32, 0.25]}>
          <mesh position={[0, 0.2, 0]} material={dark}><boxGeometry args={[0.5, 0.12, 0.5]} /></mesh>
          <mesh position={[0, 0.55, 0.24]} material={dark}><boxGeometry args={[0.5, 0.65, 0.1]} /></mesh>
        </group>
      ))}
      {/* Tekerler */}
      {[[-0.92, -1.42], [0.92, -1.42], [-0.92, 1.42], [0.92, 1.42]].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.38, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={dark}><cylinderGeometry args={[0.38, 0.38, 0.26, 28]} /></mesh>
          <mesh position={[0, x > 0 ? 0.135 : -0.135, 0]} material={chrome}><cylinderGeometry args={[0.24, 0.24, 0.01, 24]} /></mesh>
        </group>
      ))}
    </group>
  )
}

const OTHER_CARS = [
  { lane: 0, color: '#f2f2f2', speed: 9, z: -14 },
  { lane: 0, color: '#1c1f26', speed: 9, z: 6 },
  { lane: -3.5, color: '#2f6bff', speed: 11, z: -4 },
  { lane: -3.5, color: '#8a8f98', speed: 11, z: 16 },
]
const OUR_SPEED = 9
const BUILDINGS = Array.from({ length: 28 }, (_, i) => ({
  side: i % 2 ? 1 : -1,
  z: -120 + Math.floor(i / 2) * 11,
  h: 6 + ((i * 7) % 11),
  w: 6 + ((i * 3) % 4),
  color: ['#e9e2d6', '#cfd8e3', '#d9c9b6', '#b9c4cf', '#efe9df'][i % 5],
}))

const PASSENGER = { outfitIds: ['hair-curly', 'top-leather-jacket', 'bottom-jeans', 'shoes-boots'], hair: 'hair-curly' }

function Traffic({ phases }: { phases: PhasesRef }) {
  const root = useRef<THREE.Group>(null)
  const others = useRef<THREE.Group>(null)
  const world = useRef<THREE.Group>(null) // geriye akan şehir (bina + şerit çizgileri)
  const bubbleEls = useRef<(HTMLDivElement | null)[]>([])
  const carZ = useMemo(() => OTHER_CARS.map((c) => c.z), [])
  const offset = useRef(0)
  const sky = useRef<THREE.HemisphereLight>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const plan = useMemo<WalkPlan>(() => ({
    // Kaldırımdan arabanın yolcu kapısına, sonra koltuğa.
    path: [V3(2.7, -3.2), V3(2.6, 0.2), V3(1.3, 0.25)],
    seat: () => V3(0.42, 0.25),
    seatYaw: 0,
    enter: DRIVE.board,
    seatedClip: 'rest',
    progress: (p) => p.drive,
  }), [])
  useFrame((_, dt) => {
    const d = phases.current.drive
    const g = root.current
    if (!g) return
    g.visible = drivePresence(d) > 0.01 && d < 0.999
    if (sky.current) sky.current.intensity = 0.9 * drivePresence(d)
    if (sun.current) sun.current.intensity = 1.6 * drivePresence(d)
    // Bizim hızımız: durakta durur, binince tekrar hızlanır.
    const sp = 1 - smooth(DRIVE.stop[0], DRIVE.stop[1], d) * (1 - smooth(DRIVE.go[0], DRIVE.go[1], d))
    const step = Math.min(dt, 0.05)
    offset.current += OUR_SPEED * sp * step
    if (world.current) {
      world.current.children.forEach((c) => {
        const base = c.userData.z0 as number
        let z = base + (offset.current % 132)
        if (z > 40) z -= 132
        c.position.z = z
      })
    }
    others.current?.children.forEach((c, i) => {
      carZ[i] += (OUR_SPEED * sp - OTHER_CARS[i].speed) * step
      if (carZ[i] < -70) carZ[i] += 100
      if (carZ[i] > 30) carZ[i] -= 100
      c.position.z = carZ[i]
    })
    BUBBLES_CAR.forEach((b, i) => {
      const el = bubbleEls.current[i]
      if (!el) return
      const v = smooth(b.at, b.at + 0.025, d) * (1 - smooth(DRIVE.win - 0.02, DRIVE.win + 0.01, d))
      el.style.opacity = String(v)
      el.style.transform = `translate(-50%, -100%) translateY(${(1 - v) * 14}px)`
    })
  })
  return (
    <group ref={root} position={[TRAFFIC_X, 0, 0]}>
      {/* Sadece trafik sahnesindeyken yanar (ışıklar tüm sahneyi etkiler). */}
      <hemisphereLight ref={sky} args={['#dfe8ff', '#3a3530', 0]} />
      <directionalLight ref={sun} position={[6, 12, 4]} intensity={0} />
      {/* Yol, kaldırımlar */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -40]} receiveShadow>
        <planeGeometry args={[11, 260]} />
        <meshStandardMaterial color="#2c2d33" roughness={0.9} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 7.5, 0.1, -40]} receiveShadow>
          <boxGeometry args={[4, 0.2, 260]} />
          <meshStandardMaterial color="#b9b6b0" roughness={0.95} />
        </mesh>
      ))}
      {/* Geriye akan şehir: şerit çizgileri ve binalar */}
      <group ref={world}>
        {Array.from({ length: 22 }, (_, i) => [-1.75, 1.75].map((x) => (
          <mesh key={`${i}${x}`} position={[x, 0.02, 0]} userData={{ z0: -92 + i * 6 }} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.15, 2.6]} />
            <meshBasicMaterial color="#e8e8e8" />
          </mesh>
        )))}
        {BUILDINGS.map((b, i) => (
          <mesh key={i} position={[b.side * (12 + b.w / 2), b.h / 2, 0]} userData={{ z0: b.z }} castShadow>
            <boxGeometry args={[b.w, b.h, 9]} />
            <meshStandardMaterial color={b.color} roughness={0.85} />
          </mesh>
        ))}
      </group>
      {/* Diğer 4 araç: kendi hızlarında anlık akar */}
      <group ref={others}>
        {OTHER_CARS.map((c, i) => (
          <group key={i} position={[c.lane, 0, c.z]}><ToggCar color={c.color} /></group>
        ))}
      </group>
      {/* Bizim Togg: şoför sensin, yolcu kaldırımdan biner */}
      <group position={[OUR_LANE, 0, 0]}>
        <ToggCar color="#c8102e" />
        <AvatarModel avatar={PLAYER_AVATAR} status="solving" position={[-0.42, 0.25, 0.25]} rotation={[0, 0, 0]} />
        <WalkingAvatar phases={phases} avatar={PASSENGER} plan={plan} />
        {BUBBLES_CAR.map((b, i) => (
          <Html key={i} position={b.pos} zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
            <div ref={(el) => { bubbleEls.current[i] = el }} style={{ opacity: 0, width: 'max-content', maxWidth: 260, padding: '10px 16px', fontSize: 15, lineHeight: 1.35, borderRadius: 20, boxShadow: '0 12px 40px -12px rgba(0,0,0,.5)', fontFamily: '"Geist Variable", system-ui, sans-serif', background: b.me ? 'var(--glow,#4f8dff)' : '#fff', color: b.me ? '#fff' : '#14102a', fontWeight: b.me ? 600 : 400 }}>
              <div style={{ fontSize: 11, opacity: 0.65, marginBottom: 2 }}>{b.who}</div>{b.text}
            </div>
          </Html>
        ))}
      </group>
    </group>
  )
}
const BUBBLES_CAR = [
  { at: DRIVE.bubbles[0], who: 'Deniz', me: false, text: 'Quick! How do you say "sağa dön"?', pos: [0.6, 2.3, 0] as [number, number, number] },
  { at: DRIVE.bubbles[1], who: 'Sen', me: true, text: 'Turn right at the next light!', pos: [-0.6, 2.3, 0] as [number, number, number] },
  { at: DRIVE.bubbles[2], who: 'Deniz', me: false, text: 'Correct! 1 – 0 for you 🏁', pos: [0.6, 2.3, 0] as [number, number, number] },
]

/** Trafik sahnesinde kamera bizim arabayı izler. */
const DRIVE_SHOTS: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, new THREE.Vector3(3.2, 3.2, 8), new THREE.Vector3(0, 0.9, -4)], // arkadan takip
  [0.28, new THREE.Vector3(5.5, 2.2, 2.5), new THREE.Vector3(0.6, 0.9, -0.5)], // durakta yandan
  [0.52, new THREE.Vector3(5.5, 2.2, 2.5), new THREE.Vector3(0.6, 0.9, -0.5)],
  [0.6, new THREE.Vector3(2.2, 5.2, 4.6), new THREE.Vector3(0, 0.9, -0.6)], // cam tavandan içerisi
  [0.82, new THREE.Vector3(2.2, 5.2, 4.6), new THREE.Vector3(0, 0.9, -0.6)],
  [1, new THREE.Vector3(2.6, 3.6, 9), new THREE.Vector3(0, 0.9, -6)], // uzaklaşırken
]
const drivePos = new THREE.Vector3(), driveLook = new THREE.Vector3()
function driveCamera(d: number) {
  let i = 0
  while (i < DRIVE_SHOTS.length - 2 && d > DRIVE_SHOTS[i + 1][0]) i++
  const t = smooth(DRIVE_SHOTS[i][0], DRIVE_SHOTS[i + 1][0], d)
  drivePos.lerpVectors(DRIVE_SHOTS[i][1], DRIVE_SHOTS[i + 1][1], t).add(ourCarWorld)
  driveLook.lerpVectors(DRIVE_SHOTS[i][2], DRIVE_SHOTS[i + 1][2], t).add(ourCarWorld)
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// Hikâye kamerası: oda ekranın sağında kalır, metin sola nefes alır.
const STORY: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, V(3.0, 2.15, 2.9), V(-1.15, 1.0, -1.15)],
  [0.22, V(2.6, 2.1, 2.6), V(-1.1, 0.9, -1.5)],
  [0.31, V(1.4, 1.6, 1.2), V(-0.6, 0.95, -1.3)],
  [0.42, V(2.1, 1.7, 1.9), V(0.0, 1.1, -1.0)],
  [0.6, V(2.0, 1.65, 1.7), V(0.05, 1.15, -1.0)],
  [0.7, V(2.5, 2.4, 2.3), V(-0.1, 1.5, -1.2)],
  [0.8, V(1.3, 1.6, 0.7), V(-0.5, 1.05, -1.75)],
  [1, V(1.15, 1.55, 0.55), V(-0.5, 1.05, -1.75)],
]
const RING_CAM = { pos: V(0, 3.4, 11), look: V(0, 1.4, 0) }
const SEATS_CAM = { pos: V(0, 10, 17), look: V(0, 2.2, -1.2) }
const DUEL_CAM = { pos: V(3.2, 3.6, 3.6), look: V(0, 0.9, -1.1) }
// Oda sahnesinde kamera olayın olduğu masaya gider: [başla, bitir, konum, bakış]
const ODA_SHOTS: [number, number, THREE.Vector3, THREE.Vector3][] = [
  [0.27, 0.45, V(SEAT_GAP + 0.6, 2.6, 4.2), V(SEAT_GAP + 0.1, 1.5, -1.6)], // Mert ve neon
  [0.46, 0.61, V(2.7, 4.2, 8.5), V(2.7, 2.2, -1.2)], // tepki uçuşu
  [0.62, 0.75, V(-SEAT_GAP + 0.4, 2.8, 4.6), V(-SEAT_GAP - 0.2, 1.7, -1.4)], // Zeynep'in daveti
]

/** Kamera üç durağı ağırlıklı karıştırır; bölüm geçişlerinde sıçrama olmaz. */
function CameraRig({ phases }: { phases: PhasesRef }) {
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const cur = useMemo(() => V(-1.15, 1.0, -1.15), [])
  useFrame(({ camera, pointer }, dt) => {
    const { story, ring, seats, drive } = phases.current
    let i = 0
    while (i < STORY.length - 2 && story > STORY[i + 1][0]) i++
    const st = smooth(STORY[i][0], STORY[i + 1][0], story)
    pos.lerpVectors(STORY[i][1], STORY[i + 1][1], st)
    look.lerpVectors(STORY[i][2], STORY[i + 1][2], st)
    const r = ringPresence(ring)
    pos.lerp(RING_CAM.pos, r)
    look.lerp(RING_CAM.look, r)
    // Kamera geri çekilmeyi komşular belirmeden önce bitirir.
    const s = smooth(0, 0.15, seats)
    pos.lerp(SEATS_CAM.pos, s)
    look.lerp(SEATS_CAM.look, s)
    for (const [a0, a1, sp, sl] of ODA_SHOTS) {
      const w = smooth(a0, a0 + 0.04, seats) * (1 - smooth(a1 - 0.03, a1, seats))
      pos.lerp(sp, w)
      look.lerp(sl, w)
    }
    const d = smooth(ODA.duel[0], ODA.duel[1], seats)
    pos.lerp(DUEL_CAM.pos, d)
    look.lerp(DUEL_CAM.look, d)
    const dv = drivePresence(drive)
    if (dv > 0) {
      driveCamera(drive)
      pos.lerp(drivePos, dv)
      look.lerp(driveLook, dv)
    }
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
      camera={{ position: [3.0, 2.15, 2.9], fov: 40 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, alpha: true }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden
    >
      <PhaseSmoother target={phases} out={smoothed} reduced={reduced} />
      {/* Stüdyo sahnesi: dioramanın etrafındaki boşluk ufka doğru sisle kararan bir zeminle dolar. */}
      <fog attach="fog" args={['#0b0a14', 9, 34]} />
      <StudioFloor phases={smoothed} />
      <hemisphereLight args={['#c9c3ff', '#1b1626', 0.35]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 3]} intensity={1.4} castShadow />
      <Suspense fallback={null}>
        <Environment preset="apartment" />
        {/* Karakterler ve coinler odanın içinde: oda küçülürken onlar da birlikte küçülür. */}
        <StoryRoom phases={smoothed}>
          <Characters phases={smoothed} />
          <CoinBurst phases={smoothed} />
        </StoryRoom>
        <ContactShadows position={[0, -0.11, -1]} opacity={0.55} scale={40} blur={2.4} far={4} />
      </Suspense>
      <Suspense fallback={null}>
        <AreaRing phases={smoothed} />
      </Suspense>
      <Suspense fallback={null}>
        <Traffic phases={smoothed} />
      </Suspense>
      <CameraRig phases={smoothed} />
    </Canvas>
  )
}

useGLTF.preload(ROOM_BASE)
DROPS.forEach(([url]) => useGLTF.preload(url))
