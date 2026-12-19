import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, emptyArea } from '../progress.ts'
const def = {
  id: 'room',
  items: [{ id: 'lamp', category: 'desk', power: 8, price: { coin: 5, areaToken: 1 } }],
  slots: [{ id: 'a', accepts: ['desk'] }],
  scenarios: [{ id: 's', tasks: [{ reward: { coin: 10, areaToken: 2 } }] }],
}
test('solve, buy, place, and reject duplicate purchase', () => {
  const state = { coin: 0, streak: 0, area: emptyArea() }
  const solved = advance(def, state, { type: 'solve', scenario: 's', index: 0 })
  assert.deepEqual(solved.area.completedScenarios, ['s'])
  assert.equal(state.coin, 0)
  const bought = advance(def, solved, { type: 'buy', item: 'lamp' })
  assert.equal(bought.coin, 5)
  assert.equal(bought.area.tokens, 1)
  assert.throws(() => advance(def, bought, { type: 'buy', item: 'lamp' }))
  assert.throws(() => advance(def, bought, { type: 'place', slot: 'b', item: 'lamp' }))
  assert.equal(advance(def, bought, { type: 'place', slot: 'a', item: 'lamp' }).area.power, 8)
})
