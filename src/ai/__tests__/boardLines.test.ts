import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { UserLevel } from '../../types/index.ts'
import { hasVoice } from '../../ui/voicePlayer.ts'
import { boardReply, boardSystem } from '../board.ts'
import { QUESTIONS, REACTIONS, STARTS, speechParts } from '../boardLines.ts'

test("Mia'nın bütün hazır cümlelerinin kaydı vardır", () => {
  const lines = [...Object.values(STARTS).flat().map((s) => s.en), ...REACTIONS, ...Object.values(QUESTIONS).flat()]
  assert.deepEqual(lines.filter((line) => !hasVoice(line)), [])
})

test('sohbet modele sormadan, kayıtlı bir selamla başlar', async () => {
  for (const level of Object.keys(STARTS) as UserLevel[]) assert.ok(hasVoice((await boardReply(level, [])).en))
})

test('kayıtlı cümleler canlı üretilenlerden ayrılır', () => {
  const recorded = (text: string) => ['How nice!', 'Do you have a pet?', 'Sorry. Say it again?'].includes(text)
  const parts = (text: string) => speechParts(text, recorded).map((p) => (p.recorded ? '+' : '-') + p.text)
  assert.deepEqual(parts('How nice! Do you have a pet?'), ['+How nice!', '+Do you have a pet?'])
  assert.deepEqual(parts('You went home. It was late. Do you have a pet?'), ['-You went home. It was late.', '+Do you have a pet?'])
  assert.deepEqual(parts('How nice. It is late.'), ['+How nice!', '-It is late.'])
  assert.deepEqual(parts('How nice! Sorry. Say it again?'), ['+How nice!', '+Sorry. Say it again?'])
})

test('sorulmuş soru yeniden önerilmez', () => {
  assert.ok(boardSystem('A1').includes('Do you have a pet?'))
  assert.ok(!boardSystem('A1', [{ role: 'avatar', en: 'How nice! Do you have a pet?' }]).includes('Do you have a pet?'))
})
