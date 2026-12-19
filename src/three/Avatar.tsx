import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useAnimations, useGLTF } from '@react-three/drei'
import { SafeEnvironment } from './SafeEnvironment.tsx'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Avatar } from '@/types'
import { applyGltfOutfitVisibility, pickAnimationClipName, resolveAvatarAppearance } from './avatarUtils.ts'
import type { DuelAvatarStatus } from './duel/duelUtils.ts'
import { useModelAvailable } from './ModelLoader.tsx'

const AVATAR_GLB_URL = '/models/avatar/avatar.glb'

export interface AvatarModelProps {
  avatar?: Avatar
  status?: DuelAvatarStatus
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  dimmed?: boolean
  lowDetail?: boolean
  hideHeadAccessories?: boolean
}

function ProceduralSeatedAvatar({
  avatar,
  status = 'idle',
  dimmed = false,
  lowDetail = false,
  hideHeadAccessories = false,
}: {
  avatar?: Avatar
  status?: DuelAvatarStatus
  dimmed?: boolean
  lowDetail?: boolean
  hideHeadAccessories?: boolean
}) {
  const appearance = useMemo(() => resolveAvatarAppearance(avatar), [avatar])
  const torsoRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) return

    if (status === 'solving' || status === 'duel') {
      const speed = status === 'duel' ? 18 : 14
      if (torsoRef.current) {
        torsoRef.current.rotation.x = 0.14 + Math.sin(t * 3.5) * 0.02
      }
      if (headRef.current) {
        headRef.current.rotation.x = 0.15 + Math.sin(t * 2.5) * 0.04
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.95 + Math.sin(t * speed) * 0.18
        leftArmRef.current.rotation.z = 0
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.95 + Math.cos(t * speed) * 0.18
        rightArmRef.current.rotation.z = 0
      }
    } else if (status === 'celebrate') {
      if (torsoRef.current) {
        torsoRef.current.rotation.x = Math.sin(t * 5) * 0.06
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 4) * 0.15
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -2.4 + Math.sin(t * 8) * 0.25
        leftArmRef.current.rotation.z = 0.25
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -2.4 + Math.cos(t * 8) * 0.25
        rightArmRef.current.rotation.z = -0.25
      }
    } else if (status === 'applaud') {
      if (torsoRef.current) {
        torsoRef.current.rotation.x = 0.05
      }
      if (headRef.current) {
        headRef.current.rotation.x = Math.sin(t * 3) * 0.06
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -1.1
        leftArmRef.current.rotation.z = -0.35 + Math.abs(Math.sin(t * 10)) * 0.28
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -1.1
        rightArmRef.current.rotation.z = 0.35 - Math.abs(Math.sin(t * 10)) * 0.28
      }
    } else {
      if (torsoRef.current) {
        torsoRef.current.rotation.x = 0.02 + Math.sin(t * 1.6) * 0.015
      }
      if (headRef.current) {
        headRef.current.rotation.x = Math.sin(t * 1.2) * 0.03
        headRef.current.rotation.y = Math.sin(t * 0.7) * 0.06
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.35 + Math.sin(t * 1.4) * 0.04
        leftArmRef.current.rotation.z = 0
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.35 - Math.sin(t * 1.4) * 0.04
        rightArmRef.current.rotation.z = 0
      }
    }
  })

  const opacity = dimmed ? 0.35 : 1
  const transparent = dimmed

  return (
    <group>
      {/* Pelvis / seated base */}
      <mesh position={[0, 0.49, 0]} castShadow>
        <boxGeometry args={[0.3, 0.1, 0.24]} />
        <meshStandardMaterial
          color={appearance.bottomColor}
          roughness={0.7}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Seated thighs & lower legs */}
      {([-0.085, 0.085] as const).map((x) => (
        <group key={x} position={[x, 0.47, -0.1]}>
          <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
            <meshStandardMaterial
              color={appearance.bottomColor}
              roughness={0.7}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, -0.2, -0.24]} castShadow>
            <capsuleGeometry args={[0.05, 0.26, 6, 10]} />
            <meshStandardMaterial
              color={appearance.bottomColor}
              roughness={0.7}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, -0.38, -0.28]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.18]} />
            <meshStandardMaterial
              color={appearance.shoesColor}
              roughness={0.45}
              metalness={appearance.shoesColor === '#f59e0b' ? 0.5 : 0.1}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>
      ))}

      {/* Upper body */}
      <group ref={torsoRef} position={[0, 0.54, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.34, 0.42, 0.22]} />
          <meshStandardMaterial
            color={appearance.topColor}
            roughness={appearance.topVariant === 'leather-jacket' ? 0.35 : 0.72}
            metalness={appearance.topVariant === 'leather-jacket' ? 0.35 : 0.05}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>

        {/* Hoodie collar detail */}
        {appearance.topVariant === 'hoodie' && (
          <mesh position={[0, 0.42, 0.03]} castShadow>
            <torusGeometry args={[0.12, 0.04, 8, 16]} />
            <meshStandardMaterial
              color={appearance.topColor}
              roughness={0.8}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        )}

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.22, 0.36, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.26, 6, 10]} />
            <meshStandardMaterial
              color={appearance.topColor}
              roughness={0.65}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial
              color="#eab696"
              roughness={0.6}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.22, 0.36, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.26, 6, 10]} />
            <meshStandardMaterial
              color={appearance.topColor}
              roughness={0.65}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial
              color="#eab696"
              roughness={0.6}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          {appearance.accessories.watch && (
            <mesh position={[0, -0.28, 0]}>
              <torusGeometry args={[0.048, 0.012, 8, 14]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
            </mesh>
          )}
        </group>

        {/* Head + Hair + Accessories */}
        <group ref={headRef} position={[0, 0.56, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.145, 18, 18]} />
            <meshStandardMaterial
              color="#eab696"
              roughness={0.55}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>

          {/* Hair */}
          {!hideHeadAccessories && (
            <>
              <mesh position={[0, 0.06, 0.01]} castShadow>
                <sphereGeometry
                  args={[
                    appearance.hairVariant === 'curly' ? 0.162 : 0.15,
                    16,
                    16,
                    0,
                    Math.PI * 2,
                    0,
                    Math.PI * 0.62,
                  ]}
                />
                <meshStandardMaterial
                  color={appearance.hairColor}
                  roughness={0.85}
                  transparent={transparent}
                  opacity={opacity}
                />
              </mesh>
              {appearance.hairVariant === 'long' && (
                <mesh position={[0, -0.06, 0.09]} castShadow>
                  <boxGeometry args={[0.25, 0.24, 0.1]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.85} />
                </mesh>
              )}
              {appearance.hairVariant === 'bun' && (
                <mesh position={[0, 0.18, 0.07]} castShadow>
                  <sphereGeometry args={[0.065, 12, 12]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.85} />
                </mesh>
              )}
            </>
          )}

          {/* Glasses */}
          {!lowDetail && !hideHeadAccessories && appearance.accessories.glasses && (
            <group position={[0, 0.01, -0.14]}>
              <mesh position={[-0.05, 0, 0]}>
                <torusGeometry args={[0.032, 0.007, 8, 16]} />
                <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
              </mesh>
              <mesh position={[0.05, 0, 0]}>
                <torusGeometry args={[0.032, 0.007, 8, 16]} />
                <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
              </mesh>
            </group>
          )}

          {/* Cap */}
          {!hideHeadAccessories && appearance.accessories.cap && (
            <group position={[0, 0.11, -0.02]}>
              <mesh>
                <sphereGeometry args={[0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                <meshStandardMaterial color="#ef4444" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, -0.14]} rotation={[-0.15, 0, 0]}>
                <boxGeometry args={[0.18, 0.02, 0.12]} />
                <meshStandardMaterial color="#dc2626" roughness={0.6} />
              </mesh>
            </group>
          )}

          {/* Headphones */}
          {!lowDetail && !hideHeadAccessories && appearance.accessories.headphones && (
            <group>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.16, 0.015, 8, 20, Math.PI]} />
                <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.3} />
              </mesh>
              <mesh position={[-0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.05, 0.05, 0.04, 14]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} />
              </mesh>
              <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.05, 0.05, 0.04, 14]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} />
              </mesh>
            </group>
          )}

          {/* Crown */}
          {!hideHeadAccessories && appearance.accessories.crown && (
            <mesh position={[0, 0.19, 0]}>
              <cylinderGeometry args={[0.1, 0.08, 0.08, 6]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  )
}

function RiggedGltfAvatar({
  avatar,
  status = 'idle',
  hideHeadAccessories = false,
}: {
  avatar?: Avatar
  status?: DuelAvatarStatus
  hideHeadAccessories?: boolean
}) {
  const gltf = useGLTF(AVATAR_GLB_URL, true, true)
  const groupRef = useRef<THREE.Group>(null)
  const cloned = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene])
  const { actions, names } = useAnimations(gltf.animations, groupRef)

  // Çizimden önce: yoksa bir kare boyunca bütün kıyafetler üst üste görünür.
  useLayoutEffect(() => {
    applyGltfOutfitVisibility(cloned, avatar, { hideHeadAccessories })
  }, [cloned, avatar, hideHeadAccessories])

  useEffect(() => {
    const clipName = pickAnimationClipName(names, status)
    if (!clipName || !actions[clipName]) return
    const action = actions[clipName]!
    action.reset().fadeIn(0.25).play()
    return () => {
      action.fadeOut(0.2)
    }
  }, [actions, names, status])

  return (
    <group ref={groupRef}>
      <primitive object={cloned} />
    </group>
  )
}

