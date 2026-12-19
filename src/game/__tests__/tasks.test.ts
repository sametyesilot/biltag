import test from 'node:test'
import assert from 'node:assert/strict'
import { checkAnswer, createDialogueRunner, nextTask } from '../tasks.ts'

test('text and index grading', () => {
  for (const type of ['objectName', 'fillBlank']) {
    assert.ok(checkAnswer({ type, answer: ["I'm Sam"] }, ' I AM Sam! '))
    assert.ok(checkAnswer({ type, answer: ['I am'] }, 'I’m'))
    assert.ok(!checkAnswer({ type, answer: ['cat'] }, 'cats'))
  }
  for (const type of ['choice', 'listening']) {
    assert.ok(checkAnswer({ type, answer: 0 }, 0))
    assert.ok(!checkAnswer({ type, answer: 0 }, '0'))
  }
})
test('dialogue retries, completes once and advances scenario', () => {
  const task = {
    type: 'dialogue',
    script: ['a', 'b', 'c'].map((npc) => ({
      npc,
      choices: [
        { correct: false, feedback: 'retry' },
        { correct: true, feedback: 'ok' },
      ],
    })),
  }
  const runner = createDialogueRunner(task)
  assert.equal(runner.choose(0).feedback, 'retry')
  assert.equal(runner.step, 0)
  assert.equal(runner.choose(1).done, false)
  assert.equal(runner.npcLine, 'b')
  runner.choose(1)
  assert.equal(runner.choose(1).done, true)
  assert.equal(runner.choose(1).correct, false)
  assert.equal(nextTask({ tasks: [task] }, 0), task)
  assert.equal(nextTask({ tasks: [task] }, 1), null)
})
