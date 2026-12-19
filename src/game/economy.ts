import type { AreaDef, ItemDef, Reward, UserArea, UserProfile } from '../types/index.ts'

export const MAX_AREA_TOKEN_BOOST = 0.25

export type EconomyError =
  | 'insufficient-coins'
  | 'insufficient-area-tokens'
  | 'item-locked'
  | 'invalid-price'
  | 'item-not-owned'
  | 'item-not-found'
  | 'slot-not-found'
  | 'category-not-accepted'
  | 'item-already-placed'

export type EconomyResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: EconomyError }

export type EconomyUser = Pick<UserProfile, 'coin' | 'streak'>
export type AreaCatalog = Pick<AreaDef, 'slots' | 'items'>

export function buyItem<TUser extends EconomyUser>(
  user: TUser,
  areaState: UserArea,
  item: ItemDef,
): EconomyResult<{
  user: Omit<TUser, 'coin'> & { coin: number }
  areaState: UserArea
}> {
  if (areaState.owned.includes(item.id)) {
    return {
      ok: true,
      value: {
        user: { ...user, coin: user.coin },
        areaState,
      },
    }
  }

  if (!Number.isFinite(item.price.coin) || item.price.coin < 0
    || !Number.isFinite(item.price.areaToken) || item.price.areaToken < 0) {
    return { ok: false, error: 'invalid-price' }
  }

  if (!isItemUnlocked(user, areaState, item)) {
    return { ok: false, error: 'item-locked' }
  }

  if (user.coin < item.price.coin) {
    return { ok: false, error: 'insufficient-coins' }
  }

  if (areaState.tokens < item.price.areaToken) {
    return { ok: false, error: 'insufficient-area-tokens' }
  }

  return {
    ok: true,
    value: {
      user: { ...user, coin: user.coin - item.price.coin },
      areaState: {
        ...areaState,
        tokens: areaState.tokens - item.price.areaToken,
        owned: [...areaState.owned, item.id],
      },
    },
  }
}

function isItemUnlocked(user: EconomyUser, areaState: UserArea, item: ItemDef): boolean {
  if (!item.unlock) return true
  if (!Number.isFinite(item.unlock.value) || item.unlock.value < 0) return false

  switch (item.unlock.type) {
    case 'streak':
      return user.streak >= item.unlock.value
    case 'areaComplete':
      return areaState.completedScenarios.length >= item.unlock.value
  }
}

export function placeItem(
  areaState: UserArea,
  slotId: string,
  itemId: string,
  area: AreaCatalog,
): EconomyResult<UserArea> {
  if (!areaState.owned.includes(itemId)) {
    return { ok: false, error: 'item-not-owned' }
  }

  const slot = area.slots.find((candidate) => candidate.id === slotId)
  if (!slot) return { ok: false, error: 'slot-not-found' }

  const item = area.items.find((candidate) => candidate.id === itemId)
  if (!item) return { ok: false, error: 'item-not-found' }

  if (!slot.accepts.includes(item.category)) {
    return { ok: false, error: 'category-not-accepted' }
  }

  const alreadyPlacedElsewhere = Object.entries(areaState.placed).some(
    ([placedSlotId, placedItemId]) => placedItemId === itemId && placedSlotId !== slotId,
  )
  if (alreadyPlacedElsewhere) {
    return { ok: false, error: 'item-already-placed' }
  }

  const placed = { ...areaState.placed, [slotId]: itemId }
  return {
    ok: true,
    value: {
      ...areaState,
      placed,
      power: computePower({ ...areaState, placed }, area.items),
    },
  }
}

export function computePower(areaState: UserArea, items: readonly ItemDef[]): number {
  const itemsById = new Map(items.map((item) => [item.id, item]))

  return Object.values(areaState.placed).reduce(
    (total, itemId) => total + (itemsById.get(itemId)?.power ?? 0),
    0,
  )
}

export function applyBonuses(
  reward: Reward,
  areaState: UserArea,
  items: readonly ItemDef[],
): Reward {
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const tokenBoost = new Set(Object.values(areaState.placed)).values()
  let boost = 0

  for (const itemId of tokenBoost) {
    const effect = itemsById.get(itemId)?.effect
    if (effect?.type === 'tokenBoost' && Number.isFinite(effect.value)) {
      boost += Math.max(0, effect.value)
    }
  }

  const cappedBoost = Math.min(MAX_AREA_TOKEN_BOOST, boost)
  return {
    ...reward,
    areaToken: Math.floor(reward.areaToken * (1 + cappedBoost)),
  }
}
