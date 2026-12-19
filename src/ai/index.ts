export interface ModerationResult {
  ok: boolean
  reason: string
}

// Keep this list deliberately small and match whole words to avoid blocking
// harmless words that merely contain an offensive substring.
const BLOCKED_WORDS = new Set([
  'amk',
  'aq',
  'asshole',
  'bastard',
  'bitch',
  'fuck',
  'fucker',
  'orospu',
  'pezevenk',
  'pic',
  'shit',
  'siktir',
  'yarrak',
])

function normalizeForModeration(text: string): string {
  return text
    .normalize('NFKC')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ç/g, 'c')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
}

/** Phase 1 local chat filter. Gemini moderation can replace this in Phase 2. */
export function moderate(text: string): ModerationResult {
  const words = normalizeForModeration(text).match(/[\p{L}\p{N}]+/gu) ?? []
  const blockedWord = words.find((word) => BLOCKED_WORDS.has(word))

  if (blockedWord) {
    return { ok: false, reason: 'Mesaj uygunsuz dil içeriyor.' }
  }

  return { ok: true, reason: '' }
}
