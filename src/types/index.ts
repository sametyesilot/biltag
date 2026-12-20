export type AreaId = 'room'|'kitchen'|'transit'|'school'|'library'|'cafe'|'pizzeria'|'market'|'gym'|'pharmacy'|'car';
export type Rarity = 'common'|'rare'|'epic'|'legendary';

export interface AreaDef {            // content/areas/<id>.json
  id: AreaId; name: string; nameEn: string; timeOfDay: string;
  tokenName: string;            // alan puanının adı (ör. "Pizza Dilimi")
  baseModel: string;            // public/models/areas/<id>/base.glb (boş alan, ör. sadece masa)
  slots: { id: string; position: [number,number,number]; rotation?: [number,number,number]; accepts: string[]; replaces?: string }[];
  items: ItemDef[];
  vocabulary: { en: string; tr: string; example: string; itemId?: string }[];
  phrases: { en: string; tr: string; context: string }[];
  scenarios: ScenarioDef[];
}
export interface ItemDef {
  id: string; areaId: AreaId; nameEn: string; nameTr: string; category: string;
  model: string;                // public/models/items/<areaId>/<id>.glb
  rarity: Rarity; price: { coin: number; areaToken: number };
  power: number;                // Güç Skoru katkısı
  variantOf?: string; tier?: 1|2|3|4;
  effect?: { type: 'tokenBoost'|'extraTime'|'dailyHint'|'streakShield'; value: number };
  unlock?: { type: 'streak'|'areaComplete'; value: number };
}
export interface ScenarioDef {
  id: string; areaId: AreaId; level: 'A1'|'A2'|'B1'|'B2'; title: string;
  npc: { role: string; name: string; persona: string };   // Gemini diyalog karakteri
  goal: string;                                           // kullanıcının başarması gereken
  tasks: TaskDef[];
}
export type TaskDef =
  | { type: 'dialogue'; prompt: string; successCriteria: string[]; reward: Reward;
      script: { npc: string; choices: { text: string; correct: boolean; feedback: string }[] }[] }  // Faz 1: hazır dallı diyalog
  /** `word`: the English word a generated question asks about. */
  | { type: 'choice'; question: string; options: string[]; answer: number; explanation: string; word?: string; reward: Reward }
  | { type: 'objectName'; itemId: string; answer: string[]; reward: Reward }
  | { type: 'listening'; audioText: string; question: string; options: string[]; answer: number; word?: string; reward: Reward }
  /** `sentenceTr` and `hint` (Turkish) feed the step-by-step hints; `hint` must not contain the answer. */
  | { type: 'fillBlank'; sentence: string; sentenceTr?: string; hint?: string; answer: string[]; reward: Reward }
  /** Say the sentence aloud. Only generated tasks use it, and only where the browser can listen. */
  | { type: 'speaking'; text: string; textTr: string; reward: Reward };
export interface Reward { coin: number; areaToken: number }

export interface WardrobeItem {        // content/wardrobe.json → items[]
  id: string; slot: 'hair'|'top'|'bottom'|'shoes'|'accessory';
  nameEn: string; nameTr: string; rarity: Rarity; price: { coin: number };
  style: number;                // Stil Puanı (kıyaslamada görünür)
  default?: boolean;            // başlangıçta verilir
  unlock?: { type: 'streak'|'areaComplete'; value: number };
}
/** A learner's level; word lists have it too. Stories and duels stop at B2 (src/game/level.ts). */
export type UserLevel = 'A1'|'A2'|'B1'|'B2'|'C1'|'C2'

export interface PlacementChoice { level: UserLevel; question: string; options: string[]; answer: number }
/** The learner types the missing word; `question` has one `___`, `tr` is its meaning. */
export interface PlacementBlank { level: UserLevel; type: 'fillBlank'; question: string; tr: string; answers: string[] }
export type PlacementQuestion = PlacementChoice | PlacementBlank  // content/placement.json → questions[]

export interface Avatar {
  outfitIds: string[]
  hair: string
}

export interface UserProfile {
  comebackFrom?: import('firebase/firestore').Timestamp | null
  displayName: string
  level: UserLevel | null
  coin: number
  streak: number
  streakDay?: string            // serinin son günü (UTC, YYYY-AA-GG)
  earnDay?: string              // günlük coin sınırı sayacı
  earnToday?: number
  lastActiveAt: import('firebase/firestore').Timestamp
  avatar: Avatar
  wardrobe?: string[]           // satın alınan kıyafetler (varsayılanlar hariç)
}

export interface UserArea {
  dusty?: boolean
  lastVisitedAt?: import('firebase/firestore').Timestamp
  tokens: number
  power: number
  placed: Record<string, string>
  owned: string[]
  completedScenarios: string[]
}

export interface LeaderboardEntry {
  displayName: string
  power: number
  earned: number
  score: number
}

export interface RoomPlayer {
  level?: UserProfile['level']
  taskId?: string
  seat: 0 | 1 | 2 | 3 | 4
  displayName: string
  avatar: Avatar
  power: number
  placed: Record<string, string>
  status: 'idle' | 'solving' | 'duel'
  dnd?: boolean
  online: boolean
}

export interface ChatMessage { uid: string; text: string; ts: number }
export interface Reaction { from: string; to: string; emoji: string; ts: number }

export type SkillType = 'listening' | 'vocabulary' | 'dialogue' | 'reading'
export interface UserStats {
  byType: Record<SkillType, { ok: number; total: number }>
  wrongWords: { word: string; count: number; lastAt: number; nextReviewAt: number }[]
  lastActiveAt: number
}
export interface TaskResult {
  scenarioId?: string
  taskIndex?: number
  areaId: AreaId
  taskType: TaskDef['type'] | SkillType
  correct: boolean
  word?: string
  /** Coins a wrong answer costs. */
  penalty?: number
}

export type * from './duel.ts'
