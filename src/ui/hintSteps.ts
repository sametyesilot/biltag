import { blankOut } from './randomScenario.ts'
import type { ItemDef, TaskDef } from '../types/index.ts'

export interface Hint {
  label: string
  text: string
}

interface HintWord {
  en: string
  pos?: string
  tr: string
  example: string
  itemId?: string
  voa?: { line: string }
}

const POS_TR: Record<string, string> = { noun: 'isim', verb: 'fiil', adjective: 'sıfat', adverb: 'zarf' }
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Shop items without an example sentence in the vocabulary files. */
const ITEM_SENTENCES: Record<string, string> = {
  'gaming-chair': 'You sit on this ___ when you play on the computer.',
  'led-strip': 'This ___ lights up the wall in many colours.',
  'neon-sign': 'The bright ___ glows on the wall at night.',
  'paper-lantern': 'A round ___ gives the room a soft light.',
  'potted-fern': 'Water the green ___ in the corner twice a week.',
  'wall-clock': 'Look at the ___ to see what time it is.',
  'stained-glass-window': 'The sun shines through the colourful ___.',
  'classic-books': 'These ___ were written long ago, but people still read them.',
  'vintage-espresso-machine': 'The old ___ makes strong Italian coffee.',
  'olive-tree': 'This ___ grows small green fruit for oil.',
}

/** Every occurrence goes: a sentence may use the word twice. Compound names also match by one of their words. */
function blankAny(sentence: string, names: readonly string[]): string | null {
  const parts = names.flatMap((name) => name.split(/[\s-]+/)).filter((part) => part.length > 3)
  for (const list of [names, parts]) {
    const found = [...list]
      .sort((a, b) => b.length - a.length)
      .find((name) => name.length > 2 && sentence.toLowerCase().includes(name.toLowerCase()))
    if (found) return sentence.replace(new RegExp(found.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '___')
  }
  return null
}

/** Written hints from the vaguest to the most telling; none of them contains the answer. */
export function taskHints(task: TaskDef, words: readonly HintWord[], item?: ItemDef): Hint[] {
  if (task.type === 'objectName') {
    const names = [...task.answer, ...(item ? [item.nameEn] : [])].map((name) => name.replace(/^(an?|the|some) /i, ''))
    const known = words.filter((w) => w.itemId === task.itemId || names.some((name) => same(w.en, name)))
    const example = known.map((w) => blankAny(w.example, [w.en, ...names])).find(Boolean)
    const text = example ?? ITEM_SENTENCES[task.itemId]
    return text ? [{ label: 'Cümle içinde', text }] : []
  }
  if (task.type !== 'fillBlank') return []
  const hints: Hint[] = []
  if (task.sentenceTr) hints.push({ label: 'Türkçesi', text: task.sentenceTr })
  if (task.hint) hints.push({ label: 'Düşün', text: task.hint })
  if (hints.length) return hints

  const answer = task.answer[0]
  const entry = words.find((w) => same(w.en, answer))
  if (!entry) return []
  const kind = entry.pos && POS_TR[entry.pos]
  hints.push({ label: 'Anlamı', text: kind ? `${entry.tr} (${kind})` : entry.tr })
  const shown = task.sentence.replace(/ \(.*$/, '')
  const other = [entry.voa?.line, ...words.map((w) => w.example)]
    .map((line) => line && blankOut(answer, line) && blankAny(line, [answer]))
    .find((line) => line && line !== shown)
  if (other) hints.push({ label: 'Başka bir cümlede', text: other })
  return hints
}

/** How many presses open the whole answer letter by letter; long answers open faster. */
export function letterSteps(answer: string): number {
  const letters = answer.replace(/[^\p{L}\p{N}]/gu, '').length
  return Math.min(letters, 5)
}

/** One entry per character: the letter when it is open, `_` while hidden. Spaces and signs always show. */
export function openLetters(answer: string, step: number): string[] {
  const total = answer.replace(/[^\p{L}\p{N}]/gu, '').length
  let open = step <= 1 ? step : Math.ceil((total * step) / letterSteps(answer))
  return [...answer].map((char) => {
    if (!/[\p{L}\p{N}]/u.test(char)) return char
    open -= 1
    return open >= 0 ? char : '_'
  })
}
