import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeDuelCameraPose,
  resolveAvatarDuelOutcomeStatus,
  shouldRenderDuelInScene,
} from '../duel/duelUtils.ts'

describe('duelUtils (T-16..T-18)', () => {
  it('frames both host and opponent seats symmetrically in duel camera mode', () => {
    const poseAdjacent = computeDuelCameraPose(0, 1)
    assert.equal(poseAdjacent.target[0], 2)
    assert.equal(poseAdjacent.position[0], 2)

    const poseWide = computeDuelCameraPose(0, 3)
    assert.equal(poseWide.target[0], 6)
    assert.ok(poseWide.position[2] > poseAdjacent.position[2])
  })

  it('assigns celebrate to winner and positive applaud to runner-up', () => {
    assert.equal(resolveAvatarDuelOutcomeStatus('host', 'host'), 'celebrate')
    assert.equal(resolveAvatarDuelOutcomeStatus('guest', 'host'), 'applaud')
    assert.equal(resolveAvatarDuelOutcomeStatus('draw', 'host'), 'celebrate')
    assert.equal(resolveAvatarDuelOutcomeStatus(null, 'host'), 'duel')
  })

  it('suppresses duels completely in kidsMode (T-18)', () => {
    assert.equal(shouldRenderDuelInScene(true, false), true)
    assert.equal(shouldRenderDuelInScene(true, true), false)
    assert.equal(shouldRenderDuelInScene(false, false), false)
  })
})
