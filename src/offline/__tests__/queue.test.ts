import test from 'node:test'
import assert from 'node:assert/strict'
import { outbox } from '../index.ts'
test('offline queue survives a failed request and isolates accounts', async () => {
  const storage = {
    getItem(k) {
      return this[k]
    },
    setItem(k, v) {
      this[k] = v
    },
    removeItem(k) {
      delete this[k]
    },
  }
  outbox('a', storage).add('1', { score: 7 })
  outbox('b', storage).add('2', { score: 9 })
  await assert.rejects(
    outbox('a', storage).flush(async () => {
      throw Error('offline')
    }),
  )
  const seen = []
  await outbox('a', storage).flush(async (id, v) => seen.push([id, v.score]))
  await outbox('a', storage).flush(async () => assert.fail())
  assert.deepEqual(seen, [['1', 7]])
  await outbox('b', storage).flush(async (id, v) => seen.push([id, v.score]))
  assert.equal(seen.length, 2)
})
