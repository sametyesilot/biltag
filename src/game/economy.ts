import type { AreaDef, ItemDef, Reward, UserArea, UserProfile } from '../types/index.ts'

export const MAX_AREA_TOKEN_BOOST = 0.25

export interface RewardExplanationInput {
  baseCoin: number
  baseToken: number
  finalCoin: number
  finalToken: number
  cappedBoost: number
  capLimit: number
  contributingItems: readonly { nameTr: string; boost: number }[]
  tokenName: string
}

/** Produces concise, UI-ready Turkish lines explaining an awarded reward. */
export function explainReward(reward: RewardExplanationInput): string[] {
  const lines = [
    `Taban ödül: +${reward.baseCoin} Coin ve +${reward.baseToken} ${reward.tokenName}.`,
    `Eşya bonusu: +%${Math.round(reward.cappedBoost * 100)} (üst sınır %${Math.round(reward.capLimit * 100)}).`,
    `Toplam: +${reward.finalCoin} Coin ve +${reward.finalToken} ${reward.tokenName}.`,
  ]

  if (reward.contributingItems.length > 0) {
    const items = reward.contributingItems
      .map((item) => `${item.nameTr} (+%${Math.round(item.boost * 100)})`)
      .join(', ')
    lines.splice(2, 0, `Katkı sağlayan eşyalar: ${items}.`)
  }

  return lines
}

export type EconomyError =
  | 'insufficient-coins'
  | 'insufficient-area-tokens'
  | 'item-locked'
  | 'invalid-price'
  | 'item-not-owned'
  | 'item-not-found'
  | 'slot-not-found'
  | 'category-not-accepted'

export const ECONOMY_ERROR_TR: Record<EconomyError, string> = {
  'insufficient-coins': 'Yetersiz Coin. Görev çözerek kazanabilirsin.',
  'insufficient-area-tokens': 'Bu alanın jetonu yetmiyor. Bu odada görev çöz.',
  'item-locked': 'Bu eşya henüz kilitli.',
  'invalid-price': 'Geçersiz fiyat.',
  'item-not-owned': 'Önce eşyayı satın almalısın.',
  'item-not-found': 'Eşya bulunamadı.',
  'slot-not-found': 'Bu yer bulunamadı.',
  'category-not-accepted': 'Bu eşya buraya uymuyor.',
}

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

export function isItemUnlocked(user: Pick<EconomyUser, 'streak'>, areaState: UserArea, item: ItemDef): boolean {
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

  // An item exists once: choosing another place moves it.
  const elsewhere = Object.entries(areaState.placed).filter(([, placedId]) => placedId !== itemId)
  const placed = { ...Object.fromEntries(elsewhere), [slotId]: itemId }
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
