import type { Avatar } from '../types/index.ts'

export const DEFAULT_AVATAR: Avatar = {
  hair: 'hair-short',
  outfitIds: ['top-tshirt', 'bottom-jeans', 'shoes-sneakers'],
}

const slotOf = (id: string) => id.split('-')[0]

/**
 * What the player is seen wearing. A new profile stores no clothes at all, so every missing part is
 * filled with the default one. Use this wherever an avatar is read: otherwise the same person is
 * dressed on one page and bare on another.
 */
export function wornAvatar(avatar?: Partial<Avatar> | null): Avatar {
  const worn = avatar?.outfitIds ?? []
  const slots = new Set(worn.map(slotOf))
  return {
    ...avatar,
    hair: avatar?.hair?.startsWith('hair-') ? avatar.hair : DEFAULT_AVATAR.hair,
    outfitIds: [...DEFAULT_AVATAR.outfitIds.filter((id) => !slots.has(slotOf(id))), ...worn],
  }
}
