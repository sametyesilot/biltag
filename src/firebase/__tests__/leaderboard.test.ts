import test from 'node:test'
import assert from 'node:assert/strict'
import { totals } from '../leaderboard.ts'
test('replacing area totals is idempotent',()=>{
  const global = {power:10,earned:20}
  const area = {power:5,earned:7}
  assert.deepEqual(totals(global,area,area),{power:10,earned:20,score:30})
  assert.deepEqual(totals(global,area,{power:6,earned:9}),{power:11,earned:22,score:33})
  assert.throws(()=>totals(global,area,{power:-1,earned:9}))
})
