import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { AreaDef, DuelDef } from '../../types/index.ts'
import { checkAnswer } from '../../game/tasks.ts'
import {
  generateRandomScenario,
  pickInitialScenarioIndex,
  pickNextScenarioIndex,
  shuffleOptions,
  type LevelVocabWord,
} from '../randomScenario.ts'

const ROOT = process.cwd()

function loadJson<T>(relPath: string): T {
  return JSON.parse(readFileSync(resolve(ROOT, relPath), 'utf8')) as T
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

describe('T-35 Random Scenario & Dynamic Word Generator', () => {
  const roomArea = loadJson<AreaDef>('content/areas/room.json')
  const roomVocab = loadJson<{ words: LevelVocabWord[] }>('content/vocabulary/room.json').words
  const roomDuel = loadJson<DuelDef>('content/duels/room.json')

  it('generates varied 5-task scenarios whose answers pass checkAnswer', () => {
    const usedKeys = new Set<string>()
    const set1 = generateRandomScenario({
      areaDef: roomArea,
      levelWords: roomVocab,
      duelRounds: roomDuel.rounds,
      userLevel: 'A1',
      usedKeys,
      setNumber: 1,
      rng: makeSeededRng(42),
    })

    assert.equal(set1.isGenerated, true)
    assert.equal(set1.areaId, 'room')
    assert.equal(set1.tasks.length, 5)

    for (const task of set1.tasks) {
      if (task.type === 'choice' || task.type === 'listening') {
        assert.equal(task.options.length, 4)
        assert.equal(new Set(task.options).size, 4, 'options must be unique')
        assert.equal(checkAnswer(task, task.answer), true)
      } else if (task.type === 'fillBlank' || task.type === 'objectName') {
        assert.ok(task.answer.length >= 1)
        assert.equal(checkAnswer(task, task.answer[0]), true)
      }
    }
  })

  it('produces fresh non-repeating content across consecutive random sets', () => {
    const usedKeys = new Set<string>()
    const rng = makeSeededRng(99)
    const set1 = generateRandomScenario({
      areaDef: roomArea,
      levelWords: roomVocab,
      duelRounds: roomDuel.rounds,
      userLevel: 'A2',
      usedKeys,
      setNumber: 1,
      rng,
    })
    const set2 = generateRandomScenario({
      areaDef: roomArea,
      levelWords: roomVocab,
      duelRounds: roomDuel.rounds,
      userLevel: 'A2',
      usedKeys,
      setNumber: 2,
      rng,
    })

    assert.notEqual(set1.id, set2.id)
    const sig = (t: (typeof set1.tasks)[number]) =>
      t.type === 'choice'
        ? `${t.type}:${t.question}`
        : t.type === 'listening'
          ? `${t.type}:${t.audioText}`
          : t.type === 'fillBlank'
            ? `${t.type}:${t.sentence}`
            : t.type === 'objectName'
              ? `${t.type}:${t.itemId}`
              : t.type
    const sig1 = new Set(set1.tasks.map(sig))
    const overlap = set2.tasks.filter((t) => sig1.has(sig(t)))
    assert.equal(overlap.length, 0, 'consecutive random sets should not repeat tasks')
  })

  it('shuffles options while preserving exact original index mapping', () => {
    const options = ['Alpha', 'Beta', 'Gamma', 'Delta']
    const result = shuffleOptions(options, 2, makeSeededRng(7))
    assert.equal(result.options.length, 4)
    assert.equal(result.options[result.answer], 'Gamma')
    assert.equal(result.originalIndices[result.answer], 2)
    for (let i = 0; i < result.options.length; i += 1) {
      assert.equal(result.options[i], options[result.originalIndices[i]])
    }
  })

  it('picks uncompleted and non-repeating static scenarios randomly', () => {
    const scenarios = roomArea.scenarios
    assert.ok(scenarios.length >= 2)
    const first = pickInitialScenarioIndex(scenarios, [], true, makeSeededRng(13))
    assert.equal(scenarios[first].level, 'A1')

    const next = pickNextScenarioIndex(scenarios, first, [scenarios[first].id], makeSeededRng(17))
    assert.notEqual(next, first)
  })
})
