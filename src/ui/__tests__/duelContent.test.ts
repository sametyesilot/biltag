import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import type { DuelDef } from '../../types/index.ts'

const dir = new URL('../../../content/duels/', import.meta.url)

test('duel answers are English and the situation is shown in Turkish', () => {
  for (const name of readdirSync(dir).filter((file) => file.endsWith('.json') && !file.startsWith('_'))) {
    const duel: DuelDef = JSON.parse(readFileSync(new URL(name, dir), 'utf8'))
    for (const round of duel.rounds) {
      assert.notEqual(round.situation.tr, round.situation.en, round.id)
      for (const option of round.options) assert.doesNotMatch(option.text, /[çğışöüÇĞİŞÖÜ]/, `${round.id}: ${option.text}`)
    }
  }
})
