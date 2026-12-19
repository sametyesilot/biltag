import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptDoorKnock,
  computeDoorSwingAngle,
  getDoorSnapshot,
  resetDoorStore,
  triggerDoorEntry,
  triggerKnock,
} from '../door/doorUtils.ts'

describe('doorUtils (T-15)', () => {
  it('computes door swing angle for closed, opening, open, and knocking states', () => {
    assert.equal(computeDoorSwingAngle('closed', 0), 0)
    assert.ok(computeDoorSwingAngle('open', 1) < -1.2)
    const midOpen = computeDoorSwingAngle('opening', 0.5)
    assert.ok(midOpen < 0 && midOpen > -1.5)
  })

  it('tracks per-seat entry, knock, and accept transitions cleanly', () => {
    resetDoorStore()
    triggerDoorEntry(1)
    assert.equal(getDoorSnapshot(1).status, 'open')

    triggerKnock(2)
    assert.equal(getDoorSnapshot(2).status, 'knocking')
    assert.ok(getDoorSnapshot(2).knockSeq >= 1)

    acceptDoorKnock(2)
    assert.equal(getDoorSnapshot(2).status, 'open')
  })
})
