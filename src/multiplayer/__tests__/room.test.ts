import {test} from 'node:test'
import assert from 'node:assert/strict'
import { freeSeat } from '../room.ts'
test('seat allocation fills holes and stops at five',()=>{
  assert.equal(freeSeat({}),0)
  assert.equal(freeSeat({0:'a',2:'b'}),1)
  assert.equal(freeSeat(['a','b','c','d','e']),undefined)
})
