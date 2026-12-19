import type { Object3D } from 'three'
import type { Avatar } from '../types/index.ts'

export type HairVariant = 'short' | 'long' | 'curly' | 'bun'
export type TopVariant = 'tshirt' | 'hoodie' | 'shirt' | 'leather-jacket'

export interface AvatarAppearance {
  hairVariant: HairVariant
  hairColor: string
  topVariant: TopVariant
  topColor: string
  bottomColor: string
  shoesColor: string
  accessories: {
    glasses: boolean
    cap: boolean
    headphones: boolean
    watch: boolean
    crown: boolean
  }
}

const KNOWN_OUTFIT_PREFIXES = ['hair-', 'top-', 'bottom-', 'shoes-', 'acc-']

export function resolveAvatarAppearance(avatar?: Avatar): AvatarAppearance {
  const hairId = avatar?.hair ?? 'hair-short'
  const outfit = new Set(avatar?.outfitIds ?? [])

  let hairVariant: HairVariant = 'short'
  if (hairId === 'hair-long') hairVariant = 'long'
  else if (hairId === 'hair-curly') hairVariant = 'curly'
  else if (hairId === 'hair-bun') hairVariant = 'bun'

  let topVariant: TopVariant = 'tshirt'
  let topColor = '#3b82f6'
  if (outfit.has('top-hoodie')) {
    topVariant = 'hoodie'
    topColor = '#6366f1'
  } else if (outfit.has('top-shirt')) {
    topVariant = 'shirt'
    topColor = '#e2e8f0'
  } else if (outfit.has('top-leather-jacket')) {
    topVariant = 'leather-jacket'
    topColor = '#1f2937'
  }

  let bottomColor = '#1e3a8a'
  if (outfit.has('bottom-shorts')) bottomColor = '#64748b'
  else if (outfit.has('bottom-cargo')) bottomColor = '#3f6212'

  let shoesColor = '#f8fafc'
  if (outfit.has('shoes-boots')) shoesColor = '#78350f'
  else if (outfit.has('shoes-gold-sneakers')) shoesColor = '#f59e0b'

  return {
    hairVariant,
    hairColor: '#27201c',
    topVariant,
    topColor,
    bottomColor,
    shoesColor,
    accessories: {
      glasses: outfit.has('acc-glasses'),
      cap: outfit.has('acc-cap'),
      headphones: outfit.has('acc-headphones'),
      watch: outfit.has('acc-watch'),
      crown: outfit.has('acc-crown'),
    },
  }
}

export function pickAnimationClipName(
  clipNames: string[],
  status: 'idle' | 'solving' | 'duel' | 'celebrate' | 'applaud',
): string | null {
  if (clipNames.length === 0) return null

  const targets =
    status === 'solving' || status === 'duel'
      ? ['typing', 'solving', 'work', 'idle', 'sit']
      : status === 'celebrate'
        ? ['celebrate', 'cheer', 'win', 'idle', 'sit']
        : status === 'applaud'
          ? ['applaud', 'clap', 'cheer', 'idle', 'sit']
          : ['idle', 'sit', 'typing']

  for (const needle of targets) {
    const found = clipNames.find((name) => name.toLowerCase().includes(needle))
    if (found) return found
  }
  return clipNames[0] ?? null
}

const HEAD_OVERLAY_IDS = new Set([
  'acc-glasses',
  'acc-cap',
  'acc-headphones',
  'acc-crown',
])

export function applyGltfOutfitVisibility(
  root: Object3D,
  avatar?: Avatar,
  options?: { hideHeadAccessories?: boolean },
): void {
  const activeIds = new Set<string>([
    avatar?.hair ?? 'hair-short',
    ...(avatar?.outfitIds ?? []),
  ])
  const hideHead = options?.hideHeadAccessories ?? false

  root.traverse((node) => {
    const name = node.name
    if (!name) return
    const isVariantMesh = KNOWN_OUTFIT_PREFIXES.some((prefix) =>
      name.startsWith(prefix),
    )
    if (isVariantMesh) {
      if (hideHead && (name.startsWith('hair-') || HEAD_OVERLAY_IDS.has(name))) {
        node.visible = false
      } else {
        node.visible = activeIds.has(name)
      }
    }
  })
}
