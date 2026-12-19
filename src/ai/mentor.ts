import { LEVELS } from '../game/level.ts'
import type { AreaId, SkillType, UserLevel, UserStats } from '../types/index.ts'

/** Shared by the skills page and the server (server/mentorApi.ts). Holds no secrets. */
export const MIN_ATTEMPTS = 5
export const SKILLS: readonly SkillType[] = ['listening', 'vocabulary', 'dialogue', 'reading']
export const SKILL_TR: Record<SkillType, string> = {
  listening: 'Dinleme',
  vocabulary: 'Kelime',
  dialogue: 'Diyalog',
  reading: 'Okuma',
}
export const AREA_TR: Record<AreaId, string> = {
  room: 'Oda',
  kitchen: 'Mutfak',
  transit: 'Ulaşım',
  school: 'Okul',
  library: 'Kütüphane',
  cafe: 'Kafe',
  car: 'Araba',
  pizzeria: 'Pizzacı',
  market: 'Market',
  gym: 'Spor Salonu',
  pharmacy: 'Eczane',
}

/** Everything that leaves the device: no name, no e-mail, no account id. */
export interface MentorInput {
  level: UserLevel | null
  skills: Record<SkillType, { ok: number; total: number }>
  wrongWords: string[]
}

export interface MentorMessage {
  role: 'user' | 'assistant'
  text: string
  /** A room the answer sends the learner to. */
  areaId?: AreaId | null
}

export interface MentorAnswer {
  text: string
  areaId: AreaId | null
}

export const MAX_QUESTION = 400
const MAX_ANSWER = 3000
/** Older messages are not sent, which keeps the price of a long chat flat. */
export const MAX_HISTORY = 11

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1_000_000

/** English words only, so free text can never reach the model as an instruction. */
const isWord = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z][a-z' -]{0,29}$/i.test(value) && value.split(' ').length <= 3

export function mentorInput(stats: UserStats, level: MentorInput['level']): MentorInput {
  const skills = Object.fromEntries(
    SKILLS.map((skill) => [skill, { ok: stats.byType[skill].ok, total: stats.byType[skill].total }]),
  ) as MentorInput['skills']
  const wrongWords = [...stats.wrongWords]
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || b.lastAt - a.lastAt)
    .map((item) => item.word)
    .filter(isWord)
    .slice(0, 6)
  return { level, skills, wrongWords }
}

export function parseMentorInput(value: unknown): MentorInput | null {
  const data = value as Partial<MentorInput> | null
  if (!data || typeof data !== 'object' || !data.skills || !Array.isArray(data.wrongWords)) return null
  if (data.level !== null && !LEVELS.some((level) => level === data.level)) return null
  const skills = {} as MentorInput['skills']
  for (const skill of SKILLS) {
    const { ok, total } = data.skills[skill] ?? {}
    if (!isCount(ok) || !isCount(total) || ok > total) return null
    skills[skill] = { ok, total }
  }
  return { level: data.level ?? null, skills, wrongWords: data.wrongWords.filter(isWord).slice(0, 6) }
}

export function attemptsOf(input: MentorInput): number {
  return SKILLS.reduce((sum, skill) => sum + input.skills[skill].total, 0)
}

/** Lowest success rate; with equal rates the one with fewer attempts. */
export function weakestSkill(input: MentorInput): SkillType {
  const rate = ({ ok, total }: { ok: number; total: number }) => (total ? ok / total : 0)
  return [...SKILLS].sort(
    (a, b) => rate(input.skills[a]) - rate(input.skills[b]) || input.skills[a].total - input.skills[b].total,
  )[0]
}

/** The last part of a chat, starting and ending with a question from the learner. */
export function recentMessages(messages: readonly MentorMessage[]): MentorMessage[] {
  const recent = messages.slice(-MAX_HISTORY).map(({ role, text }) => ({ role, text }))
  return recent[0]?.role === 'assistant' ? recent.slice(1) : recent
}

export function parseMessages(value: unknown): MentorMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_HISTORY || value.length % 2 === 0) return null
  const messages: MentorMessage[] = []
  for (const [i, item] of (value as Partial<MentorMessage>[]).entries()) {
    const role = i % 2 === 0 ? 'user' : 'assistant'
    const text = typeof item?.text === 'string' ? item.text.trim() : ''
    if (item?.role !== role || !text || text.length > (role === 'user' ? MAX_QUESTION : MAX_ANSWER)) return null
    messages.push({ role, text })
  }
  return messages
}

export function parseAnswer(value: unknown): MentorAnswer | null {
  const data = value as { text?: unknown; areaId?: unknown } | null
  const text = typeof data?.text === 'string' ? data.text.trim() : ''
  if (!text || text.length > MAX_ANSWER) return null
  return { text, areaId: Object.hasOwn(AREA_TR, String(data?.areaId)) ? (data?.areaId as AreaId) : null }
}

const PLAIN: Record<SkillType, { tips: [string, string]; areaId: AreaId }> = {
  listening: {
    tips: ['Her cümleyi önce normal, sonra yavaş dinle.', 'Metni açmadan önce duyduğun iki kelimeyi yakalamaya çalış.'],
    areaId: 'transit',
  },
  vocabulary: {
    tips: ['Yanlış yaptığın kelimeyi kendi cümlende kullan.', 'Takılınca harfleri açmadan önce “Düşün” ipucunu oku.'],
    areaId: 'market',
  },
  dialogue: {
    tips: ['İsteğini “Can I…” ya da “I’d like…” ile başlat.', 'Cevabı seçmeden önce cümleyi yüksek sesle söyle.'],
    areaId: 'cafe',
  },
  reading: {
    tips: ['Şıkları okumadan önce soruya kendi cevabını ver.', 'Yanlıştan sonra açıklamayı oku, sonra yeniden dene.'],
    areaId: 'library',
  },
}

/** Shown when the model cannot be reached. */
export function plainAdvice(input: MentorInput): MentorAnswer {
  if (attemptsOf(input) < MIN_ATTEMPTS) {
    return { text: `Sonuçlarına göre tavsiye için önce en az ${MIN_ATTEMPTS} soru çöz.`, areaId: 'room' }
  }
  const focus = weakestSkill(input)
  const { ok, total } = input.skills[focus]
  const skill = SKILL_TR[focus].toLocaleLowerCase('tr')
  const { tips, areaId } = PLAIN[focus]
  const summary = total
    ? `En çok ${skill} görevlerinde zorlanıyorsun: ${total} denemenin ${ok} tanesi doğru.`
    : `Henüz hiç ${skill} görevi çözmedin.`
  return { text: `${summary} ${tips.join(' ')}`, areaId }
}
