import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { generateRandomScenario } from '../randomScenario.ts'
import { blankSpeech, optionSpeech, questionSpeech } from '../taskSpeech.ts'
import { hasVoice } from '../voicePlayer.ts'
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

test('içerikteki her metnin kaydı vardır', () => {
  const missing = (collectTexts() as { text: string }[]).filter((t) => !hasVoice(t.text))
  assert.deepEqual(missing.map((t) => t.text).slice(0, 5), [], `${missing.length} eksik: npm run voice`)
})

test('rastgele görevlerde okunan her şey kayıtlı sesten gelir', () => {
  const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../content/${path}`, import.meta.url), 'utf8'))
  const silent = new Set<string>()
  for (const id of ['room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'pizzeria', 'market', 'gym', 'pharmacy', 'car']) {
    const input = { areaDef: read(`areas/${id}.json`), levelWords: read(`vocabulary/${id}.json`).words, duelRounds: read(`duels/${id}.json`).rounds }
    for (let set = 0; set < 60; set += 1) {
      for (const task of generateRandomScenario({ ...input, speaking: true }).tasks) {
        const spoken: (string | null)[] = []
        if (task.type === 'choice') {
          spoken.push(questionSpeech(task.question, true), ...task.options.map((o) => optionSpeech(o, true)))
          if (/Türkçesi nedir/.test(task.question)) assert.ok(spoken[0], task.question)
        }
        if (task.type === 'listening') spoken.push(task.audioText)
        if (task.type === 'speaking') spoken.push(task.text)
        if (task.type === 'fillBlank') spoken.push(blankSpeech(task.sentence))
        if (task.type === 'objectName') spoken.push(input.areaDef.items.find((i: { id: string }) => i.id === task.itemId).nameEn)
        for (const text of spoken) if (text && !hasVoice(text)) silent.add(text)
      }
    }
  }
  assert.deepEqual([...silent].slice(0, 8), [])
})
