/** Compares what the speech recogniser heard with the sentence the learner had to say. */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bcannot\b/g, 'can not'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'ll\b/g, ' will'],
  [/'ve\b/g, ' have'],
  [/'d\b/g, ' would'],
  [/'s\b/g, ' is'],
]

/** Words that sound the same: the recogniser picks one spelling, the learner said both. */
const SAME_SOUND: Record<string, string> = {
  two: 'to', too: 'to', four: 'for', their: 'there', hear: 'here', by: 'buy', write: 'right',
  meat: 'meet', know: 'no', ate: 'eight', our: 'hour', wait: 'weight', flour: 'flower', okay: 'ok',
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function numberWords(digits: string): string {
  const n = Number(digits)
  if (n < 20) return ONES[n]
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${n % 10 ? ONES[n % 10] : ''}`
  return digits
}

function soundWords(text: string): string[] {
  let clean = text.normalize('NFKC').toLowerCase().replace(/[’‘`]/g, "'")
  for (const [from, to] of CONTRACTIONS) clean = clean.replace(from, to)
  return clean
    .replace(/\d+/g, numberWords)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (Object.hasOwn(SAME_SOUND, word) ? SAME_SOUND[word] : word))
}

/** Which words of `said` appear in `heard` in the same order (longest common subsequence). */
function inOrder(said: string[], heard: string[]): boolean[] {
  const best = Array.from({ length: said.length + 1 }, () => Array.from({ length: heard.length + 1 }, () => 0))
  for (let i = said.length - 1; i >= 0; i -= 1)
    for (let j = heard.length - 1; j >= 0; j -= 1)
      best[i][j] = said[i] === heard[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1])
  const found = said.map(() => false)
  for (let i = 0, j = 0; i < said.length && j < heard.length; ) {
    if (said[i] === heard[j]) {
      found[i] = true
      i += 1
      j += 1
    } else if (best[i + 1][j] >= best[i][j + 1]) i += 1
    else j += 1
  }
  return found
}

export interface SpeechMatch {
  /** The sentence as written, word by word. */
  words: { text: string; ok: boolean }[]
  heard: string
  passed: boolean
}

/** One word in five may be missed; recognisers are not perfect. Sentences under five words must be complete. */
export const PASS_RATE = 0.8

/** Takes the recogniser's guesses and keeps the one closest to the sentence. */
export function matchSpeech(sentence: string, guesses: readonly string[]): SpeechMatch {
  const tokens = sentence.trim().split(/\s+/)
  const parts = tokens.map(soundWords)
  const said = parts.flat()
  let best: SpeechMatch | null = null
  let bestCount = -1
  for (const heard of guesses.length ? guesses : ['']) {
    const found = inOrder(said, soundWords(heard))
    const count = found.filter(Boolean).length
    if (count <= bestCount) continue
    bestCount = count
    let at = 0
    const words = tokens.map((text, i) => {
      const slice = found.slice(at, at + parts[i].length)
      at += parts[i].length
      return { text, ok: slice.every(Boolean) }
    })
    best = { words, heard: heard.trim(), passed: said.length > 0 && count / said.length >= PASS_RATE }
  }
  return best!
}

/** Short whole sentences without signs the learner could not read aloud. */
export function isSpeakable(text: string): boolean {
  const count = text.trim().split(/\s+/).length
  return count >= 3 && count <= 9 && /^[A-Za-z][A-Za-z\s'’,.!?-]*$/.test(text.trim())
}
