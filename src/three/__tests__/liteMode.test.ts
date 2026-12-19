import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  detectLiteModeRecommended,
  getItemThumbUrl,
  projectSlotTo2D,
} from '../lite/liteUtils.ts'

describe('liteUtils (T-08)', () => {
  it('detects weak device or slow network signals accurately', () => {
    assert.deepEqual(detectLiteModeRecommended({ saveData: true }), {
      recommended: true,
      reason: 'save-data',
    })
    assert.deepEqual(detectLiteModeRecommended({ effectiveType: '3g' }), {
      recommended: true,
      reason: 'slow-network',
    })
    assert.deepEqual(detectLiteModeRecommended({ deviceMemory: 2 }), {
      recommended: true,
      reason: 'low-memory',
    })
    assert.deepEqual(detectLiteModeRecommended({ averageFps: 18 }), {
      recommended: true,
      reason: 'low-fps',
    })
    assert.deepEqual(
      detectLiteModeRecommended({
        saveData: false,
        effectiveType: '4g',
        deviceMemory: 8,
        averageFps: 60,
      }),
      { recommended: false, reason: null },
    )
  })

  it('builds yunusclaude thumbnail URLs and projects 3D coordinates into bounded 2D percentages', () => {
    assert.equal(
      getItemThumbUrl('room', 'monitor-27'),
      '/models/thumbs/room/monitor-27.png',
    )

    const desk = projectSlotTo2D([-0.35, 0.74, -1.76])
    const ceiling = projectSlotTo2D([0, 2.66, 0])
    const floor = projectSlotTo2D([1.4, 0, -1.5])

    assert.ok(desk.leftPct >= 8 && desk.leftPct <= 92)
    assert.ok(ceiling.topPct < desk.topPct)
    assert.ok(floor.topPct > ceiling.topPct)
  })
})
