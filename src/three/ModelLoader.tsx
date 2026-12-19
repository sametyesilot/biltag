import { Component, Suspense, useEffect, useMemo, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Object3D } from 'three'
import type { AreaDef, Rarity } from '@/types'
import { getRarityAccentColor, isValidGlbResponse } from './areaSceneUtils.ts'
import { collectAreaModelUrls } from './performanceUtils.ts'

const DRACO_DECODER_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
let decoderPathConfigured = false

function ensureDracoDecoderPath(): void {
  if (decoderPathConfigured) return
  if (typeof useGLTF?.setDecoderPath === 'function') {
    useGLTF.setDecoderPath(DRACO_DECODER_PATH)
    decoderPathConfigured = true
  }
}

const availabilityCache = new Map<string, Promise<boolean>>()
const preloadedUrls = new Set<string>()

export function checkModelAvailable(url: string): Promise<boolean> {
  const existing = availabilityCache.get(url)
  if (existing) return existing

  const probe = fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return false
      return isValidGlbResponse(res.headers.get('content-type'))
    })
    .catch(() => false)

  availabilityCache.set(url, probe)
  return probe
}

export async function preloadVerifiedModel(url?: string): Promise<void> {
  if (!url || preloadedUrls.has(url)) return
  const available = await checkModelAvailable(url)
  if (!available) return
  preloadedUrls.add(url)
  ensureDracoDecoderPath()
  useGLTF.preload(url, true, true)
}

export function preloadAreaModels(areaDef: AreaDef): void {
  const urls = collectAreaModelUrls(areaDef)
  for (const url of urls) {
    void preloadVerifiedModel(url)
  }
  void preloadVerifiedModel('/models/avatar/avatar.glb')
}

export function useModelAvailable(url?: string): boolean {
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    if (!url) {
      setAvailable(false)
      return
    }
    let cancelled = false
    checkModelAvailable(url).then((ok) => {
      if (!cancelled) setAvailable(ok)
    })
    return () => {
      cancelled = true
    }
  }, [url])

  return available
}

interface BoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

interface BoundaryState {
  hasError: boolean
}

class ModelErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully fall back to placeholder mesh when a GLB fails to decode.
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function LoadedGltfMesh({
  url,
  castShadow = true,
  receiveShadow = true,
  dimmed = false,
  hiddenNodes = [],
  tints,
}: {
  url: string
  castShadow?: boolean
  receiveShadow?: boolean
  dimmed?: boolean
  hiddenNodes?: string[]
  tints?: Record<string, string>
}) {
  ensureDracoDecoderPath()
  const gltf = useGLTF(url, true, true)
  const hiddenKey = hiddenNodes.join('|')
  const tintKey = tints ? JSON.stringify(tints) : ''
  const { cloned, clonedMaterials } = useMemo(() => {
    const hiddenSet = new Set(hiddenKey ? hiddenKey.split('|') : [])
    const copy: Object3D = gltf.scene.clone(true)
    const createdMats: THREE.Material[] = []
    copy.traverse((node) => {
      if (node.name && hiddenSet.has(node.name)) {
        node.visible = false
      }
      if (node instanceof THREE.Mesh) {
        node.castShadow = castShadow
        node.receiveShadow = receiveShadow
        const tint = tints && !Array.isArray(node.material) && tints[node.material.name.replace(/\.\d+$/, '')]
        if (tint) {
          const m = (node.material as THREE.MeshStandardMaterial).clone()
          m.color.set(tint)
          createdMats.push(m)
          node.material = m
        }
        if (dimmed && node.material) {
          if (Array.isArray(node.material)) {
            node.material = node.material.map((m) => {
              const clonedMat = m.clone()
              clonedMat.transparent = true
              clonedMat.opacity = 0.35
              createdMats.push(clonedMat)
              return clonedMat
            })
          } else {
            const clonedMat = node.material.clone()
            clonedMat.transparent = true
            clonedMat.opacity = 0.35
            createdMats.push(clonedMat)
            node.material = clonedMat
          }
        }
      }
    })
    return { cloned: copy, clonedMaterials: createdMats }
  }, [gltf.scene, castShadow, receiveShadow, dimmed, hiddenKey, tintKey])

  useEffect(() => {
    return () => {
      for (const mat of clonedMaterials) {
        mat.dispose()
      }
    }
  }, [clonedMaterials])

  return <primitive object={cloned} />
}

