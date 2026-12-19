import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { AreaDef } from '../../types/index.ts'
import { generateRandomScenario } from '../randomScenario.ts'
import { letterSteps, openLetters, taskHints } from '../hintSteps.ts'

const AREAS = ['room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'pizzeria', 'market', 'gym', 'pharmacy']
const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../content/${path}`, import.meta.url), 'utf8'))
const hasWord = (text: string, word: string) =>
  text.toLowerCase().split(/[^\p{L}']+/u).join(' ').split(' ').includes(word.toLowerCase())

test('letters open one step at a time and end with the whole answer', () => {
  assert.equal(openLetters('receipt', 1).join(''), 'r______')
  assert.equal(openLetters('french press', 1).join(''), 'f_____ _____')
  for (const answer of ['a', 'up', "wouldn't", 'vintage espresso machine']) {
    assert.equal(openLetters(answer, letterSteps(answer)).join(''), answer)
  }
})

test('story tasks have two written hints that do not give the answer away', () => {
  for (const id of AREAS) {
    const area: AreaDef = read(`areas/${id}.json`)
    for (const task of area.scenarios.flatMap((s) => s.tasks)) {
      if (task.type !== 'fillBlank') continue
      const hints = taskHints(task, area.vocabulary)
      assert.equal(hints.length, 2, task.sentence)
      const english = [...hints[1].text.matchAll(/“([^”]+)”/g)].map((m) => m[1]).join(' ')
      assert.ok(!hasWord(english, task.answer[0]), `${task.sentence}: ${hints[1].text}`)
    }
  }
})

test('random tasks get a meaning or an example sentence without the answer', () => {
  for (const id of AREAS) {
    const areaDef: AreaDef = read(`areas/${id}.json`)
    const levelWords = read(`vocabulary/${id}.json`).words
    for (let set = 0; set < 30; set += 1) {
      for (const task of generateRandomScenario({ areaDef, levelWords }).tasks) {
        if (task.type !== 'fillBlank' && task.type !== 'objectName') continue
        const hints = taskHints(task, [...levelWords, ...areaDef.vocabulary], task.type === 'objectName' ? areaDef.items.find((i) => i.id === task.itemId) : undefined)
        if (task.type === 'fillBlank') assert.ok(hints.length >= 1, task.sentence)
        for (const hint of hints) assert.ok(hint.label === 'Anlamı' || !hasWord(hint.text, task.answer[0]), `${task.answer[0]}: ${hint.text}`)
      }
    }
  }
})

test('every shop item has an example sentence that hides its name', () => {
  for (const id of AREAS) {
    const area: AreaDef = read(`areas/${id}.json`)
    const words = [...read(`vocabulary/${id}.json`).words, ...area.vocabulary]
    for (const item of area.items) {
      const reward = { coin: 1, areaToken: 1 }
      const [hint] = taskHints({ type: 'objectName', itemId: item.id, answer: [item.nameEn], reward }, words, item)
      assert.ok(hint?.text.includes('___') && !hasWord(hint.text, item.nameEn), item.id)
    }
  }
})
