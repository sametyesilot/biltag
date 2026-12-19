import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeItemEffectState,
  detectNewlyPlacedSlots,
  shouldEnableItemInteraction,
} from '../itemInteractionUtils.ts'

describe('itemInteractionUtils (T-05)', () => {
  it('enables item hover/click interaction only in 1P mode on the active seat', () => {
    assert.equal(shouldEnableItemInteraction('1P', true), true)
    assert.equal(shouldEnableItemInteraction('1P', false), false)
    assert.equal(shouldEnableItemInteraction('3P', true), false)
    assert.equal(shouldEnableItemInteraction('room', true), false)
  })

  it('computes overshoot pop scale and sparkle glow for newly placed items', () => {
    const midPop = computeItemEffectState(false, false, 0.5)
    assert.ok(midPop.scale > 1.2)
    assert.ok(midPop.glowOpacity > 0.5)

    const hovered = computeItemEffectState(true, false, null)
    assert.equal(hovered.scale, 1.06)
    assert.equal(hovered.showLabel, true)

    const resting = computeItemEffectState(false, false, null)
    assert.equal(resting.scale, 1)
    assert.equal(resting.showLabel, false)
  })

  it('detects newly placed slot items between previous and next placed maps', () => {
    const prev = { 'desk-center': 'laptop' }
    const next = { 'desk-center': 'laptop', 'desk-left': 'desk-lamp' }
    assert.deepEqual(detectNewlyPlacedSlots(prev, next), ['desk-left'])
  })
})
