import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {
  getMentorTriggerSnapshot,
  pickMentorClipName,
  resolveMentorPlacement,
  subscribeMentorTrigger,
  triggerMentorAction,
} from './mentorCharacterUtils.ts'
import type { MentorAction } from './mentorCharacterUtils.ts'
import { useModelAvailable } from './ModelLoader.tsx'

const MENTOR_GLB_URL = '/models/mentor.glb'
const MENTOR_CUTE_GLB_URL = '/models/mentor-cute.glb'

export function useMentorTrigger() {
  const snapshot = useSyncExternalStore(
    subscribeMentorTrigger,
    getMentorTriggerSnapshot,
    getMentorTriggerSnapshot,
  )
  return {
    ...snapshot,
    triggerMentorAction,
  }
}

function ProceduralMentor({
  action,
  cute,
  dimmed,
}: {
  action: MentorAction
  cute: boolean
  dimmed: boolean
}) {
  const rootRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const armRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const t = clock.getElapsedTime()
    if (rootRef.current) {
      const floatSpeed = action === 'idle' ? 1.8 : 4.2
      const floatAmp = action === 'idle' ? 0.03 : 0.06
      rootRef.current.position.y = Math.sin(t * floatSpeed) * floatAmp
    }
    if (headRef.current) {
      headRef.current.rotation.x =
        action === 'talk' ? Math.sin(t * 9) * 0.12 : Math.sin(t * 1.4) * 0.04
      headRef.current.rotation.y =
        action === 'point' ? -0.25 : Math.sin(t * 0.9) * 0.08
    }
    if (armRef.current) {
      armRef.current.rotation.z =
        action === 'point'
          ? 0.95 + Math.sin(t * 5) * 0.1
          : action === 'talk'
            ? 0.35 + Math.sin(t * 6) * 0.18
            : Math.sin(t * 1.6) * 0.06
    }
  })

  const bodyColor = cute ? '#f472b6' : '#6366f1'
  const accentColor = cute ? '#fde047' : '#38bdf8'
  const opacity = dimmed ? 0.35 : 1

  return (
    <group ref={rootRef}>
      {/* Pedestal shadow ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.28, 24]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={action === 'idle' ? 0.28 : 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Body */}
      <mesh position={[0, cute ? 0.48 : 0.56, 0]} castShadow>
        {cute ? (
          <sphereGeometry args={[0.24, 18, 18]} />
        ) : (
          <capsuleGeometry args={[0.17, 0.38, 8, 14]} />
        )}
        <meshStandardMaterial
          color={bodyColor}
          roughness={0.38}
          metalness={cute ? 0.1 : 0.35}
          transparent={dimmed}
          opacity={opacity}
        />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[0, cute ? 0.84 : 1.0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[cute ? 0.2 : 0.16, 18, 18]} />
          <meshStandardMaterial
            color={cute ? '#fbcfe8' : '#e0e7ff'}
            roughness={0.35}
            transparent={dimmed}
            opacity={opacity}
          />
        </mesh>

        {/* Expressive Eyes / Visor */}
        {cute ? (
          <>
            <mesh position={[-0.065, 0.02, 0.17]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0.065, 0.02, 0.17]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            {/* Cute Ears / Antennae */}
            <mesh position={[-0.1, 0.21, 0]} rotation={[0, 0, 0.25]}>
              <capsuleGeometry args={[0.03, 0.1, 6, 8]} />
              <meshStandardMaterial color="#f472b6" />
            </mesh>
            <mesh position={[0.1, 0.21, 0]} rotation={[0, 0, -0.25]}>
              <capsuleGeometry args={[0.03, 0.1, 6, 8]} />
              <meshStandardMaterial color="#f472b6" />
            </mesh>
          </>
        ) : (
          <mesh position={[0, 0.01, 0.135]}>
            <boxGeometry args={[0.18, 0.06, 0.04]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={action === 'talk' ? 1.1 : 0.5}
              roughness={0.2}
            />
          </mesh>
        )}
      </group>

      {/* Pointing Arm */}
      <group ref={armRef} position={[0.22, cute ? 0.55 : 0.72, 0]}>
        <mesh position={[0.06, -0.06, 0.05]} rotation={[0.4, 0, -0.4]} castShadow>
          <capsuleGeometry args={[0.04, 0.18, 6, 10]} />
          <meshStandardMaterial
            color={accentColor}
            roughness={0.35}
            transparent={dimmed}
            opacity={opacity}
          />
        </mesh>
      </group>
    </group>
  )
}

function RiggedMentorGltf({
  url,
  action,
}: {
  url: string
  action: MentorAction
}) {
  const gltf = useGLTF(url, true, true)
  const groupRef = useRef<THREE.Group>(null)
  const cloned = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene])
  const { actions, names } = useAnimations(gltf.animations, groupRef)

  useEffect(() => {
    const clip = pickMentorClipName(names, action)
    if (!clip || !actions[clip]) return
    const act = actions[clip]!
    act.reset().fadeIn(0.2).play()
    return () => {
      act.fadeOut(0.2)
    }
  }, [actions, names, action])

  return (
    <group ref={groupRef}>
      <primitive object={cloned} />
    </group>
  )
}

class MentorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  override componentDidCatch(_err: Error, _info: ErrorInfo) {}
  override render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

export function MentorCharacter({
  kidsMode = false,
  dimmed = false,
  onClick,
}: {
  kidsMode?: boolean
  dimmed?: boolean
  onClick?: () => void
}) {
  const { action } = useMentorTrigger()
  const placement = resolveMentorPlacement(kidsMode)
  const cuteAvailable = useModelAvailable(kidsMode ? MENTOR_CUTE_GLB_URL : undefined)
  const mainAvailable = useModelAvailable(MENTOR_GLB_URL)
  const resolvedUrl = cuteAvailable
    ? MENTOR_CUTE_GLB_URL
    : mainAvailable
      ? MENTOR_GLB_URL
      : undefined

  const fallback = (
    <ProceduralMentor
      action={action}
      cute={placement.variant === 'cute'}
      dimmed={dimmed}
    />
  )

  return (
    <group
      position={placement.position}
      rotation={placement.rotation}
      scale={placement.scale}
      onClick={(e) => {
        e.stopPropagation()
        triggerMentorAction('talk')
        onClick?.()
      }}
    >
      {resolvedUrl ? (
        <MentorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <RiggedMentorGltf url={resolvedUrl} action={action} />
          </Suspense>
        </MentorBoundary>
      ) : (
        fallback
      )}
    </group>
  )
}
