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

  it('adds one sentence to say aloud only where the browser can listen, never as the first task', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const input = { areaDef: roomArea, levelWords: roomVocab, duelRounds: roomDuel.rounds, rng: makeSeededRng(seed) }
      const { tasks } = generateRandomScenario({ ...input, speaking: true })
      assert.equal(tasks.length, 5)
      assert.equal(tasks.filter((t) => t.type === 'speaking').length, 1)
      assert.notEqual(tasks[0].type, 'speaking')
      assert.ok(generateRandomScenario(input).tasks.every((t) => t.type !== 'speaking'))
    }
  })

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

  it('never repeats the same word across translation, listening, and fillBlank tasks', () => {
    const words: LevelVocabWord[] = [
      { en: 'window', level: 'A1', tr: 'pencere', example: 'Open the window now.', exampleTr: 'Pencereyi şimdi aç.' },
      { en: 'pillow', level: 'A1', tr: 'yastık', example: 'This pillow is soft.', exampleTr: 'Bu yastık yumuşak.' },
      { en: 'blanket', level: 'A1', tr: 'battaniye', example: 'Take a warm blanket.', exampleTr: 'Sıcak bir battaniye al.' },
      { en: 'mirror', level: 'A1', tr: 'ayna', example: 'Look in the mirror.', exampleTr: 'Aynaya bak.' },
      { en: 'curtain', level: 'A1', tr: 'perde', example: 'Close the curtain please.', exampleTr: 'Lütfen perdeyi kapat.' },
      { en: 'carpet', level: 'A1', tr: 'halı', example: 'Clean the carpet today.', exampleTr: 'Bugün halıyı temizle.' },
      { en: 'drawer', level: 'A1', tr: 'çekmece', example: 'Check the top drawer.', exampleTr: 'Üst çekmeceye bak.' },
      { en: 'shelf', level: 'A1', tr: 'raf', example: 'Put it on the shelf.', exampleTr: 'Rafa koy.' },
      { en: 'clock', level: 'A1', tr: 'saat', example: 'The clock is loud.', exampleTr: 'Saat gürültülü.' },
      { en: 'chair', level: 'A1', tr: 'sandalye', example: 'Move the chair here.', exampleTr: 'Sandalyeyi buraya çek.' },
    ]
    const minimalArea: AreaDef = {
      ...roomArea,
      vocabulary: [],
      phrases: [],
      items: [],
    }
    const extractWord = (task: ReturnType<typeof generateRandomScenario>['tasks'][number]): string | null => {
      if (task.type === 'fillBlank') return task.answer[0].toLowerCase()
      if (task.type === 'listening') {
        const match = words.find((w) => w.example === task.audioText)
        return match ? match.en.toLowerCase() : null
      }
      if (task.type === 'choice') {
        const enMatch = task.question.match(/^"([^"]+)" kelimesinin/)
        if (enMatch) return enMatch[1].toLowerCase()
        const answerText = task.options[task.answer]?.toLowerCase()
        const trMatch = words.find((w) => w.en.toLowerCase() === answerText)
        return trMatch ? trMatch.en.toLowerCase() : null
      }
      return null
    }

    const usedKeys = new Set<string>()
    const rng = makeSeededRng(2026)
    const set1 = generateRandomScenario({
      areaDef: minimalArea,
      levelWords: words,
      duelRounds: [],
      userLevel: 'A1',
      usedKeys,
      taskCount: 4,
      setNumber: 1,
      rng,
    })
    const set2 = generateRandomScenario({
      areaDef: minimalArea,
      levelWords: words,
      duelRounds: [],
      userLevel: 'A1',
      usedKeys,
      taskCount: 4,
      setNumber: 2,
      rng,
    })

    const words1 = set1.tasks.map(extractWord).filter((w): w is string => w !== null)
    const words2 = set2.tasks.map(extractWord).filter((w): w is string => w !== null)
    assert.equal(words1.length, 4)
    assert.equal(words2.length, 4)
    assert.equal(new Set(words1).size, 4, 'same word repeated within set 1 across task types')
    assert.equal(new Set(words2).size, 4, 'same word repeated within set 2 across task types')
    assert.equal(
      new Set([...words1, ...words2]).size,
      8,
      'word used in one task type reappeared in another task type in the next set',
    )
  })

  it('never repeats a phrase between listening and situation tasks or an object name as vocab', () => {
    const minimalArea: AreaDef = {
      ...roomArea,
      vocabulary: [
        { en: 'Desk Lamp', tr: 'Masa Lambası', example: 'Turn on the desk lamp.' },
        { en: 'Keyboard', tr: 'Klavye', example: 'Type on the keyboard.' },
        { en: 'Monitor', tr: 'Monitör', example: 'Clean the monitor.' },
        { en: 'Mouse', tr: 'Fare', example: 'Click the mouse.' },
      ],
      items: [
        {
          id: 'desk-lamp',
          areaId: 'room',
          nameEn: 'Desk Lamp',
          nameTr: 'Masa Lambası',
          category: 'lighting',
          model: '/models/items/room/desk-lamp.glb',
          rarity: 'common',
          price: { coin: 20, areaToken: 0 },
          power: 10,
        },
      ],
      phrases: [
        { en: 'Good morning!', tr: 'Günaydın!', context: 'Sabah selamı' },
        { en: 'Time to study.', tr: 'Çalışma zamanı.', context: 'Derse başlarken' },
        { en: 'Take a break.', tr: 'Mola ver.', context: 'Yorulunca' },
        { en: 'See you soon.', tr: 'Yakında görüşürüz.', context: 'Veda ederken' },
      ],
    }

    for (let seed = 1; seed <= 10; seed += 1) {
      const scenario = generateRandomScenario({
        areaDef: minimalArea,
        levelWords: [],
        duelRounds: [],
        userLevel: 'A1',
        usedKeys: new Set<string>(),
        taskCount: 5,
        setNumber: seed,
        rng: makeSeededRng(seed * 31),
      })

      const seenConcepts = new Set<string>()
      for (const task of scenario.tasks) {
        let concept: string | null = null
        if (task.type === 'objectName') {
          concept = `vocab:${task.answer[0].toLowerCase()}`
        } else if (task.type === 'fillBlank') {
          concept = `vocab:${task.answer[0].toLowerCase()}`
        } else if (task.type === 'listening') {
          concept = `phrase:${task.audioText.toLowerCase()}`
        } else if (task.type === 'choice') {
          if (task.question.startsWith('Durum:')) {
            concept = `phrase:${task.options[task.answer].toLowerCase()}`
          } else {
            const enMatch = task.question.match(/^"([^"]+)" kelimesinin/)
            concept = enMatch
              ? `vocab:${enMatch[1].toLowerCase()}`
              : `vocab:${task.options[task.answer].toLowerCase()}`
          }
        }
        if (concept) {
          assert.equal(seenConcepts.has(concept), false, `duplicate concept ${concept} in seed ${seed}`)
          seenConcepts.add(concept)
        }
      }
    }
  })
})

it('C1 and C2 words come to C1 and C2 learners only', () => {
  const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../content/${path}`, import.meta.url), 'utf8'))
  const words = read('vocabulary/kitchen.json').words as { en: string; tr: string; level: string }[]
  const hard = words.filter((w) => w.level.startsWith('C'))
  const shown = (userLevel: 'A1' | 'B2' | 'C1' | 'C2') => {
    let text = ''
    for (let set = 0; set < 60; set += 1)
      text += JSON.stringify(generateRandomScenario({ areaDef: read('areas/kitchen.json'), levelWords: words as never, userLevel }).tasks)
    return new Set(hard.filter((w) => text.includes(`"${w.tr}"`) || text.includes(`"${w.en}"`)).map((w) => w.level))
  }
  assert.deepEqual([...shown('A1')], [])
  assert.deepEqual([...shown('B2')], [])
  assert.deepEqual([...shown('C1')], ['C1'])
  assert.deepEqual([...shown('C2')].sort(), ['C1', 'C2'])
})
