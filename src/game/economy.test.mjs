import assert from 'node:assert/strict'
import test from 'node:test'
import { applyBonuses, buyItem, computePower, placeItem } from './economy.ts'

const item = (overrides = {}) => ({
  id: 'lamp',
  areaId: 'room',
  nameEn: 'desk lamp',
  nameTr: 'masa lambası',
  category: 'lighting',
  model: '/models/items/room/lamp.glb',
  rarity: 'common',
  price: { coin: 30, areaToken: 4 },
  power: 8,
  ...overrides,
})

const user = (overrides = {}) => ({ coin: 100, streak: 0, displayName: 'Test', ...overrides })
const areaState = (overrides = {}) => ({
  tokens: 10,
  power: 0,
  placed: {},
  owned: [],
  completedScenarios: [],
  ...overrides,
})

const area = (items, slots = [{ id: 'desk', position: [0, 0, 0], accepts: ['lighting'] }]) => ({
  slots,
  items,
})

test('buyItem deducts both currencies and records ownership immutably', () => {
  const originalUser = user()
  const originalArea = areaState()
  const result = buyItem(originalUser, originalArea, item())

  assert.equal(result.ok, true)
  assert.deepEqual(result.value.user, { ...originalUser, coin: 70 })
  assert.deepEqual(result.value.areaState, { ...originalArea, tokens: 6, owned: ['lamp'] })
  assert.equal(originalUser.coin, 100)
  assert.deepEqual(originalArea.owned, [])
})

test('buyItem checks affordability, unlocks, and duplicate purchases without charging twice', () => {
  assert.deepEqual(
    buyItem(user({ coin: 29 }), areaState(), item()),
    { ok: false, error: 'insufficient-coins' },
  )
  assert.deepEqual(
    buyItem(user(), areaState({ tokens: 3 }), item()),
    { ok: false, error: 'insufficient-area-tokens' },
  )
  assert.deepEqual(
    buyItem(user({ streak: 6 }), areaState(), item({ unlock: { type: 'streak', value: 7 } })),
    { ok: false, error: 'item-locked' },
  )

  const ownedArea = areaState({ owned: ['lamp'] })
  const duplicate = buyItem(user(), ownedArea, item())
  assert.equal(duplicate.ok, true)
  assert.equal(duplicate.value.user.coin, 100)
  assert.equal(duplicate.value.areaState, ownedArea)
})

test('buyItem unlocks area-completion items after the required scenarios', () => {
  const locked = buyItem(
    user(),
    areaState(),
    item({ unlock: { type: 'areaComplete', value: 1 } }),
  )
  const unlocked = buyItem(
    user(),
    areaState({ completedScenarios: ['intro'] }),
    item({ unlock: { type: 'areaComplete', value: 1 } }),
  )

  assert.deepEqual(locked, { ok: false, error: 'item-locked' })
  assert.equal(unlocked.ok, true)
})

test('placeItem checks ownership, slot category, and single-slot placement, then updates power', () => {
  const lamp = item()
  const notOwned = placeItem(areaState(), 'desk', lamp.id, area([lamp]))
  assert.deepEqual(notOwned, { ok: false, error: 'item-not-owned' })

  const owned = areaState({ owned: ['lamp'] })
  const wrongSlot = placeItem(owned, 'seat', lamp.id, area([lamp]))
  assert.deepEqual(wrongSlot, { ok: false, error: 'slot-not-found' })

  const placed = placeItem(owned, 'desk', lamp.id, area([lamp]))
  assert.equal(placed.ok, true)
  assert.deepEqual(placed.value.placed, { desk: 'lamp' })
  assert.equal(placed.value.power, 8)

  const secondSlot = placeItem(
    placed.value,
    'wall',
    lamp.id,
    area([lamp], [
      { id: 'desk', position: [0, 0, 0], accepts: ['lighting'] },
      { id: 'wall', position: [0, 1, 0], accepts: ['lighting'] },
    ]),
  )
  assert.deepEqual(secondSlot, { ok: false, error: 'item-already-placed' })
})

test('placeItem rejects incompatible categories and computePower ignores unknown IDs', () => {
  const lamp = item()
  const mismatch = placeItem(
    areaState({ owned: ['lamp'] }),
    'desk',
    lamp.id,
    area([lamp], [{ id: 'desk', position: [0, 0, 0], accepts: ['plant'] }]),
  )
  assert.deepEqual(mismatch, { ok: false, error: 'category-not-accepted' })

  assert.equal(
    computePower(areaState({ placed: { one: 'lamp', two: 'missing' } }), [lamp]),
    8,
  )
})

test('applyBonuses sums placed token boosts and caps them at 25 percent', () => {
  const lamp = item({ effect: { type: 'tokenBoost', value: 0.2 } })
  const plant = item({
    id: 'plant',
    effect: { type: 'tokenBoost', value: 0.15 },
  })
  const state = areaState({ placed: { desk: 'lamp', wall: 'plant' } })

  assert.deepEqual(applyBonuses({ coin: 20, areaToken: 100 }, state, [lamp, plant]), {
    coin: 20,
    areaToken: 125,
  })
})
