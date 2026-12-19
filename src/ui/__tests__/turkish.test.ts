import assert from 'node:assert/strict'
import test from 'node:test'
import { genitive } from '../turkish.ts'

test('the possessive ending follows the last vowel', () => {
  const names = ['Nakkaş', 'Samet', 'Ali', 'Ada', 'Yunus', 'Gül', 'Ayşe Su']
  assert.deepEqual(names.map(genitive), ["Nakkaş'ın", "Samet'in", "Ali'nin", "Ada'nın", "Yunus'un", "Gül'ün", "Ayşe Su'nun"])
})
