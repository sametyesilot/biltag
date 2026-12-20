// Uygulamanın sesli okuduğu İngilizce metinleri öncelik sırasıyla toplar.
import { readFileSync, readdirSync } from 'node:fs'
import { QUESTIONS, REACTIONS, STARTS } from '../../src/ai/boardLines.ts'
import { blankOut } from '../../src/ui/randomScenario.ts'
import { voiceKey } from '../../src/ui/voiceKey.ts'

const content = new URL('../../content/', import.meta.url)

function load(folder) {
  const dir = new URL(`${folder}/`, content)
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json') && !name.startsWith('_'))
    .sort()
    .map((name) => JSON.parse(readFileSync(new URL(name, dir), 'utf8')))
}

/** C1-C2 kelimelerinin kaydı yok (kredi); okunduklarında tarayıcı sesi kullanılır. `advanced` onları da toplar. */
export function collectTexts({ advanced = false } = {}) {
  const areas = load('areas')
  const duels = load('duels')
  const vocabulary = load('vocabulary')
  const tasks = areas.flatMap((a) => a.scenarios.flatMap((s) => s.tasks))
  const words = vocabulary.flatMap((v) => v.words).filter((w) => advanced || !w.level.startsWith('C'))
  const script = tasks.flatMap((t) => t.script ?? [])

  // Kredi biterse en çok dinlenenler hazır olsun diye sıra önemlidir.
  const groups = {
    mia: [...Object.values(STARTS).flat().map((s) => s.en), ...REACTIONS, ...Object.values(QUESTIONS).flat()],
    'dinleme görevleri': tasks.map((t) => t.audioText),
    'eşya ve kelimeler': [
      ...areas.flatMap((a) => [...a.items, ...a.vocabulary]).map((x) => x.nameEn ?? x.en),
      ...words.map((w) => w.en),
    ],
    'kalıplar': areas.flatMap((a) => a.phrases.map((p) => p.en)),
    'örnek cümleler': [...words, ...areas.flatMap((a) => a.vocabulary)].map((w) => w.example),
    'karakter replikleri': [
      ...script.map((s) => s.npc),
      ...duels.flatMap((d) => [
        ...d.rounds.map((r) => r.npc),
        ...d.inviteLines.map((l) => l.en),
        ...d.roleCards.flatMap((c) => [
          c.openingLine,
          ...c.roleA.targetPhrases,
          ...c.roleB.targetPhrases,
        ]),
      ]),
      'Hello! Welcome to EduLife.',
    ],
    'sorular': tasks.flatMap((t) => [t.question, t.sentence?.replace('___', 'blank')]),
    'boşluk doldurma': [...words, ...areas.flatMap((a) => a.vocabulary)].map((w) =>
      blankOut(w.en.trim(), w.example?.trim() ?? '')?.replace('___', 'blank'),
    ),
    'cevap seçenekleri': [
      ...tasks.flatMap((t) => t.options ?? []),
      ...script.flatMap((s) => s.choices.map((c) => c.text)),
      ...duels.flatMap((d) => d.rounds.flatMap((r) => r.options.map((o) => o.text))),
    ],
  }

  const seen = new Map()
  for (const [group, texts] of Object.entries(groups)) {
    for (const raw of texts) {
      const text = raw?.trim()
      // İçeriğe karışmış Türkçe satırlar İngilizce sesle okunmasın.
      if (!text || /[çğışöüÇĞİŞÖÜ]/.test(text)) continue
      const key = voiceKey(text)
      if (!seen.has(key)) seen.set(key, { key, text, group })
    }
  }
  return [...seen.values()]
}
