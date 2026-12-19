import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { AreaDef } from '../../types/index.ts'
import type { ReviewCard } from '../../game/adaptive.ts'
import {
  applyLocalReviewAnswer,
  buildMistakeEntries,
  buildReviewPracticeTask,
  checkReviewTypingAnswer,
  formatReviewSchedule,
  type WrongWord,
} from '../mistakesModel.ts'

const ROOT = process.cwd()
const DAY_MS = 24 * 60 * 60 * 1000

function loadArea(id: string): AreaDef {
  return JSON.parse(readFileSync(resolve(ROOT, `content/areas/${id}.json`), 'utf8')) as AreaDef
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

describe('T-37 MistakesPanel model (Yanlışlarım)', () => {
  const room = loadArea('room')
  const now = 1_750_000_000_000

  it('merges reviewQueue and wrongWords, sorts due first, and attaches area metadata', () => {
    const firstWord = room.vocabulary[0]
    const secondWord = room.vocabulary[1]
    assert.ok(firstWord && secondWord)

    const reviewQueue: ReviewCard[] = [
      { term: secondWord.en, step: 1, dueAt: now + 2 * DAY_MS },
      { term: firstWord.en, step: 0, dueAt: now - 1000 },
    ]
    const wrongWords: WrongWord[] = [
      { word: firstWord.en.toLowerCase(), count: 3, lastAt: now - DAY_MS, nextReviewAt: now - 1000 },
      { word: 'mastered-term', count: 2, lastAt: now - 8 * DAY_MS, nextReviewAt: now - DAY_MS },
    ]

    const entries = buildMistakeEntries(reviewQueue, wrongWords, [room], now)
    assert.equal(entries.length, 3)
    assert.equal(entries[0].status, 'due')
    assert.equal(entries[0].term, firstWord.en)
    assert.equal(entries[0].missCount, 3)
    assert.equal(entries[0].tr, firstWord.tr)
    assert.equal(entries[0].areaId, 'room')

    assert.equal(entries[1].status, 'scheduled')
    assert.equal(entries[1].term, secondWord.en)
    assert.equal(entries[1].step, 1)

    assert.equal(entries[2].status, 'mastered')
    assert.equal(entries[2].term, 'mastered-term')
  })

  it('formats review schedules clearly in Turkish', () => {
    assert.equal(formatReviewSchedule({ status: 'due', dueAt: now - 100 }, now), 'Tekrar zamanı')
    assert.equal(formatReviewSchedule({ status: 'mastered', dueAt: now }, now), 'Öğrenildi')
    assert.equal(
      formatReviewSchedule({ status: 'scheduled', dueAt: now + 5 * 60 * 60 * 1000 }, now),
      '5 saat sonra',
    )
    assert.equal(
      formatReviewSchedule({ status: 'scheduled', dueAt: now + 3 * DAY_MS }, now),
      '3 gün sonra',
    )
  })

  it('builds 4-choice practice tasks for known words and typing fallback for unknown words', () => {
    const known = buildMistakeEntries(
      [{ term: room.vocabulary[0].en, step: 0, dueAt: now - 1000 }],
      [],
      [room],
      now,
    )[0]
    const choiceTask = buildReviewPracticeTask(known, [room], makeSeededRng(42))
    assert.equal(choiceTask.mode, 'choice')
    assert.equal(choiceTask.options?.length, 4)
    assert.equal(new Set(choiceTask.options).size, 4)
    assert.equal(choiceTask.options?.[choiceTask.correctIndex ?? -1], known.tr)

    const unknown = buildMistakeEntries(
      [{ term: 'serendipity', step: 0, dueAt: now - 1000 }],
      [],
      [room],
      now,
    )[0]
    const typingTask = buildReviewPracticeTask(unknown, [room], makeSeededRng(42))
    assert.equal(typingTask.mode, 'typing')
    assert.equal(checkReviewTypingAnswer('serendipity', '  Serendipity! '), true)
    assert.equal(checkReviewTypingAnswer('serendipity', 'other'), false)
  })

  it('advances and retires review cards via recordReviewAnswer', () => {
    let queue: ReviewCard[] = [{ term: 'keyboard', step: 0, dueAt: now - 1000 }]

    const step1 = applyLocalReviewAnswer(queue, 'keyboard', true, now)
    assert.equal(step1.mastered, false)
    assert.equal(step1.nextStep, 1)
    assert.equal(step1.nextDueAt, now + 3 * DAY_MS)
    queue = step1.nextQueue

    const missed = applyLocalReviewAnswer(queue, 'keyboard', false, now + 3 * DAY_MS)
    assert.equal(missed.mastered, false)
    assert.equal(missed.nextStep, 0)
    queue = missed.nextQueue

    const backTo1 = applyLocalReviewAnswer(queue, 'keyboard', true, now + 4 * DAY_MS)
    const to2 = applyLocalReviewAnswer(backTo1.nextQueue, 'keyboard', true, now + 7 * DAY_MS)
    assert.equal(to2.nextStep, 2)

    const retired = applyLocalReviewAnswer(to2.nextQueue, 'keyboard', true, now + 14 * DAY_MS)
    assert.equal(retired.mastered, true)
    assert.equal(retired.nextQueue.length, 0)
  })
})
