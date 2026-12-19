import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Html, useAnimations, useGLTF } from '@react-three/drei'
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
  ['/models/items/room/gaming-chair.glb', [-0.35, 0, -0.95], [0, Math.PI, 0], 0.16],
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
  coins: [0.63, 0.72] as const,
  upgrade: 0.83,
}

const FRIEND_SEAT = new THREE.Vector3(0.75, 0, -0.75)
const FRIEND_DOOR = new THREE.Vector3(2.6, 0, -0.3)
// Sandalyenin içinden geçmemek için önden dolaşan yol: kapı → sandalyenin önü → oturma noktasının önü.
const FRIEND_PATH = [FRIEND_DOOR, new THREE.Vector3(1.45, 0, 0.35), new THREE.Vector3(0.15, 0, -0.62)]
const PATH_LEN = FRIEND_PATH.slice(1).reduce((sum, p, i) => sum + p.distanceTo(FRIEND_PATH[i]), 0)
function pointOnPath(w: number, out: THREE.Vector3) {
  let d = w * PATH_LEN
  for (let i = 1; i < FRIEND_PATH.length; i++) {
    const seg = FRIEND_PATH[i].distanceTo(FRIEND_PATH[i - 1])
    if (d <= seg || i === FRIEND_PATH.length - 1) {
      out.lerpVectors(FRIEND_PATH[i - 1], FRIEND_PATH[i], Math.min(1, d / seg))
      return Math.atan2(-(FRIEND_PATH[i].x - FRIEND_PATH[i - 1].x), -(FRIEND_PATH[i].z - FRIEND_PATH[i - 1].z))
    }
    d -= seg
  }
  return 0
}

/**
 * Emma kapıdan yürüyerek gelir (bacak/kol salınımı kodla), sandalyesinin önünde döner
 * ve oturma animasyonuna yumuşakça geçer.
 */
function WalkingFriend({ phases }: { phases: PhasesRef }) {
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
  const seated = useRef(false)
  const tmp = useMemo(() => new THREE.Vector3(), [])
  useMemo(() => applyGltfOutfitVisibility(scene, FRIEND_AVATAR), [scene])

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
  const armDir = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const foot = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const g = root.current
    if (!g) return
    const { story, ring, seats } = phases.current
    const [a, b] = BEATS.friendIn
    const hide = (1 - ringPresence(ring)) * (1 - smooth(0, 0.08, seats))
    g.visible = story > a - 0.005 && hide > 0.02
    // Yürü (yol boyunca) → oyuncuya dön → geri yaslanarak otur.
    const walkEnd = a + (b - a) * 0.62
    const turnEnd = a + (b - a) * 0.78
    const w = THREE.MathUtils.clamp((story - a) / (walkEnd - a), 0, 1)
    const walkYaw = pointOnPath(w, tmp) // avatar varsayılan olarak -z'ye bakar
    const turn = smooth(walkEnd, turnEnd, story)
    g.rotation.y = THREE.MathUtils.lerp(walkYaw, Math.PI / 2, turn)

    const sit = story >= turnEnd
    const action = actions.idle ?? actions.sit
    if (sit !== seated.current && action) {
      seated.current = sit
      if (sit) action.reset().fadeIn(0.35).play()
      else action.stop()
    }
    if (sit) {
      // Sandalyeye geriye doğru oturur.
      tmp.lerpVectors(FRIEND_PATH[FRIEND_PATH.length - 1], FRIEND_SEAT, smooth(turnEnd, b, story))
      g.position.set(tmp.x, 0, tmp.z)
      return
    }
    // Ayakta yürüyüş: önce oturuş pozundan dik duruşa, sonra adım salınımı.
    g.position.copy(tmp)
    rest.forEach((q, bone) => bone.quaternion.copy(q))
    g.updateMatrixWorld(true)
    h.aim(bones.tl, bones.sl, DOWN); h.aim(bones.sl, bones.fl, DOWN)
    h.aim(bones.tr, bones.sr, DOWN); h.aim(bones.sr, bones.fr, DOWN)
    right.set(1, 0, 0).applyQuaternion(g.quaternion)
    armDir.set(0, -1, 0)
    h.aim(bones.al, bones.fal, armDir); h.aim(bones.fal, bones.hl, armDir)
    h.aim(bones.ar, bones.far, armDir); h.aim(bones.far, bones.hr, armDir)
    const phase = w * 10 * Math.PI
    const amp = 0.42 * (1 - smooth(0.88, 1, w))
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
    if (Number.isFinite(minY)) g.position.y += -minY + 0.04 + Math.abs(Math.cos(phase)) * 0.02 * amp
  })
  return (
    <group ref={root}>
      <primitive object={scene} />
    </group>
  )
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
  const player = useRef<THREE.Group>(null)
  const friend = useRef<THREE.Group>(null)
  const bubbleEls = useRef<(HTMLDivElement | null)[]>([])
  useFrame(() => {
    const { story, ring, seats } = phases.current
    const hide = 1 - ringPresence(ring)
    const p = smooth(BEATS.playerIn[0], BEATS.playerIn[1], story) * hide
    if (player.current) {
      player.current.visible = p > 0.01
      player.current.scale.setScalar(Math.max(0.001, p))
      player.current.position.y = (1 - p) * 0.4
    }
    // Boş sandalye oyuncuyla birlikte belirir; Emma kapıdan yürüyüp ona oturur.
    if (friend.current) {
      const c = p * (1 - smooth(0, 0.08, seats))
      friend.current.visible = c > 0.01
      friend.current.scale.setScalar(Math.max(0.001, c))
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
      <group ref={player}>
        <AvatarModel avatar={PLAYER_AVATAR} status="solving" position={[-0.35, 0, -0.95]} rotation={[0, 0, 0]} />
      </group>
      <group ref={friend} position={[0.42, 0, -0.75]} rotation={[0, -Math.PI / 2, 0]}>
        <Model url="/models/items/room/office-chair.glb" />
      </group>
      <WalkingFriend phases={phases} />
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
    const t = smooth(ODA.duel[0] + 0.03, ODA.duel[1] + 0.02, seats) * (1 - ringPresence(ring))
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
    const d = smooth(ODA.duel[0], ODA.duel[1], seats) * (1 - smooth(0.97, 1, seats))
    // Düello: tüm masalar aşağı iner, yerine düello mekânı (Pizzacı) yükselir.
    if (self.current) {
      self.current.position.y = -d * 3
      self.current.scale.setScalar(Math.max(0.001, 1 - d * 0.6))
      self.current.visible = d < 0.98
    }
    const n = neighbours.current
    if (!n) return
    n.visible = seats > 0.01
    n.children.forEach((child, i) => {
      const order = Math.abs(NEIGHBOUR_SEATS[i]) - 1
      const t = smooth(0.03 + order * 0.07, 0.13 + order * 0.07, seats)
      child.position.set(NEIGHBOUR_SEATS[i] * SEAT_GAP, (1 - t) * -1.2 - d * 3, 0)
      child.scale.setScalar(Math.max(0.001, t * (1 - d * 0.6)))
      child.visible = d < 0.98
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
        <Model url={ROOM_BASE} />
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

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// Hikâye kamerası: oda ekranın sağında kalır, metin sola nefes alır.
const STORY: [number, THREE.Vector3, THREE.Vector3][] = [
  [0, V(4.4, 3.0, 4.4), V(-1.4, 0.8, -1.0)],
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
      <CameraRig phases={smoothed} />
    </Canvas>
  )
}

useGLTF.preload(ROOM_BASE)
DROPS.forEach(([url]) => useGLTF.preload(url))
