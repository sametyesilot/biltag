import test from 'node:test'
import assert from 'node:assert/strict'
import { atRisk, weeklySummary } from '../index.ts'
test('risk starts at 72 hours and weekly vocabulary is unique', () => {
  const day = 86400000
  assert.equal(atRisk(0, 3 * day - 1), false)
  assert.equal(atRisk(0, 3 * day), true)
  assert.deepEqual(weeklySummary([{ word: 'lamp' }, { word: 'lamp' }, {}], 4), {
    tasks: 3,
    words: ['lamp'],
    streak: 4,
  })
})
