import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateSkillProfile,
  emptySkillStats,
  recordSkillOutcome,
  skillAxisForTask,
} from './skills.ts'

test('maps each task type to its learning skill and records results immutably', () => {
  assert.equal(skillAxisForTask('listening'), 'listening')
  assert.equal(skillAxisForTask('objectName'), 'vocabulary')
  assert.equal(skillAxisForTask('fillBlank'), 'vocabulary')
  assert.equal(skillAxisForTask('dialogue'), 'dialogue')
  assert.equal(skillAxisForTask('choice'), 'reading')

  const original = emptySkillStats()
  const next = recordSkillOutcome(original, 'dialogue', true)
  assert.deepEqual(next.dialogue, { correct: 1, attempts: 1 })
  assert.deepEqual(original.dialogue, { correct: 0, attempts: 0 })
})

test('calculates 0–100 skill scores and awards badges only with enough attempts', () => {
  const stats = emptySkillStats()
  stats.dialogue = { correct: 4, attempts: 5 }
  stats.listening = { correct: 4, attempts: 4 }
  stats.vocabulary = { correct: 3, attempts: 5 }
  stats.reading = { correct: 0, attempts: 0 }

  const profile = calculateSkillProfile(stats)
  assert.deepEqual(profile.scores, {
    listening: 100,
    vocabulary: 60,
    dialogue: 80,
    reading: 0,
  })
  assert.deepEqual(profile.badges.map((badge) => badge.id), ['natural-speaker'])
})

test('clamps malformed correct counts to the valid attempt range', () => {
  const stats = { ...emptySkillStats(), reading: { correct: 8, attempts: 5 } }
  assert.equal(calculateSkillProfile(stats).scores.reading, 100)
})
