import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const validator = 'scripts/content/validate.py'

function validateFixture(sourcePath, mutate) {
  const directory = mkdtempSync(join(tmpdir(), 'biltag-content-'))
  const fixturePath = join(directory, 'fixture.json')
  const content = JSON.parse(readFileSync(sourcePath, 'utf8'))
  mutate(content)
  writeFileSync(fixturePath, JSON.stringify(content))
  const result = spawnSync('python3', [validator, fixturePath], { encoding: 'utf8' })
  rmSync(directory, { recursive: true, force: true })
  return result
}

test('content validator accepts current duels and the exam set', () => {
  const result = spawnSync('python3', [
    validator,
    'content/duels/cafe.json',
    'content/duels/kitchen.json',
    'content/duels/pizzeria.json',
    'content/duels/transit.json',
    'content/duels/market.json',
    'content/exam.json',
  ], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /OK\s+content\/duels\/transit\.json/)
  assert.match(result.stdout, /OK\s+content\/duels\/market\.json/)
  assert.match(result.stdout, /OK\s+content\/exam\.json/)
})

test('content validator exits with an error for an invalid duel quality distribution', () => {
  const result = validateFixture('content/duels/transit.json', (duel) => {
    duel.rounds[0].options[0].quality = 2
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /quality 0, 1, 2, 3/)
})

test('content validator enforces invitation phrase count and area phrase references', () => {
  const result = validateFixture('content/duels/transit.json', (duel) => {
    duel.inviteLines = duel.inviteLines.slice(0, 3)
    duel.roleCards[0].roleA.targetPhrases[0] = 'a phrase absent from the transit area'
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /inviteLines: en az 4/)
  assert.match(result.stdout, /target phrase alan kalıplarında yok/)
})

test('content validator exits with an error for an out-of-range exam answer', () => {
  const result = validateFixture('content/exam.json', (exam) => {
    exam.questions[0].answer = exam.questions[0].options.length
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /answer seçenek indeksleri dışında/)
})
