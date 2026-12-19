import assert from 'node:assert/strict'
import test from 'node:test'
import { inviteCode, privateRoomId, canMentor } from '../safety.ts'
test('invitation codes and mentor eligibility', () => {
  const code = inviteCode()
  assert.equal(privateRoomId(code.toLowerCase()), 'private-' + code)
  assert.throws(() => privateRoomId('../room-1'))
  assert.ok(canMentor('A2', 'A1', 'solving'))
  assert.ok(!canMentor('A1', 'A1', 'solving'))
  assert.ok(!canMentor('B1', 'A1', 'idle'))
  assert.ok(!canMentor('B1', 'A2', 'solving'))
})
