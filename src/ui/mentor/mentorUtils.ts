export interface MentorTipInput {
  areaName: string
  phrases: { en: string; tr: string; context: string }[]
  vocabulary: { en: string; tr: string; example: string }[]
  taskPrompt?: string
  tipIndex?: number
}

export interface MentorTip {
  hintTr: string
  phrase: { en: string; tr: string; context: string } | null
  vocab: { en: string; tr: string; example: string } | null
}

export function buildMentorTip(input: MentorTipInput): MentorTip {
  const idx = Math.max(0, input.tipIndex ?? 0)
  const phrase =
    input.phrases.length > 0 ? input.phrases[idx % input.phrases.length]! : null
  const vocab =
    input.vocabulary.length > 0
      ? input.vocabulary[idx % input.vocabulary.length]!
      : null

  const hintTr = input.taskPrompt
    ? `${input.areaName} görevinde takıldıysan anahtar kalıba odaklan: "${input.taskPrompt}"`
    : `${input.areaName} ortamında en sık kullanılan kalıp ve kelimeyi incele.`

  return { hintTr, phrase, vocab }
}
