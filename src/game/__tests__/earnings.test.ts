import assert from 'node:assert/strict'
import test from 'node:test'
import { DAILY_COIN_LIMIT, earn, nextStreak, shownStreak } from '../earnings.ts'

test('streak: same day keeps, next day raises, a gap starts over, a shield covers one day', () => {
  const at = (streak: number, streakDay?: string) => ({ streak, streakDay })
  assert.equal(nextStreak(at(0), '2026-12-19').streak, 1)
  assert.equal(nextStreak(at(3, '2026-12-19'), '2026-12-19').streak, 3)
  assert.equal(nextStreak(at(3, '2026-12-31'), '2027-01-01').streak, 4)
  assert.equal(nextStreak(at(3, '2026-12-17'), '2026-12-19').streak, 1)
  assert.equal(nextStreak(at(3, '2026-12-17'), '2026-12-19', 1).streak, 4)
  assert.equal(shownStreak(at(3, '2026-12-18'), '2026-12-19'), 3)
  assert.equal(shownStreak(at(3, '2026-12-17'), '2026-12-19'), 0)
})

test('coins stop at the daily limit and start again the next day', () => {
  const profile = { coin: 10, streak: 0, earnDay: '2026-12-19', earnToday: DAILY_COIN_LIMIT - 5 }
  assert.deepEqual(earn(profile, 20, '2026-12-19'), {
    granted: 5,
    fields: { coin: 15, earnDay: '2026-12-19', earnToday: DAILY_COIN_LIMIT },
  })
  assert.deepEqual(earn({ ...profile, earnToday: DAILY_COIN_LIMIT }, 20, '2026-12-19'), { granted: 0, fields: {} })
  assert.equal(earn(profile, 20, '2026-12-20').fields.earnToday, 20)
})