class AvatarBoundary extends Component<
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
  override componentDidCatch(_error: Error, _info: ErrorInfo) {}
  override render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

export function AvatarModel({
  avatar,
  status = 'idle',
  position = [0, 0, 0.6],
  rotation = [0, 0, 0],
  scale = 1,
  dimmed = false,
  lowDetail = false,
  hideHeadAccessories = false,
}: AvatarModelProps) {
  const hasGltf = useModelAvailable(AVATAR_GLB_URL)
  const fallback = (
    <ProceduralSeatedAvatar
      avatar={avatar}
      status={status}
      dimmed={dimmed}
      lowDetail={lowDetail}
      hideHeadAccessories={hideHeadAccessories}
    />
  )

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {hasGltf ? (
        <AvatarBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <RiggedGltfAvatar
              avatar={avatar}
              status={status}
              hideHeadAccessories={hideHeadAccessories}
            />
          </Suspense>
        </AvatarBoundary>
      ) : (
        fallback
      )}
    </group>
  )
}

export function AvatarPreview({
  avatar,
  status = 'idle',
  className = 'h-80 w-full',
}: {
  avatar?: Avatar
  status?: 'idle' | 'solving'
  className?: string
}) {
  return (
    <div className={className}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.5, 0.95, -2.3], fov: 42 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={['#1b152c']} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[2, 4, -3]} intensity={0.7} castShadow />
        <Suspense fallback={null}>
          <SafeEnvironment preset="studio" environmentIntensity={0.5} />
          <AvatarModel
            avatar={avatar}
            status={status}
            position={[0, -0.5, 0]}
            rotation={[0, 0, 0]}
          />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={1.1}
          maxDistance={2.8}
          target={[0, 0.18, 0]}
        />
      </Canvas>
    </div>
  )
}
