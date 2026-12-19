import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { applyDuelResult, duelBadges, duelDay, emptyDuelStats } from '../../game/duelStats.ts'
import type { DuelDef, DuelSession } from '../../types/duel.ts'
import { calculateDuelReward } from '../../game/duelRewards.ts'
import { judgeDuel, knockWait, nextStep, normalizeDuel, pickRounds, sideOf, tallyDuel, winnerOf } from '../duel.ts'
import { duelBlockedReason, selectCandidates } from '../lobby.ts'

const def: DuelDef = JSON.parse(readFileSync(new URL('../../../content/duels/cafe.json', import.meta.url), 'utf8'))
const roundIds = def.rounds.slice(0, 5).map((round) => round.id)
const pick = (round: number, quality: number) =>
  def.rounds[round].options.findIndex((option) => option.quality === quality)
const duel = (patch: Partial<DuelSession> = {}): DuelSession =>
  normalizeDuel('d1', {
    areaId: 'cafe', hostAreaId: 'cafe', mode: 'quick', status: 'active', hostUid: 'h', guestUid: 'g', hostRoomId: 'room-1',
    hostName: 'Ada', guestName: 'Ali', roundIds, roundCount: 5, round: 0, roundStartedAt: 100_000,
    createdAt: 90_000, expiresAt: 105_000, ...patch,
  })

