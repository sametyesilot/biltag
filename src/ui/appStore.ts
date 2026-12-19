import { useSyncExternalStore } from 'react'
import type {
  AreaDef,
  AreaId,
  Avatar,
  ChatMessage,
  ItemDef,
  Reaction,
  Reward,
  RoomPlayer,
  ScenarioDef,
  TaskDef,
  UserArea,
  UserProfile,
  WardrobeItem,
} from '@/types'
import {
  applyBonuses,
  buyItem as economyBuyItem,
  computePower as economyComputePower,
  MAX_AREA_TOKEN_BOOST,
  placeItem as economyPlaceItem,
} from '@/game'
import { DEFAULT_AVATAR, wornAvatar } from '@/game/avatar'
import { ECONOMY_ERROR_TR } from '@/game/economy'
import { duelDay } from '@/game/duelStats'
import { shownStreak } from '@/game/earnings'
import { moderate } from '@/ai'
import { AREA_ORDER, getAreaById, getWardrobeItems } from './contentLoader'

export type MoodKey = 'great' | 'good' | 'okay' | 'tired' | 'rough'
export type TalentAxis = 'listening' | 'vocabulary' | 'dialogue' | 'reading'

export interface TalentStat {
  correct: number
  attempts: number
}

export interface RewardBreakdown {
  baseCoin: number
  baseToken: number
  finalCoin: number
  finalToken: number
  rawBoost: number
  cappedBoost: number
  capLimit: number
  contributingItems: { nameTr: string; boost: number }[]
  tokenName: string
}

export interface ClientUser {
  uid: string
  displayName: string
  level: ScenarioDef['level'] | null
  coin: number
  streak: number
  authMode: 'none' | 'guest' | 'google'
  avatar: Avatar
  ownedWardrobe: string[]
}

export interface AreaBonusSummary {
  tokenBoost: number // max 0.25
  extraTime: number // seconds
  dailyHint: number
  streakShield: number
}

export interface RoomStateSnapshot {
  players: RoomPlayer[]
  chat: ChatMessage[]
  reactions: Reaction[]
  likes: Record<number, number>
  likedSeats: number[]
}

interface PersistedAppState {
  user: ClientUser
  areas: Record<AreaId, UserArea>
  areaEarned: Record<AreaId, number>
  rooms: Record<AreaId, RoomStateSnapshot>
  mood: { key: MoodKey; ts: number } | null
  talents: Record<TalentAxis, TalentStat>
  lastRewardBreakdown: RewardBreakdown | null
}

const STORAGE_KEY = 'biltag.app.state.v1'

const DEFAULT_TALENTS: Record<TalentAxis, TalentStat> = {
  listening: { correct: 4, attempts: 5 },
  vocabulary: { correct: 6, attempts: 8 },
  dialogue: { correct: 5, attempts: 6 },
  reading: { correct: 4, attempts: 6 },
}

function mapTaskToAxis(type: TaskDef['type']): TalentAxis {
  switch (type) {
    case 'listening':
      return 'listening'
    case 'objectName':
    case 'fillBlank':
      return 'vocabulary'
    case 'dialogue':
    case 'speaking':
      return 'dialogue'
    case 'choice':
      return 'reading'
  }
}

export function computeAreaBonuses(area: AreaDef, placed: Record<string, string>): AreaBonusSummary {
  const byId = new Map(area.items.map((item) => [item.id, item]))
  let tokenBoost = 0
  let extraTime = 0
  let dailyHint = 0
  let streakShield = 0

  for (const itemId of new Set(Object.values(placed))) {
    const item = byId.get(itemId)
    if (!item?.effect) continue
    switch (item.effect.type) {
      case 'tokenBoost':
        tokenBoost += item.effect.value
        break
      case 'extraTime':
        extraTime += item.effect.value
        break
      case 'dailyHint':
        dailyHint += item.effect.value
        break
      case 'streakShield':
        streakShield += item.effect.value
        break
    }
  }

  return {
    tokenBoost: Math.min(MAX_AREA_TOKEN_BOOST, tokenBoost),
    extraTime,
    dailyHint,
    streakShield,
  }
}

export function computeWardrobeStyleScore(avatar: Avatar): number {
  const catalog = new Map(getWardrobeItems().map((w) => [w.id, w]))
  const ids = [avatar.hair, ...avatar.outfitIds]
  return ids.reduce((sum, id) => sum + (catalog.get(id)?.style ?? 0), 0)
}

