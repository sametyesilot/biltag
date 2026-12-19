import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { askCharacter, dialoguePrompt, findScenario } from '../../../server/dialogueApi.ts'
import { MAX_LEARNER_LINES, dialogueOf, hasContactDetails, openingTurns, parseDialogueReply, parseDialogueRequest } from '../dialogue.ts'
import type { DialogueTurn } from '../dialogue.ts'
import type { AreaDef } from '../../types/index.ts'

const areas = readdirSync(new URL('../../../content/areas/', import.meta.url))
  .filter((name) => name.endsWith('.json') && !name.startsWith('_'))
  .map((name) => JSON.parse(readFileSync(new URL(`../../../content/areas/${name}`, import.meta.url), 'utf8')) as AreaDef)

test('every story conversation can be held with the character', async () => {
  let count = 0
  for (const area of areas)
    for (const { id, tasks } of area.scenarios) {
      const task = dialogueOf({ tasks } as never)
      if (!task) continue
      count += 1
      const scenario = await findScenario({ areaId: area.id, scenarioId: id })
      assert.ok(scenario, `${area.id}/${id}`)
      assert.ok(task.successCriteria.length > 0 && openingTurns(task).length === 1, id)
      const turns: DialogueTurn[] = [...openingTurns(task), { role: 'user', text: 'Hello' }]
      assert.ok(parseDialogueRequest({ areaId: area.id, scenarioId: id, turns }), id)
      assert.match(dialoguePrompt(scenario), /0 = /)
    }
  assert.ok(count >= 50)
})

test('a request cannot name another file or bring a broken conversation', async () => {
  const turns = [{ role: 'npc', text: 'Hi!' }, { role: 'user', text: 'Hello' }]
  const ok = { areaId: 'cafe', scenarioId: 'x', turns }
  assert.ok(parseDialogueRequest(ok))
  for (const bad of [
    null,
    { ...ok, areaId: '../../package' },
    { ...ok, turns: [turns[1], turns[0]] },
    { ...ok, turns: [turns[0]] },
    { ...ok, turns: [turns[0], { role: 'user', text: 'a'.repeat(241) }] },
    { ...ok, turns: Array.from({ length: MAX_LEARNER_LINES + 1 }, () => turns).flat() },
  ])
    assert.equal(parseDialogueRequest(bad), null)
  assert.equal(await findScenario({ areaId: 'cafe', scenarioId: 'no-such' }), null)
  assert.equal(await findScenario({ areaId: 'nowhere', scenarioId: 'x' }), null)
})

test('contact details stay on the device, ordinary sentences do not get stuck', () => {
  for (const text of ['write to me: a.b@mail.com', 'call 0532 123 45 67', 'see www.site.com']) assert.ok(hasContactDetails(text), text)
  for (const text of ["I'm looking for a gate.", 'I am allergic to nuts.', 'My name is Ada.', 'It is 10:45, platform 12.']) assert.equal(hasContactDetails(text), false, text)
})

test('reads the answer of the model and refuses a broken one', async () => {
  const data = { accepted: true, reply: 'Sure!', better: '', whyTr: '', met: [2, 0, 0, 7] }
  assert.deepEqual(parseDialogueReply(data, 3)?.met, [0, 2])
  assert.equal(parseDialogueReply({ ...data, reply: ' ' }, 3), null)
  const scenario = await findScenario({ areaId: 'cafe', scenarioId: areas.find((a) => a.id === 'cafe')!.scenarios[0].id })
  const reply = (content: unknown) => (async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }))) as typeof fetch
  const turns: DialogueTurn[] = [{ role: 'npc', text: 'Hi!' }, { role: 'user', text: 'Hello' }]
  assert.equal((await askCharacter(scenario!, turns, 'k', 'm', reply(data))).answer.reply, 'Sure!')
  await assert.rejects(askCharacter(scenario!, turns, 'k', 'm', reply({ accepted: 1 })))
})
