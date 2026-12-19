import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSpeakable, matchSpeech } from '../speechMatch.ts'

const missed = (sentence: string, ...guesses: string[]) =>
  matchSpeech(sentence, guesses).words.filter((w) => !w.ok).map((w) => w.text)

test('accepts another spelling of the same sounds', () => {
  for (const [sentence, heard] of [
    ["I'd like a small coffee, please.", 'i would like a small coffee please'],
    ["I can't find it.", 'I cannot find it'],
    ['Two tickets to the museum.', '2 tickets to the museum'],
    ['The bus leaves at twenty five.', 'the bus leaves at 25'],
    ['Is this for here?', 'is this 4 hear'],
    ['It’s my turn.', "it's my turn"],
  ])
    assert.deepEqual([missed(sentence, heard), matchSpeech(sentence, [heard]).passed], [[], true], heard)
})

test('marks the words that were not understood', () => {
  const result = matchSpeech('Can I have the bill, please?', ['can I have the pill please'])
  assert.deepEqual(result.words.filter((w) => !w.ok), [{ text: 'bill,', ok: false }])
  assert.equal(result.passed, true)
  assert.equal(matchSpeech('Can I have the bill, please?', ['can have pill please']).passed, false)
  assert.equal(matchSpeech('Where is it?', ['where is']).passed, false)
})

test('word order counts, and saying nothing or something else fails', () => {
  assert.equal(matchSpeech('The cat sees the dog.', ['dog the sees cat the']).passed, false)
  assert.equal(matchSpeech('The cat sees the dog.', []).passed, false)
  assert.equal(matchSpeech('The cat sees the dog.', ['good morning']).passed, false)
})

test('keeps the closest guess', () => {
  const result = matchSpeech('I need a receipt.', ['I need a recipe', 'I need a receipt'])
  assert.equal(result.heard, 'I need a receipt')
  assert.equal(result.passed, true)
})

test('only short plain sentences are asked', () => {
  assert.ok(isSpeakable("I'd like a small coffee, please."))
  for (const text of ['Hello there', 'It costs $5 in this shop', 'A / B or C please', 'one two three four five six seven eight nine ten'])
    assert.equal(isSpeakable(text), false, text)
})