test('host drives the clock; the guest only waits', () => {
  assert.deepEqual(nextStep(duel({ status: 'invited' }), 'h', def), { type: 'expire', at: 105_000 })
  assert.equal(nextStep(duel({ status: 'invited' }), 'g', def), null)
  assert.deepEqual(nextStep(duel({ status: 'countdown' }), 'h', def), { type: 'start', at: 103_000 })
  assert.deepEqual(nextStep(duel(), 'h', def), { type: 'advance', at: 117_000 })
  assert.deepEqual(nextStep(duel({ round: 4 }), 'h', def), { type: 'finish', at: 117_000 })
  assert.equal(nextStep(duel(), 'g', def), null)
  assert.equal(nextStep(duel({ status: 'finished' }), 'h', def), null)
})
test('a round ends early once both players answered', () => {
  const id = roundIds[0]
  const answers = { h: { [id]: { choice: 0, ms: 2000 } }, g: { [id]: { choice: 1, ms: 4000 } } }
  assert.deepEqual(nextStep(duel({ answers }), 'h', def), { type: 'advance', at: 105_500 })
})
test('either side claims the win ten seconds after the other drops', () => {
  assert.deepEqual(nextStep(duel({ gone: { h: 101_000 } }), 'g', def), { type: 'forfeit', at: 111_000 })
  assert.deepEqual(nextStep(duel({ gone: { g: 101_000 } }), 'h', def), { type: 'forfeit', at: 111_000 })
  assert.equal(nextStep(duel({ gone: { g: 101_000 } }), 'g', def), null)
})
test('tally ignores unknown rounds and options and picks the winner', () => {
  const session = duel({
    answers: {
      h: { [roundIds[0]]: { choice: pick(0, 3), ms: 0 }, nope: { choice: 0, ms: 0 } },
      g: { [roundIds[0]]: { choice: pick(0, 0), ms: 0 }, [roundIds[1]]: { choice: 9, ms: 0 } },
    },
  })
  const scores = tallyDuel(session, def)
  assert.deepEqual(scores, { h: 35, g: 0 })
  assert.equal(winnerOf(session, scores), 'h')
  assert.equal(winnerOf(session, { h: 5, g: 5 }), 'g')
  assert.equal(winnerOf(duel(), { h: 0, g: 0 }), null)
  assert.equal(sideOf(session, 'g').answered, true)
})
test('verdict needs two matching reports', () => {
  const answers = { h: { [roundIds[0]]: { choice: pick(0, 3), ms: 0 } }, g: { [roundIds[0]]: { choice: pick(0, 0), ms: 0 } } }
  const scores = { h: 35, g: 0 }
  const done = { status: 'finished', answers, scores, winnerUid: 'h' } as const
  const ok = { host: 35, guest: 0 }
  assert.equal(judgeDuel(duel({ ...done, results: { h: ok } }), 'h', scores), null)
  assert.equal(judgeDuel(duel({ ...done, results: { h: ok, g: ok } }), 'h', scores), 'win')
  assert.equal(judgeDuel(duel({ ...done, results: { h: ok, g: ok } }), 'g', scores), 'loss')
  assert.equal(judgeDuel(duel({ ...done, results: { h: ok, g: { host: 0, guest: 35 } } }), 'h', scores), 'disputed')
  assert.equal(judgeDuel(duel({ ...done, scores: { h: 70, g: 0 }, results: { h: ok, g: ok } }), 'h', scores), 'disputed')
  assert.equal(judgeDuel(duel({ ...done, answers: { h: answers.h }, results: { h: ok, g: ok } }), 'g', scores), 'void')
})
test('forfeit pays the one who stayed only after a real answer', () => {
  const answers = { g: { [roundIds[0]]: { choice: 0, ms: 5 } } }
  assert.equal(judgeDuel(duel({ status: 'forfeit', winnerUid: 'g', answers }), 'g', {}), 'win')
  assert.equal(judgeDuel(duel({ status: 'forfeit', winnerUid: 'g' }), 'g', {}), 'void')
  assert.equal(judgeDuel(duel({ status: 'forfeit', winnerUid: 'g' }), 'h', {}), 'void')
  assert.equal(judgeDuel(duel({ status: 'declined' }), 'h', {}), 'void')
})
test('duel record: streak, pair limit, daily reset and rating floor', () => {
  const day = duelDay(Date.UTC(2026, 11, 19, 12))
  let stats = emptyDuelStats()
  for (let i = 0; i < 3; i++) stats = applyDuelResult(stats, 'win', 'x', day)!
  assert.deepEqual([stats.rating, stats.wins, stats.streak, stats.dayCount, stats.pairCounts.x], [1048, 3, 3, 3, 3])
  assert.equal(applyDuelResult(stats, 'win', 'x', day), null)
  assert.equal(applyDuelResult(stats, 'loss', 'y', day)!.streak, 0)
  assert.deepEqual(applyDuelResult(stats, 'draw', 'x', '2026-12-20')!.pairCounts, { x: 1 })
  assert.equal(applyDuelResult({ ...stats, rating: 3 }, 'loss', 'y', day)!.rating, 0)
  assert.deepEqual(duelBadges(25).map((badge) => badge.earned), [true, true, false])
})
test('rounds follow the weaker player and are the same for the same seed', () => {
  const level = (id: string) => def.rounds.find((round) => round.id === id)!.level
  const picked = pickRounds(def, 'quick', 's1', 'B2', 'A1')
  assert.equal(new Set(picked).size, 5)
  assert.deepEqual(picked, pickRounds(def, 'quick', 's1', 'B2', 'A1'))
  const beginner = def.rounds.filter((round) => round.level === 'A1').length
  assert.equal(picked.filter((id) => level(id) === 'A1').length, Math.min(5, beginner))
  assert.equal(picked.some((id) => level(id) === 'B2'), false)
  assert.equal(pickRounds(def, 'chat', 's1', null, 'B1').length, 1)
})
test('reward: full, half after eight a day, none after three with one opponent', () => {
  const base = { outcome: 'win' as const, pairRewardsToday: 0, areaState: { tokens: 0, power: 0, placed: {}, owned: [], completedScenarios: [] }, items: [] }
  assert.deepEqual(calculateDuelReward({ ...base, fullRewardsToday: 7 }).reward, { coin: 25, areaToken: 10 })
  assert.deepEqual(calculateDuelReward({ ...base, fullRewardsToday: 8 }).reward, { coin: 12, areaToken: 5 })
  assert.deepEqual(calculateDuelReward({ ...base, fullRewardsToday: 9, pairRewardsToday: 3 }).limit, 'pair')
  assert.deepEqual([1, 2, 3, 9].map(knockWait), [10_000, 20_000, 40_000, 120_000])
})
test('candidates: idle players only, invitable first, never self or blocked', () => {
  const row = (displayName: string, status: 'idle' | 'solving' | 'duel', dnd = false) => ({ displayName, status, dnd, roomId: 'room-1', areaId: 'cafe' as const })
  const list = selectCandidates(
    { me: row('Ben', 'idle'), a: row('Can', 'idle'), b: row('Ada', 'idle', true), c: row('Ece', 'solving'), d: row('Efe', 'duel'), e: row('Su', 'idle') },
    'me', new Set(['e']),
  )
  assert.deepEqual(list.map((p) => [p.uid, p.invitable]), [['a', true], ['c', true], ['b', false], ['d', false]])
  assert.equal(duelBlockedReason({ status: 'solving' }), undefined)
  assert.ok(duelBlockedReason({ status: 'duel' }) && duelBlockedReason({ status: 'idle', dnd: true }) && duelBlockedReason({ status: 'idle', online: false }))
})
