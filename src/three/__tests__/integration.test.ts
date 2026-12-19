import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  resolveHiddenBaseNodes,
  resolvePlacedItems,
} from '../areaSceneUtils.ts'
import { computeCameraPose } from '../cameraStore.ts'
import type { AreaDef } from '../../types/index.ts'

function readJson<T>(relPath: string): T {
  const full = path.resolve(process.cwd(), relPath)
  return JSON.parse(fs.readFileSync(full, 'utf8')) as T
}

describe('three integration with content & blender assets', () => {
  for (const areaId of ['room', 'pizzeria', 'library'] as const) {
    it(`loads ${areaId} content + blender slots, markers, and valid glTF headers`, () => {
      const area = readJson<AreaDef>(`content/areas/${areaId}.json`)
      const blender = readJson<{
        areaId: string
        slots: AreaDef['slots']
        markers: { seat: [number, number, number]; camera1p: [number, number, number] }
      }>(`blender/slots/${areaId}.json`)

      // Base model exists and has binary glTF magic header ('glTF')
      const basePath = path.resolve(process.cwd(), `public${area.baseModel}`)
      assert.equal(fs.existsSync(basePath), true, `${areaId} base.glb missing`)
      const header = fs.readFileSync(basePath).subarray(0, 4).toString('ascii')
      assert.equal(header, 'glTF', `${areaId} base.glb invalid header`)

      // Check camera poses are finite and 1P looks forward (-Z) from marker
      for (const mode of ['1P', '3P', 'room'] as const) {
        const pose = computeCameraPose(mode, 1, 0, 0, undefined, blender.markers)
        for (const v of [...pose.position, ...pose.target]) {
          assert.equal(Number.isFinite(v), true)
        }
        if (mode === '1P') {
          assert.ok(pose.target[2] < pose.position[2])
        }
      }

      // Check replaces node hiding works with blender slots
      const chairSlot = blender.slots.find((s) => s.replaces)
      assert.ok(chairSlot, `${areaId} should have a slot with replaces`)
      const hidden = resolveHiddenBaseNodes(blender.slots, {
        [chairSlot.id]: area.items[0]?.id ?? 'chair',
      })
      assert.deepEqual(hidden, [chairSlot.replaces])
    })
  }

  it('resolves variantOf fallback model for C-07 tiered room items', () => {
    const room = readJson<AreaDef>('content/areas/room.json')
    const resolved = resolvePlacedItems(room, {
      chair: 'office-chair',
      'desk-center': 'monitor-24',
    })
    assert.equal(resolved.length, 2)
    assert.equal(resolved[0].item.id, 'monitor-24')
    assert.equal(resolved[0].fallbackModel, '/models/items/room/laptop.glb')
    assert.equal(resolved[1].item.id, 'office-chair')
    assert.equal(resolved[1].fallbackModel, '/models/items/room/basic-chair.glb')
  })
})
