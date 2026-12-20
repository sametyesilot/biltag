import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import type { AreaDef } from '../../types/index.ts'
import { generateRandomScenario } from '../randomScenario.ts'
import { buildMistakeEntries, buildReviewPracticeTask } from '../mistakesModel.ts'
import { hasSlotName } from '../slotName.ts'
import { missedWord } from '../taskWord.ts'

const dir = new URL('../../../content/areas/', import.meta.url)
const areas = readdirSync(dir)
  .filter((name) => name.endsWith('.json') && !name.startsWith('_'))
  .map((name) => JSON.parse(readFileSync(new URL(name, dir), 'utf8')) as AreaDef)

test('every place in the rooms has a Turkish name', () => {
  assert.deepEqual(areas.flatMap((area) => area.slots.map((slot) => slot.id)).filter((id) => !hasSlotName(id)), [])
})

test('a wrong choice names the word or phrase that was asked', () => {
  const cafe = areas.find((area) => area.id === 'cafe')!
  assert.equal(missedWord(cafe.scenarios[0].tasks[0], cafe), 'Can I have a latte, please?')
  for (let set = 0; set < 30; set += 1)
    for (const task of generateRandomScenario({ areaDef: cafe }).tasks)
      if (task.type === 'choice' && /Türkçesi nedir|İngilizce kelime hangisidir/.test(task.question)) assert.ok(missedWord(task, cafe), task.question)
})

test('a missed phrase is asked among other phrases', () => {
  const [entry] = buildMistakeEntries([{ term: 'can i have a latte, please?', step: 0, dueAt: 0 }], [], areas, 1)
  assert.equal(entry.term, 'Can I have a latte, please?')
  const meanings = new Set(areas.flatMap((area) => area.phrases.map((phrase) => phrase.tr.trim())))
  const task = buildReviewPracticeTask(entry, areas)
  assert.equal(task.options?.length, 4)
  assert.ok(task.options!.every((option) => meanings.has(option)))
})
