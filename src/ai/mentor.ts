import type { AreaId, SkillType, UserStats } from '../types/index.ts'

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
  pizzeria: 'Pizzacı',
  market: 'Market',
  gym: 'Spor Salonu',
  pharmacy: 'Eczane',
}

/** Everything that leaves the device: no name, no e-mail, no account id. */
export interface MentorInput {
  level: 'A1' | 'A2' | 'B1' | 'B2' | null
  skills: Record<SkillType, { ok: number; total: number }>
  wrongWords: string[]
}

export interface MentorAdvice {
  summary: string
  focus: SkillType
  tips: string[]
  areaId: AreaId
  areaReason: string
}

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
  if (data.level !== null && !['A1', 'A2', 'B1', 'B2'].includes(String(data.level))) return null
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

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() && value.length <= max ? value.trim() : null

export function parseAdvice(value: unknown): MentorAdvice | null {
  const data = value as Partial<MentorAdvice> | null
  if (!data || typeof data !== 'object') return null
  const summary = text(data.summary, 500)
  const areaReason = text(data.areaReason, 300)
  const tips = Array.isArray(data.tips) ? data.tips.map((tip) => text(tip, 300)).filter((tip) => tip !== null) : []
  if (!summary || !areaReason || tips.length < 2) return null
  if (!SKILLS.includes(data.focus as SkillType) || !Object.hasOwn(AREA_TR, String(data.areaId))) return null
  return { summary, focus: data.focus as SkillType, tips: tips.slice(0, 3), areaId: data.areaId as AreaId, areaReason }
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
export function plainAdvice(input: MentorInput): MentorAdvice {
  const focus = weakestSkill(input)
  const { ok, total } = input.skills[focus]
  return {
    summary: total
      ? `En çok ${SKILL_TR[focus].toLocaleLowerCase('tr')} görevlerinde zorlanıyorsun: ${total} denemenin ${ok} tanesi doğru.`
      : `Henüz hiç ${SKILL_TR[focus].toLocaleLowerCase('tr')} görevi çözmedin.`,
    focus,
    ...PLAIN[focus],
    areaReason: `${AREA_TR[PLAIN[focus].areaId]} bu beceriyi çalışmak için iyi bir yer.`,
  }
}
