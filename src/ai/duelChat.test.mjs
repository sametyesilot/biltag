import assert from 'node:assert/strict'
import test from 'node:test'
import { gradeDuelChat, mayContainPersonalData, scoreChat } from './index.ts'
import { recordDuelChatLearning } from '../game/duelChat.ts'
import { emptySkillStats } from '../game/skills.ts'

test('scores normalized target phrases once and ignores opponent or duplicate spam', () => {
  const result = scoreChat([
    { speaker: 'self', text: "I'd like a table, please!" },
    { speaker: 'self', text: "I'd like a table, please!" },
    { speaker: 'opponent', text: 'Could I see the menu?' },
  ], ["I'd like a table, please", 'Could I see the menu?'])

  assert.deepEqual(result.matchedPhrases, ["id like a table please"])
  assert.deepEqual(result.missedPhrases, ['could i see the menu'])
  assert.equal(result.phrasePoints, 10)
  assert.equal(result.score, 10)
})

test('repeat use has diminishing returns and peer votes contribute at most 20 points', () => {
  const messages = [
    { speaker: 'self', text: 'Could I see the menu?' },
    { speaker: 'self', text: 'Could I see the menu? Could I see the menu?' },
  ]
  const result = scoreChat(messages, ['Could I see the menu?'], { naturalVotes: 12, totalVotes: 10 })

  assert.equal(result.phrasePoints, 11)
  assert.equal(result.naturalVotePoints, 20)
  assert.equal(result.score, 31)
})

test('invalid vote counts cannot inflate a chat score', () => {
  const result = scoreChat([], [], { naturalVotes: 100, totalVotes: 0 })
  assert.equal(result.naturalVotePoints, 0)
  assert.equal(result.score, 0)
})

test('duel chat learning records low-quality phrases for review and dialogue skill', () => {
  const originalUser = { level: 'A2', attempts: [], reviewQueue: [] }
  const originalSkills = emptySkillStats()
  const updated = recordDuelChatLearning(originalUser, originalSkills, {
    score: 55,
    lowQualityPhrases: ['  Could I have a receipt? ', 'Could I have a receipt?'],
    at: 100,
  })

  assert.deepEqual(updated.adaptiveUser.reviewQueue, [
    { term: 'Could I have a receipt?', step: 0, dueAt: 100 + 24 * 60 * 60 * 1000 },
  ])
  assert.deepEqual(updated.skillStats.dialogue, { correct: 0, attempts: 1 })
  assert.deepEqual(originalUser.reviewQueue, [])
  assert.deepEqual(originalSkills.dialogue, { correct: 0, attempts: 0 })
})

test('Gemini duel grading returns a local result when contact details are present or service is unavailable', async () => {
  const messages = [
    { speaker: 'self', text: 'Could I see the menu? Call me at +1 555 123 4567.' },
  ]
  const result = await gradeDuelChat(messages, ['Could I see the menu?'])
  assert.equal(result.score, 10)
  assert.deepEqual(result.matchedPhrases, ['could i see the menu'])
  assert.equal(typeof result.feedback, 'string')
})

test('PII guard blocks contact details and personal introductions before Gemini calls', () => {
  assert.equal(mayContainPersonalData([{ speaker: 'self', text: 'My name is Deniz.' }]), true)
  assert.equal(mayContainPersonalData([{ speaker: 'self', text: 'Email me at learner@example.com.' }]), true)
  assert.equal(mayContainPersonalData([{ speaker: 'self', text: 'Could I have a return ticket, please?' }]), false)
})
