import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeKidsBounceOffset,
  resolveKidsSpeechText,
  shouldShowItemTextLabel,
} from '../kidsModeUtils.ts'

describe('kidsModeUtils (T-09)', () => {
  it('suppresses text labels in kidsMode even when hovered', () => {
    assert.equal(shouldShowItemTextLabel(true, true), false)
    assert.equal(shouldShowItemTextLabel(true, false), true)
    assert.equal(shouldShowItemTextLabel(false, false), false)
  })

  it('computes cheerful vertical jump offset and scale during kids tap bounce', () => {
    const midBounce = computeKidsBounceOffset(0.5)
    assert.ok(midBounce.yOffset > 0.25)
    assert.ok(midBounce.scale > 1.2)

    const endBounce = computeKidsBounceOffset(1)
    assert.ok(Math.abs(endBounce.yOffset) < 1e-6)
    assert.ok(Math.abs(endBounce.scale - 1) < 1e-6)
  })

  it('resolves simple spoken English phrase from kids dictionary or falls back to item nameEn', () => {
    const fromDict = resolveKidsSpeechText('laptop', 'laptop', {
      laptop: 'Look! A laptop!',
    })
    assert.equal(fromDict, 'Look! A laptop!')

    const fallback = resolveKidsSpeechText('desk-lamp', 'desk lamp', {})
    assert.equal(fallback, 'desk lamp')
  })
})
