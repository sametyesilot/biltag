import test from 'node:test'
import assert from 'node:assert/strict'
import { addResult, emptyStats } from '../stats.ts'

test('grades each skill independently and merges repeated words', () => {
  const start = emptyStats()
  const missed = { areaId: 'room', taskType: 'objectName', correct: false, word: ' Lamp ' }
  const first = addResult(start, missed, 100)
  const second = addResult(first, { ...missed, word: 'lamp' }, 200)
  assert.deepEqual(start.wrongWords, [])
  assert.equal(second.wrongWords.length, 1)
  assert.equal(second.wrongWords[0].count, 2)
  assert.equal(second.wrongWords[0].nextReviewAt, 200 + 86400000)
  const third = addResult(second, { ...missed, correct: true }, 300)
  assert.deepEqual(third.byType.vocabulary, { ok: 1, total: 3 })
  assert.equal(third.wrongWords[0].nextReviewAt, 300 + 3 * 86400000)
  assert.equal(
    addResult(third, { ...missed, taskType: 'choice', correct: true }, 400).byType.reading.ok,
    1,
  )
  assert.equal(addResult(third, { ...missed, taskType: 'listening' }, 400).byType.listening.total, 1)
  assert.equal(addResult(third, { ...missed, taskType: 'dialogue' }, 400).byType.dialogue.total, 1)
})