function pickSamplePlaced(area: AreaDef, count: number, offset: number): Record<string, string> {
  const placed: Record<string, string> = {}
  const usedItems = new Set<string>()
  for (let i = 0; i < area.slots.length && Object.keys(placed).length < count; i++) {
    const slot = area.slots[(i + offset) % area.slots.length]
    const match = area.items.find(
      (item) => !usedItems.has(item.id) && slot.accepts.includes(item.category),
    )
    if (match) {
      placed[slot.id] = match.id
      usedItems.add(match.id)
    }
  }
  return placed
}

const NEIGHBOR_TEMPLATES: {
  name: string
  avatar: Avatar
  status: 'idle' | 'solving'
  itemCount: number
}[] = [
  {
    name: 'Elif K.',
    avatar: {
      hair: 'hair-bun',
      outfitIds: ['top-hoodie', 'bottom-jeans', 'shoes-sneakers', 'acc-headphones'],
    },
    status: 'solving',
    itemCount: 4,
  },
  {
    name: 'Mert Y.',
    avatar: {
      hair: 'hair-short',
      outfitIds: ['top-leather-jacket', 'bottom-cargo', 'shoes-boots', 'acc-glasses'],
    },
    status: 'idle',
    itemCount: 5,
  },
  {
    name: 'Zeynep A.',
    avatar: {
      hair: 'hair-curly',
      outfitIds: ['top-shirt', 'bottom-jeans', 'shoes-sneakers', 'acc-watch'],
    },
    status: 'solving',
    itemCount: 3,
  },
  {
    name: 'Kaan D.',
    avatar: {
      hair: 'hair-long',
      outfitIds: ['top-hoodie', 'bottom-shorts', 'shoes-sneakers', 'acc-cap'],
    },
    status: 'idle',
    itemCount: 2,
  },
]

function buildInitialRoom(areaId: AreaId, user: ClientUser, userArea: UserArea): RoomStateSnapshot {
  const area = getAreaById(areaId)
  const areaIndex = AREA_ORDER.indexOf(areaId)
  const neighborCount = areaIndex % 3 === 0 ? 4 : areaIndex % 2 === 0 ? 3 : 2

  const me: RoomPlayer = {
    seat: 0,
    displayName: user.displayName,
    avatar: user.avatar,
    power: userArea.power,
    placed: userArea.placed,
    status: 'idle',
    online: true,
  }

  const neighbors: RoomPlayer[] = NEIGHBOR_TEMPLATES.slice(0, neighborCount).map((tpl, idx) => {
    const placed = pickSamplePlaced(area, tpl.itemCount, idx + areaIndex)
    const neighborArea: UserArea = {
      tokens: 0,
      power: 0,
      placed,
      owned: Object.values(placed),
      completedScenarios: [],
    }
    return {
      seat: (idx + 1) as 1 | 2 | 3 | 4,
      displayName: tpl.name,
      avatar: tpl.avatar,
      power: economyComputePower(neighborArea, area.items),
      placed,
      status: tpl.status,
      online: true,
    }
  })

  const now = Date.now()
  return {
    players: [me, ...neighbors],
    chat: [
      {
        uid: 'Elif K.',
        text: `${area.name} diyalog görevi çok keyifli, kolay gelsin!`,
        ts: now - 1000 * 140,
      },
      {
        uid: 'Mert Y.',
        text: `Yeni eşyayı yerleştirdim, Güç Skorum yükseldi!`,
        ts: now - 1000 * 65,
      },
    ],
    reactions: [],
    likes: { 0: 2, 1: 5, 2: 7, 3: 4, 4: 1 },
    likedSeats: [],
  }
}

function createInitialState(): PersistedAppState {
  const defaultWardrobe = getWardrobeItems()
    .filter((item) => item.default)
    .map((item) => item.id)

  const user: ClientUser = {
    uid: 'local-player',
    displayName: 'Yunus',
    level: null,
    coin: 140,
    streak: 3,
    authMode: 'none',
    avatar: DEFAULT_AVATAR,
    ownedWardrobe: defaultWardrobe,
  }

  const areas = {} as Record<AreaId, UserArea>
  const areaEarned = {} as Record<AreaId, number>
  const rooms = {} as Record<AreaId, RoomStateSnapshot>

  for (const id of AREA_ORDER) {
    const initialTokens = id === 'room' || id === 'pizzeria' ? 12 : 6
    areas[id] = {
      tokens: initialTokens,
      power: 0,
      placed: {},
      owned: [],
      completedScenarios: [],
    }
    areaEarned[id] = initialTokens * 4
    rooms[id] = buildInitialRoom(id, user, areas[id])
  }

  return {
    user,
    areas,
    areaEarned,
    rooms,
    mood: null,
    talents: DEFAULT_TALENTS,
    lastRewardBreakdown: null,
  }
}

