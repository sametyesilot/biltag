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
      throw Object.assign(Error('offline'), { code: 'unavailable' })
    }),
  )
  const seen = []
  await outbox('a', storage).flush(async (id, v) => seen.push([id, v.score]))
  await outbox('a', storage).flush(async () => assert.fail())
  assert.deepEqual(seen, [['1', 7]])
  await outbox('b', storage).flush(async (id, v) => seen.push([id, v.score]))
  assert.equal(seen.length, 2)
})

test('a refused entry stays but does not hold up the ones behind it', async () => {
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
  const box = outbox('a', storage)
  for (const id of ['1', '2', '3']) box.add(id, { id })
  const sent = []
  const refused = await box.flush(async (id) => {
    if (id === '1') throw Object.assign(Error('no'), { code: 'permission-denied' })
    if (id === '2') throw Error('Görev bulunamadı.')
    sent.push(id)
  })
  assert.deepEqual([sent, [...refused.keys()], box.list()], [['3'], ['1', '2'], [{ id: '1' }, { id: '2' }]])
})
