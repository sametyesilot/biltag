import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ringSettle, ringStop } from '../routeRingMath.ts'

test('halka: 10. mekândan sonra 1., 1. mekândan önce 10. gelir', () => {
  assert.equal(ringStop(9, 10), 9)
  assert.equal(ringStop(10, 10), 0)
  assert.equal(ringStop(-1, 10), 9)
  assert.equal(ringStop(-21, 10), 9)
})

test('halka: hareket bitince hep tam bir mekânda durur', () => {
  assert.equal(ringSettle(0.29, 0), 1) // tek fare tıkı sıradakine geçirir
  assert.equal(ringSettle(-0.29, 0), -1)
  assert.equal(ringSettle(3.1, 3), 3) // küçük dokunuş yerine döner
  assert.equal(ringSettle(4.05, 3), 4) // durağı azıcık aşınca bir sonrakine atlamaz
  assert.equal(ringSettle(9.6, 8), 10)
})
