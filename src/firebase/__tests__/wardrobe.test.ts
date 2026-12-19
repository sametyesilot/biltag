import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { WardrobeItem } from '../../types/index.ts'
import { wear } from '../wardrobe.ts'

const catalog: WardrobeItem[] = JSON.parse(readFileSync(new URL('../../../content/wardrobe.json', import.meta.url), 'utf8')).items
const item = (id: string) => catalog.find((entry) => entry.id === id)!

test('wearing an item replaces only its own slot', () => {
  const before = { hair: 'hair-short', outfitIds: ['top-tshirt', 'bottom-jeans'] }
  assert.deepEqual(wear(before, item('top-hoodie'), catalog), { hair: 'hair-short', outfitIds: ['bottom-jeans', 'top-hoodie'] })
  assert.deepEqual(wear(before, item('hair-curly'), catalog), { hair: 'hair-curly', outfitIds: before.outfitIds })
  assert.deepEqual(before.outfitIds, ['top-tshirt', 'bottom-jeans'])
})
