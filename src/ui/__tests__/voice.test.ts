import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { voiceKey } from '../voiceKey.ts'
// @ts-expect-error: araç betikleri tip bildirimi taşımaz
import { collectTexts } from '../../../scripts/voice/collect.mjs'
// @ts-expect-error: araç betikleri tip bildirimi taşımaz
import { spokenForm } from '../../../scripts/voice/spoken.mjs'

test('aynı metnin yazım farkları aynı ses dosyasına gider', () => {
  assert.equal(voiceKey("It’s  here. "), voiceKey("it's here."))
  assert.notEqual(voiceKey('coffee'), voiceKey('coffee cup'))
})

test('toplanan metinlerin dosya adları çakışmaz ve Türkçe metin içermez', () => {
  const texts = collectTexts() as { key: string; text: string }[]
  assert.ok(texts.length > 2000)
  assert.equal(new Set(texts.map((t) => t.key)).size, texts.length)
  assert.ok(texts.every((t) => !/[çğışöü]/i.test(t.text.replace(/I/g, 'i'))))
})

test('sayı, saat ve para okunacak biçime çevrilir', () => {
  assert.equal(spokenForm("That's $24.50."), "That's twenty-four dollars and fifty cents.")
  assert.equal(spokenForm('At 6 am'), 'At six a.m.')
  assert.equal(spokenForm('It leaves at 10:45 or 2:00.'), "It leaves at ten forty-five or two o'clock.")
  assert.equal(spokenForm('on the 12th'), 'on the 12th')
})

test('listedeki her sesin dosyası vardır', () => {
  const root = new URL('../../../', import.meta.url)
  const clips = JSON.parse(readFileSync(new URL('src/ui/voiceClips.json', root), 'utf8')) as string[]
  for (const key of clips) assert.ok(existsSync(new URL(`public/audio/voice/${key}.mp3`, root)), key)
})
