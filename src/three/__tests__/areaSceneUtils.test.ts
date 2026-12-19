import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  resolvePlacedItems,
  resolveHiddenBaseNodes,
  isValidGlbResponse,
  getSlotWorldPosition,
} from '../areaSceneUtils.ts'
import type { AreaDef } from '../../types/index.ts'

const sampleArea: AreaDef = {
  id: 'room',
  name: 'Oda / Setup',
  nameEn: 'Bedroom & Desk Setup',
  timeOfDay: '07:30',
  tokenName: 'Setup Çipi',
  baseModel: '/models/areas/room/base.glb',
  slots: [
    { id: 'desk-center', position: [0, 0.75, -0.3], accepts: ['screen'] },
    { id: 'desk-left', position: [-0.6, 0.75, -0.2], rotation: [0, 0.5, 0], accepts: ['lighting', 'plant'] },
  ],
  items: [
    {
      id: 'laptop',
      areaId: 'room',
      nameEn: 'laptop',
      nameTr: 'dizüstü bilgisayar',
      category: 'screen',
      model: '/models/items/room/laptop.glb',
      rarity: 'common',
      price: { coin: 50, areaToken: 0 },
      power: 10,
    },
    {
      id: 'desk-lamp',
      areaId: 'room',
      nameEn: 'desk lamp',
      nameTr: 'masa lambası',
      category: 'lighting',
      model: '/models/items/room/desk-lamp.glb',
      rarity: 'rare',
      price: { coin: 70, areaToken: 5 },
      power: 15,
    },
  ],
  vocabulary: [],
  phrases: [],
  scenarios: [],
}

describe('areaSceneUtils (T-01)', () => {
  it('resolves placed items matching slots and preserves slot transform', () => {
    const resolved = resolvePlacedItems(sampleArea, {
      'desk-center': 'laptop',
      'desk-left': 'desk-lamp',
      'unknown-slot': 'laptop',
      'missing-item': 'nonexistent',
    })

    assert.equal(resolved.length, 2)
    assert.equal(resolved[0].slot.id, 'desk-center')
    assert.equal(resolved[0].item.id, 'laptop')
    assert.deepEqual(resolved[0].rotation, [0, 0, 0])
    assert.equal(resolved[1].slot.id, 'desk-left')
    assert.deepEqual(resolved[1].rotation, [0, 0.5, 0])
  })

  it('rejects html responses from SPA fallback when checking GLB availability', () => {
    assert.equal(isValidGlbResponse('text/html; charset=utf-8'), false)
    assert.equal(isValidGlbResponse('application/json'), false)
    assert.equal(isValidGlbResponse('model/gltf-binary'), true)
    assert.equal(isValidGlbResponse('application/octet-stream'), true)
    assert.equal(isValidGlbResponse(null), false)
  })

  it('offsets seat world positions cleanly along X axis using 4m spacing', () => {
    assert.deepEqual(getSlotWorldPosition([1, 2, 3], 0), [1, 2, 3])
    assert.deepEqual(getSlotWorldPosition([1, 2, 3], 2), [9, 2, 3])
  })

  it('collects replaced base node names for occupied slots', () => {
    const hidden = resolveHiddenBaseNodes(
      [
        { id: 'chair', position: [0, 0, 0], accepts: ['seat'], replaces: 'chair_default' },
        { id: 'desk', position: [0, 1, 0], accepts: ['screen'] },
      ],
      { chair: 'gaming-chair' },
    )
    assert.deepEqual(hidden, ['chair_default'])
  })
})
