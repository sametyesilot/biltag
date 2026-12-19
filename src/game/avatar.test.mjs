import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_AVATAR, wornAvatar } from './avatar.ts'

test('a profile without clothes is seen in the default outfit', () => {
  assert.deepEqual(wornAvatar({ hair: 'default', outfitIds: [] }), DEFAULT_AVATAR)
  // RTDB drops empty lists.
  assert.deepEqual(wornAvatar({ hair: 'default' }), DEFAULT_AVATAR)
  assert.deepEqual(wornAvatar(null), DEFAULT_AVATAR)
})

test('chosen clothes stay, only missing parts are filled', () => {
  const full = { hair: 'hair-bun', outfitIds: ['top-hoodie', 'bottom-cargo', 'shoes-boots', 'acc-cap'] }
  assert.deepEqual(wornAvatar(full), full)
  assert.deepEqual(wornAvatar({ hair: 'hair-long', outfitIds: ['top-hoodie'] }), {
    hair: 'hair-long',
    outfitIds: ['bottom-jeans', 'shoes-sneakers', 'top-hoodie'],
  })
})
