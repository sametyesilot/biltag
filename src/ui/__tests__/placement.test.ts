import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { LEVELS, isBlank, isPlacementCorrect, scorePlacement, shortTest } from '../placement.ts'
import type { PlacementAnswer } from '../placement.ts'
import type { PlacementQuestion } from '../../types/index.ts'

const questions = JSON.parse(readFileSync(new URL('../../../content/placement.json', import.meta.url), 'utf8')).questions as PlacementQuestion[]
const right = (question: PlacementQuestion): PlacementAnswer => ('answers' in question ? question.answers[0] : question.answer)

test('twelve questions, three per level, one of them typed', () => {
  assert.equal(questions.length, 12)
  for (const level of LEVELS) {
    const own = questions.filter((question) => question.level === level)
    assert.equal(own.length, 3, level)
    assert.equal(own.filter(isBlank).length, 1, level)
  }
  for (const question of questions) {
    if ('answers' in question) {
      assert.equal(question.question.split('___').length, 2, question.question)
      assert.ok(question.tr.trim() && question.answers.length)
    } else assert.ok(question.options[question.answer] !== undefined, question.question)
    assert.ok(isPlacementCorrect(question, right(question)), question.question)
  }
  assert.equal(shortTest(questions).length, 4)
  assert.equal(shortTest(questions).filter(isBlank).length, 2)
})

test('typed words: capitals and spaces are forgiven, other words and no answer are not', () => {
  const went = questions.find((question) => 'answers' in question && question.answers.includes('went'))!
  assert.ok(isPlacementCorrect(went, '  Went '))
  for (const answer of ['go', '', ' ', 0, undefined]) assert.equal(isPlacementCorrect(went, answer), false)
})

test('the level follows the answers', () => {
  const upTo = (count: number) =>
    scorePlacement(questions, Object.fromEntries(questions.map((question, i) => [i, LEVELS.indexOf(question.level) < count ? right(question) : 'x'])))
  assert.deepEqual([0, 1, 2, 3, 4].map(upTo), ['A1', 'A1', 'A2', 'B1', 'B2'])
  // One wrong answer per level still passes it.
  const blanksWrong = Object.fromEntries(questions.map((question, i) => [i, isBlank(question) ? '' : right(question)]))
  assert.equal(scorePlacement(questions, blanksWrong), 'B2')
})
