import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clearAreaDustAfterTask,
  DUSTY_AFTER_MS,
  isAreaDusty,
  refreshAreaDustiness,
} from './streak.ts'

const baseTime = Date.parse('2026-12-19T12:00:00.000Z')
const areaState = () => ({
  tokens: 0,
  power: 0,
  placed: {},
  owned: [],
  completedScenarios: [],
})

test('area becomes dusty at exactly 48 hours of inactivity', () => {
  assert.equal(isAreaDusty(baseTime, baseTime + DUSTY_AFTER_MS - 1), false)
  assert.equal(isAreaDusty(baseTime, baseTime + DUSTY_AFTER_MS), true)
})

test('accepts Date and Firebase Timestamp-like values and ignores future activity', () => {
  const lastVisited = new Date(baseTime)
  const now = baseTime + DUSTY_AFTER_MS

  assert.equal(isAreaDusty(lastVisited, new Date(now)), true)
  assert.equal(isAreaDusty({ toMillis: () => baseTime }, { toMillis: () => now }), true)
  assert.equal(isAreaDusty({ toDate: () => lastVisited }, now), true)
  assert.equal(isAreaDusty(now + 1, now), false)
})

test('refreshAreaDustiness returns a new area state with the calculated flag', () => {
  const original = areaState()
  const refreshed = refreshAreaDustiness(original, baseTime, baseTime + DUSTY_AFTER_MS)

  assert.equal(refreshed.dusty, true)
  assert.equal('dusty' in original, false)
  assert.notEqual(refreshed, original)
})

test('clearAreaDustAfterTask clears dust immutably', () => {
  const dusty = { ...areaState(), dusty: true }
  const cleared = clearAreaDustAfterTask(dusty)

  assert.equal(cleared.dusty, false)
  assert.equal(dusty.dusty, true)
})

test('invalid timestamps throw a clear range error', () => {
  assert.throws(() => isAreaDusty(Number.NaN, baseTime), RangeError)
})
