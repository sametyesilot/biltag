import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  collectAreaModelUrls,
  computeSeatDetailLevel,
} from '../performanceUtils.ts'
import type { AreaDef } from '../../types/index.ts'

const area: AreaDef = {
  id: 'room',
  name: 'Oda',
  nameEn: 'Room',
  timeOfDay: '08:00',
  tokenName: 'Çip',
  baseModel: '/models/areas/room/base.glb',
  slots: [],
  items: [
    {
      id: 'laptop',
      areaId: 'room',
      nameEn: 'laptop',
      nameTr: 'laptop',
      category: 'screen',
      model: '/models/items/room/laptop.glb',
      rarity: 'common',
      price: { coin: 10, areaToken: 0 },
      power: 5,
    },
    {
      id: 'laptop-dup',
      areaId: 'room',
      nameEn: 'laptop',
      nameTr: 'laptop',
      category: 'screen',
      model: '/models/items/room/laptop.glb',
      rarity: 'common',
      price: { coin: 10, areaToken: 0 },
      power: 5,
    },
  ],
  vocabulary: [],
  phrases: [],
  scenarios: [],
}

describe('performanceUtils (T-06)', () => {
  it('collects unique model URLs for an area without duplicates', () => {
    const urls = collectAreaModelUrls(area)
    assert.deepEqual(urls, [
      '/models/areas/room/base.glb',
      '/models/items/room/laptop.glb',
    ])
  })

  it('reduces detail and shadow cost for seats more than 1 slot away from focus', () => {
    const near = computeSeatDetailLevel(1, 1)
    assert.equal(near.lowDetail, false)
    assert.equal(near.castShadows, true)

    const neighbor = computeSeatDetailLevel(2, 1)
    assert.equal(neighbor.lowDetail, false)
    assert.equal(neighbor.castShadows, true)

    const far = computeSeatDetailLevel(4, 1)
    assert.equal(far.lowDetail, true)
    assert.equal(far.castShadows, false)
    assert.equal(far.showLabel, false)
  })
})
