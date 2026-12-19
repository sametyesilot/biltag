import test from 'node:test'
import assert from 'node:assert/strict'
import { initialProfile } from '../index.ts'

test('new accounts have an independent wardrobe and starting balance', () => {
  const profile = initialProfile(null)
  assert.equal(profile.coin,100)
  assert.equal(profile.level,null)
  assert.ok(profile.displayName)
  assert.notEqual(profile.avatar.outfitIds,initialProfile('Ada').avatar.outfitIds)
})
