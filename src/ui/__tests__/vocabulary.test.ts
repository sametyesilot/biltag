import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.join(process.cwd(), 'content/vocabulary')
const AREAS = ['room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'pizzeria', 'market', 'gym', 'pharmacy', 'car']

describe('Seviyeli kelime listesi', () => {
  for (const areaId of AREAS) {
    it(`${areaId}: her seviyede kelime, çeviri ve atıf var`, () => {
      const data = JSON.parse(fs.readFileSync(path.join(DIR, `${areaId}.json`), 'utf8'))
      assert.equal(data.areaId, areaId)
      for (const level of ['A1', 'A2', 'B1', 'B2']) {
        assert.ok(data.words.filter((w: { level: string }) => w.level === level).length >= (areaId === 'car' ? 7 : 12), level)
      }
      for (const level of ['C1', 'C2']) {
        assert.equal(data.words.filter((w: { level: string }) => w.level === level).length, 5, level)
      }
      assert.equal(new Set(data.words.map((w: { en: string }) => w.en)).size, data.words.length)
      assert.equal(new Set(data.words.map((w: { example: string }) => w.example)).size, data.words.length)
      for (const w of data.words) {
        assert.ok(w.en && w.tr && w.example && w.exampleTr, w.en)
        // The A1-B2 words of the car were written by us.
        if (areaId !== 'car' || w.level.startsWith('C')) assert.ok(w.tatoeba.en && w.tatoeba.enBy && w.tatoeba.trBy, w.en)
        if (w.voa) assert.match(w.voa.url, /^https:\/\/learningenglish\.voanews\.com\//)
      }
    })
  }
})
