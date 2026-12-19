import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addMissedWord,
  recommendNext,
  recordTaskAttempt,
  recordReviewAnswer,
  REVIEW_INTERVAL_DAYS,
  weakestTaskType,
} from './adaptive.ts'

const DAY_MS = 24 * 60 * 60 * 1000
const now = Date.parse('2026-12-19T12:00:00.000Z')

const scenario = (id, level, tasks) => ({
  id,
  areaId: 'room',
  level,
  title: id,
  npc: { role: 'teacher', name: 'Alex', persona: 'Kind and concise.' },
  goal: 'Practice English.',
  tasks,
})

const task = (type) => ({ type })
const area = (scenarios) => ({ scenarios })

test('weakestTaskType selects the lowest accuracy among available task types', () => {
  const attempts = [
    { taskType: 'listening', correct: true, at: now },
    { taskType: 'listening', correct: true, at: now },
    { taskType: 'fillBlank', correct: false, at: now },
  ]

  assert.equal(weakestTaskType(attempts), 'fillBlank')
  assert.equal(weakestTaskType(attempts, new Set(['listening'])), 'listening')
})

test('recommendNext prioritizes an overdue review card', () => {
  const recommendation = recommendNext({
    level: 'A2',
    reviewQueue: [{ term: 'receipt', step: 0, dueAt: now - 1 }],
  }, area([]), now)

  assert.deepEqual(recommendation, { kind: 'review', term: 'receipt', dueAt: now - 1 })
})

test('recommendNext chooses an available weak task at or below learner level', () => {
  const a1 = scenario('a1-practice', 'A1', [task('listening')])
  const a2 = scenario('a2-vocab', 'A2', [task('fillBlank')])
  const b1 = scenario('b1-vocab', 'B1', [task('fillBlank')])
  const recommendation = recommendNext({
    level: 'A2',
    attempts: [
      { scenarioId: 'a2-vocab', taskIndex: 0, taskType: 'fillBlank', correct: false, at: now },
      { scenarioId: 'a1-practice', taskIndex: 0, taskType: 'listening', correct: true, at: now },
    ],
  }, area([a1, a2, b1]), now)

  assert.equal(recommendation.kind, 'scenario')
  assert.equal(recommendation.scenario.id, 'a2-vocab')
  assert.equal(recommendation.taskType, 'fillBlank')
  assert.equal(recommendation.reason, 'weak-area')
})

test('recommendNext falls back to level practice without task history', () => {
  const a1 = scenario('a1', 'A1', [task('choice')])
  const a2 = scenario('a2', 'A2', [task('listening')])
  const recommendation = recommendNext({ level: 'A2' }, area([a1, a2]), now)

  assert.equal(recommendation.kind, 'scenario')
  assert.equal(recommendation.scenario.id, 'a2')
  assert.equal(recommendation.reason, 'level-practice')
})

test('addMissedWord schedules new or repeated mistakes one day later', () => {
  const original = [{ term: 'menu', step: 2, dueAt: now }]
  const updated = addMissedWord(original, 'MENU', now)

  assert.deepEqual(updated, [{ term: 'MENU', step: 0, dueAt: now + DAY_MS }])
  assert.equal(original[0].step, 2)
  assert.deepEqual(addMissedWord([], '  ', now), [])
})

test('recordTaskAttempt extracts failed words into review cards immutably', () => {
  const user = { level: 'A1', attempts: [], reviewQueue: [] }
  const next = recordTaskAttempt(user, {
    scenarioId: 'room-a1',
    taskIndex: 2,
    taskType: 'objectName',
    correct: false,
    wrongWords: ['keyboard'],
    at: now,
  })

  assert.equal(next.attempts.length, 1)
  assert.deepEqual(next.reviewQueue, [{ term: 'keyboard', step: 0, dueAt: now + DAY_MS }])
  assert.deepEqual(user.attempts, [])
  assert.deepEqual(user.reviewQueue, [])
})

test('recordReviewAnswer applies 1-3-7 spacing, resets misses, and retires mastered cards', () => {
  let queue = addMissedWord([], 'keyboard', now)
  assert.equal(queue[0].dueAt, now + REVIEW_INTERVAL_DAYS[0] * DAY_MS)

  queue = recordReviewAnswer(queue, 'keyboard', true, now + DAY_MS)
  assert.equal(queue[0].step, 1)
  assert.equal(queue[0].dueAt, now + DAY_MS + REVIEW_INTERVAL_DAYS[1] * DAY_MS)

  queue = recordReviewAnswer(queue, 'keyboard', false, now + 4 * DAY_MS)
  assert.equal(queue[0].step, 0)
  assert.equal(queue[0].dueAt, now + 5 * DAY_MS)

  queue = recordReviewAnswer(queue, 'keyboard', true, now + 5 * DAY_MS)
  queue = recordReviewAnswer(queue, 'keyboard', true, now + 9 * DAY_MS)
  assert.equal(queue[0].step, 2)
  assert.equal(queue[0].dueAt, now + 16 * DAY_MS)

  queue = recordReviewAnswer(queue, 'keyboard', true, now + 16 * DAY_MS)
  assert.deepEqual(queue, [])
})
