import { hasVoice } from './voicePlayer.ts'

/**
 * Rastgele görevlerin soruları Türkçe, içindeki tırnaklı bölüm İngilizcedir. Yalnızca İngilizce
 * bölüm okunur; okunacak İngilizce yoksa `null` döner ve dinle düğmesi gösterilmez.
 */
export function questionSpeech(question: string, generated: boolean): string | null {
  if (!generated) return question
  const quoted =
    question.match(/^"(.+)" kelimesinin Türkçesi/)?.[1] ?? question.match(/ — "(.+)"$/)?.[1]
  return quoted ?? null
}

/** Rastgele görevlerde seçenekler Türkçe de olabilir; kaydı olan metinler İngilizcedir. */
export function optionSpeech(option: string, generated: boolean): string | null {
  return !generated || hasVoice(option) ? option : null
}

/** Boşluklu cümle; sondaki Türkçe çeviri ya da ipucu okunmaz. */
export function blankSpeech(sentence: string): string {
  return sentence.replace(/ \([^()]*(\([^()]*\)[^()]*)*\)$/, '').replace('___', 'blank')
}
