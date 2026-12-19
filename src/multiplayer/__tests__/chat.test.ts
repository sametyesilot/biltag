import test from 'node:test'
import assert from 'node:assert/strict'
import { validateMessage } from '../chat.ts'
test('message length, whitespace and cooldown',()=>{
  assert.equal(validateMessage(' a ',1000,0),'a')
  assert.throws(()=>validateMessage('x',999,0))
  assert.throws(()=>validateMessage(' ',2000,0))
  assert.throws(()=>validateMessage('a'.repeat(201),2000,0))
  assert.equal(validateMessage('a'.repeat(200),2000,0).length,200)
})