function loadState(): PersistedAppState {
  if (typeof window === 'undefined') return createInitialState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>
    if (!parsed?.user || !parsed?.areas || !parsed?.rooms) return createInitialState()
    const fresh = createInitialState()
    return {
      ...fresh,
      ...parsed,
      // Yeni eklenen mekânlar (ör. araba) eski kayıtta yok: varsayılanla tamamla.
      areas: { ...fresh.areas, ...parsed.areas },
      areaEarned: { ...fresh.areaEarned, ...parsed.areaEarned },
      rooms: { ...fresh.rooms, ...parsed.rooms },
      talents: parsed.talents ?? DEFAULT_TALENTS,
      mood: parsed.mood ?? null,
      lastRewardBreakdown: parsed.lastRewardBreakdown ?? null,
    }
  } catch {
    return createInitialState()
  }
}

let state: PersistedAppState = loadState()
const listeners = new Set<() => void>()

function emit() {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors
    }
  }
  for (const listener of listeners) {
    listener()
  }
}

function syncUserToRooms(nextState: PersistedAppState): PersistedAppState {
  const updatedRooms = { ...nextState.rooms }
  for (const areaId of AREA_ORDER) {
    const room = updatedRooms[areaId]
    if (!room) continue
    const userArea = nextState.areas[areaId]
    updatedRooms[areaId] = {
      ...room,
      players: room.players.map((p) =>
        p.seat === 0
          ? {
              ...p,
              displayName: nextState.user.displayName,
              avatar: nextState.user.avatar,
              power: userArea.power,
              placed: userArea.placed,
            }
          : p,
      ),
    }
  }
  return { ...nextState, rooms: updatedRooms }
}

