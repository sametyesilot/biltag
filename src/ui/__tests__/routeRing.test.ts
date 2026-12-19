import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ringPosition } from '../routeRingMath.ts'

test('halka: uçlarda durur, her durakta bekler, geri dönmez', () => {
  assert.equal(ringPosition(-1, 10), 0)
  assert.equal(ringPosition(2, 10), 9)
  assert.equal(ringPosition(Number.NaN, 10), 0)
  for (let i = 0; i < 10; i++) {
    assert.equal(ringPosition(i / 9, 10), i)
    if (i < 9) assert.ok(Math.abs(ringPosition((i + 0.15) / 9, 10) - i) < 1e-9)
  }
  let last = 0
  for (let p = 0; p <= 1; p += 0.001) {
    const v = ringPosition(p, 10)
    assert.ok(v >= last)
    last = v
  }
})