export function BaseAreaPlaceholder({ dimmed = false }: { dimmed?: boolean }) {
  const opacity = dimmed ? 0.32 : 1
  const transparent = dimmed

  return (
    <group>
      {/* Floor pad */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[4.4, 0.04, 3.6]} />
        <meshStandardMaterial
          color={dimmed ? '#1e293b' : '#263042'}
          roughness={0.85}
          metalness={0.05}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 1.35, -1.65]} receiveShadow>
        <boxGeometry args={[4.4, 2.7, 0.08]} />
        <meshStandardMaterial
          color={dimmed ? '#1f2937' : '#334155'}
          roughness={0.9}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Desk surface */}
      <mesh position={[0, 0.72, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.06, 0.9]} />
        <meshStandardMaterial
          color={dimmed ? '#475569' : '#92623a'}
          roughness={0.6}
          metalness={0.08}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {/* Desk legs */}
      {([-0.82, 0.82] as const).map((x) =>
        ([-0.58, 0.18] as const).map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.35, z]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 0.7, 0.06]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.4}
              metalness={0.5}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        )),
      )}

      {/* Simple seat / chair base */}
      <mesh position={[0, 0.44, 0.62]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.06, 0.48]} />
        <meshStandardMaterial
          color={dimmed ? '#334155' : '#475569'}
          roughness={0.7}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>
      <mesh position={[0, 0.22, 0.62]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.44, 12]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.7}
          roughness={0.3}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>
    </group>
  )
}

export function ItemPlaceholder({
  rarity = 'common',
  category = 'props',
  highlighted = false,
  dimmed = false,
}: {
  rarity?: Rarity
  category?: string
  highlighted?: boolean
  dimmed?: boolean
}) {
  const accent = getRarityAccentColor(rarity)
  const size: [number, number, number] =
    category === 'screen'
      ? [0.56, 0.36, 0.06]
      : category === 'lighting'
        ? [0.22, 0.36, 0.22]
        : category === 'plant'
          ? [0.26, 0.42, 0.26]
          : category === 'wall-decor'
            ? [0.65, 0.45, 0.04]
            : [0.32, 0.22, 0.26]

  return (
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={accent}
        emissive={highlighted ? accent : '#000000'}
        emissiveIntensity={highlighted ? 0.45 : 0}
        roughness={0.45}
        metalness={0.2}
        transparent={dimmed}
        opacity={dimmed ? 0.35 : 1}
      />
    </mesh>
  )
}

export function SafeModel({
  url,
  fallbackUrl,
  fallback,
  castShadow = true,
  receiveShadow = true,
  dimmed = false,
  hiddenNodes = [],
  tints,
}: {
  tints?: Record<string, string>
  url?: string
  fallbackUrl?: string
  fallback: ReactNode
  castShadow?: boolean
  receiveShadow?: boolean
  dimmed?: boolean
  hiddenNodes?: string[]
}) {
  const primaryAvailable = useModelAvailable(url)
  const backupAvailable = useModelAvailable(
    !primaryAvailable ? fallbackUrl : undefined,
  )

  const resolvedUrl = primaryAvailable
    ? url
    : backupAvailable
      ? fallbackUrl
      : undefined

  if (!resolvedUrl) {
    return <>{fallback}</>
  }

  return (
    <ModelErrorBoundary key={resolvedUrl} fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGltfMesh
          url={resolvedUrl}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          dimmed={dimmed}
          hiddenNodes={hiddenNodes}
          tints={tints}
        />
      </Suspense>
    </ModelErrorBoundary>
  )
}