export function subscribeAppStore(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getAppState(): PersistedAppState {
  return state
}

export function useAppStore(): PersistedAppState {
  return useSyncExternalStore(subscribeAppStore, getAppState, getAppState)
}

export const appActions = {
  /** Live profile replaces the sample user. */
  syncProfile(uid: string, profile: UserProfile) {
    state = syncUserToRooms({
      ...state,
      user: {
        uid,
        displayName: profile.displayName,
        level: profile.level,
        coin: profile.coin,
        streak: shownStreak(profile, duelDay(Date.now())),
        authMode: 'google',
        avatar: wornAvatar(profile.avatar),
        ownedWardrobe: [
          ...getWardrobeItems().filter((item) => item.default).map((item) => item.id),
          ...(profile.wardrobe ?? []),
        ],
      },
    })
    emit()
  },

  /** Live areas replace the sample ones; an area never visited is empty. */
  syncAreas(live: Partial<Record<AreaId, UserArea>>) {
    const areas = { ...state.areas }
    const areaEarned = { ...state.areaEarned }
    for (const id of AREA_ORDER) {
      areas[id] = live[id] ?? { tokens: 0, power: 0, placed: {}, owned: [], completedScenarios: [] }
      areaEarned[id] = areas[id].tokens
    }
    state = syncUserToRooms({ ...state, areas, areaEarned })
    emit()
  },

  signIn(mode: 'guest' | 'google', displayName?: string) {
    const trimmed = displayName?.trim()
    const nextName =
      trimmed && trimmed.length > 0 ? trimmed : mode === 'google' ? 'Yunus N.' : 'Misafir Oyuncu'
    state = syncUserToRooms({
      ...state,
      user: {
        ...state.user,
        authMode: mode,
        displayName: nextName,
      },
    })
    emit()
  },

  setMood(key: MoodKey) {
    state = { ...state, mood: { key, ts: Date.now() } }
    emit()
  },

  /** Local demo only; a signed-in account pays in Firestore (commitResult). */
  loseCoins(amount: number) {
    state = { ...state, user: { ...state.user, coin: Math.max(0, state.user.coin - amount) } }
    emit()
  },

  recordTaskOutcome(taskType: TaskDef['type'], correct: boolean) {
    const axis = mapTaskToAxis(taskType)
    const prev = state.talents[axis]
    state = {
      ...state,
      talents: {
        ...state.talents,
        [axis]: {
          correct: prev.correct + (correct ? 1 : 0),
          attempts: prev.attempts + 1,
        },
      },
    }
    emit()
  },

  setPlayerStatus(areaId: AreaId, status: 'idle' | 'solving') {
    const room = state.rooms[areaId]
    if (!room) return
    const self = room.players.find((p) => p.seat === 0)
    if (!self || self.status === status) return
    state = {
      ...state,
      rooms: {
        ...state.rooms,
        [areaId]: {
          ...room,
          players: room.players.map((p) => (p.seat === 0 ? { ...p, status } : p)),
        },
      },
    }
    emit()
  },

  awardTaskReward(areaId: AreaId, reward: Reward): Reward {
    const areaDef = getAreaById(areaId)
    const userArea = state.areas[areaId]
    const byId = new Map(areaDef.items.map((item) => [item.id, item]))
    const contributingItems: { nameTr: string; boost: number }[] = []
    let rawBoost = 0

    for (const itemId of new Set(Object.values(userArea.placed))) {
      const item = byId.get(itemId)
      if (item?.effect?.type === 'tokenBoost' && Number.isFinite(item.effect.value)) {
        rawBoost += Math.max(0, item.effect.value)
        contributingItems.push({ nameTr: item.nameTr, boost: item.effect.value })
      }
    }

    const applied = applyBonuses(reward, userArea, areaDef.items)
    const breakdown: RewardBreakdown = {
      baseCoin: reward.coin,
      baseToken: reward.areaToken,
      finalCoin: applied.coin,
      finalToken: applied.areaToken,
      rawBoost,
      cappedBoost: Math.min(MAX_AREA_TOKEN_BOOST, rawBoost),
      capLimit: MAX_AREA_TOKEN_BOOST,
      contributingItems,
      tokenName: areaDef.tokenName,
    }

    const nextArea: UserArea = {
      ...userArea,
      tokens: userArea.tokens + applied.areaToken,
    }
    state = {
      ...state,
      user: {
        ...state.user,
        coin: state.user.coin + applied.coin,
      },
      areas: {
        ...state.areas,
        [areaId]: nextArea,
      },
      areaEarned: {
        ...state.areaEarned,
        [areaId]: (state.areaEarned[areaId] ?? 0) + applied.coin + applied.areaToken * 5,
      },
      lastRewardBreakdown: breakdown,
    }
    emit()
    return applied
  },

  completeScenario(areaId: AreaId, scenarioId: string) {
    const userArea = state.areas[areaId]
    if (userArea.completedScenarios.includes(scenarioId)) return
    state = {
      ...state,
      areas: {
        ...state.areas,
        [areaId]: {
          ...userArea,
          completedScenarios: [...userArea.completedScenarios, scenarioId],
        },
      },
    }
    emit()
  },

  isItemUnlocked(item: Pick<ItemDef, 'unlock'> | Pick<WardrobeItem, 'unlock'>): {
    unlocked: boolean
    reason?: string
  } {
    if (!item.unlock) return { unlocked: true }
    if (item.unlock.type === 'streak') {
      const ok = state.user.streak >= item.unlock.value
      return ok
        ? { unlocked: true }
        : {
            unlocked: false,
            reason: `${item.unlock.value} gün seri gerekir (şu an ${state.user.streak})`,
          }
    }
    const completedAreas = AREA_ORDER.filter(
      (id) => state.areas[id].completedScenarios.length > 0,
    ).length
    const ok = completedAreas >= item.unlock.value
    return ok
      ? { unlocked: true }
      : {
          unlocked: false,
          reason: `${item.unlock.value} alanda senaryo bitir (şu an ${completedAreas})`,
        }
  },

  buyAreaItem(areaId: AreaId, item: ItemDef): { ok: boolean; error?: string } {
    const userArea = state.areas[areaId]
    const lock = appActions.isItemUnlocked(item)
    if (!lock.unlocked) return { ok: false, error: lock.reason }

    const res = economyBuyItem(state.user, userArea, item)
    if (!res.ok) {
      return { ok: false, error: ECONOMY_ERROR_TR[res.error] }
    }

    state = {
      ...state,
      user: { ...state.user, coin: res.value.user.coin },
      areas: {
        ...state.areas,
        [areaId]: res.value.areaState,
      },
    }
    emit()
    return { ok: true }
  },

  placeAreaItem(areaId: AreaId, slotId: string, itemId: string) {
    const areaDef = getAreaById(areaId)
    const userArea = state.areas[areaId]

    // Remove item from previous slot first if moving it to a new slot
    const cleanedPlaced: Record<string, string> = {}
    for (const [sId, placedId] of Object.entries(userArea.placed)) {
      if (placedId !== itemId) cleanedPlaced[sId] = placedId
    }
    const cleanedArea: UserArea = { ...userArea, placed: cleanedPlaced }

    const res = economyPlaceItem(cleanedArea, slotId, itemId, areaDef)
    const nextArea: UserArea = res.ok
      ? res.value
      : {
          ...cleanedArea,
          placed: { ...cleanedPlaced, [slotId]: itemId },
          power: economyComputePower(
            { ...cleanedArea, placed: { ...cleanedPlaced, [slotId]: itemId } },
            areaDef.items,
          ),
        }

    state = syncUserToRooms({
      ...state,
      areas: {
        ...state.areas,
        [areaId]: nextArea,
      },
    })
    emit()
  },

  unplaceSlot(areaId: AreaId, slotId: string) {
    const areaDef = getAreaById(areaId)
    const userArea = state.areas[areaId]
    const nextPlaced = { ...userArea.placed }
    delete nextPlaced[slotId]
    const nextArea: UserArea = {
      ...userArea,
      placed: nextPlaced,
      power: economyComputePower({ ...userArea, placed: nextPlaced }, areaDef.items),
    }

    state = syncUserToRooms({
      ...state,
      areas: {
        ...state.areas,
        [areaId]: nextArea,
      },
    })
    emit()
  },

  buyWardrobeItem(item: WardrobeItem): { ok: boolean; error?: string } {
    if (state.user.ownedWardrobe.includes(item.id)) return { ok: true }
    const lock = appActions.isItemUnlocked(item)
    if (!lock.unlocked) return { ok: false, error: lock.reason }
    if (state.user.coin < item.price.coin) return { ok: false, error: 'Yetersiz Coin' }

    state = {
      ...state,
      user: {
        ...state.user,
        coin: state.user.coin - item.price.coin,
        ownedWardrobe: [...state.user.ownedWardrobe, item.id],
      },
    }
    emit()
    return { ok: true }
  },

  equipWardrobeItem(item: WardrobeItem) {
    if (!state.user.ownedWardrobe.includes(item.id)) return
    const catalog = new Map(getWardrobeItems().map((w) => [w.id, w]))
    let nextAvatar: Avatar
    if (item.slot === 'hair') {
      nextAvatar = { ...state.user.avatar, hair: item.id }
    } else {
      const filtered = state.user.avatar.outfitIds.filter(
        (id) => catalog.get(id)?.slot !== item.slot,
      )
      nextAvatar = {
        ...state.user,
        avatar: {
          ...state.user.avatar,
          outfitIds: [...filtered, item.id],
        },
      }.avatar
    }
    state = syncUserToRooms({
      ...state,
      user: {
        ...state.user,
        avatar: nextAvatar,
      },
    })
    emit()
  },

  sendChatMessage(areaId: AreaId, text: string): { ok: boolean; error?: string } {
    const clean = text.trim()
    if (!clean) return { ok: false, error: 'Boş mesaj gönderilemez.' }
    const mod = moderate(clean)
    if (!mod.ok) {
      return { ok: false, error: mod.reason || 'Mesaj moderasyon filtresine takıldı.' }
    }
    const room = state.rooms[areaId]
    if (!room) return { ok: false }
    const msg: ChatMessage = {
      uid: state.user.displayName,
      text: clean.slice(0, 180),
      ts: Date.now(),
    }
    state = {
      ...state,
      rooms: {
        ...state.rooms,
        [areaId]: {
          ...room,
          chat: [...room.chat.slice(-29), msg],
        },
      },
    }
    emit()
    return { ok: true }
  },

  sendReaction(areaId: AreaId, toSeat: number, emoji: string) {
    const room = state.rooms[areaId]
    if (!room) return
    const target = room.players.find((p) => p.seat === toSeat)
    const reaction: Reaction = {
      from: state.user.displayName,
      to: target?.displayName ?? `Koltuk ${toSeat + 1}`,
      emoji,
      ts: Date.now(),
    }
    state = {
      ...state,
      rooms: {
        ...state.rooms,
        [areaId]: {
          ...room,
          reactions: [...room.reactions.slice(-9), reaction],
        },
      },
    }
    emit()
  },

  toggleLikeSeat(areaId: AreaId, seat: number) {
    const room = state.rooms[areaId]
    if (!room) return
    const already = room.likedSeats.includes(seat)
    const currentCount = room.likes[seat] ?? 0
    state = {
      ...state,
      rooms: {
        ...state.rooms,
        [areaId]: {
          ...room,
          likes: {
            ...room.likes,
            [seat]: Math.max(0, currentCount + (already ? -1 : 1)),
          },
          likedSeats: already
            ? room.likedSeats.filter((s) => s !== seat)
            : [...room.likedSeats, seat],
        },
      },
    }
    emit()
  },
}

