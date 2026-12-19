import type { AreaId, Avatar } from './index.ts'
export type DuelMode = 'quick' | 'chat';
export type DuelStatus = 'invited'|'countdown'|'active'|'finished'|'declined'|'expired'|'forfeit';

export interface DuelRound {           // content/duels/<areaId>.json → rounds[]
  id: string; level: 'A1'|'A2'|'B1'|'B2';
  situation: { en: string; tr: string };
  npc: string;                  // karakterin repliği
  options: { text: string; quality: 0|1|2|3; feedback: string }[];   // 4 seçenek
  timeLimitSec: number;         // varsayılan 15
  phraseId?: string;            // area.phrases ile bağ (opsiyonel)
}
export interface RoleCard {            // content/duels/<areaId>.json → roleCards[]
  id: string; level: 'A1'|'A2'|'B1'|'B2'; durationSec: number; openingLine: string;
  roleA: { role: string; goal: string; targetPhrases: string[] };
  roleB: { role: string; goal: string; targetPhrases: string[] };
}
export interface DuelDef {             // content/duels/<areaId>.json
  areaId: AreaId;
  inviteLines: { en: string; tr: string }[];     // "Kapıyı çal" davet kalıpları
  acceptLines: { en: string; tr: string }[];
  declineLines: { en: string; tr: string }[];    // nazik ret kalıpları
  rounds: DuelRound[];          // en az 12
  roleCards: RoleCard[];        // en az 3
}
export interface DuelSession {         // RTDB duels/{duelId}
  id: string; areaId: AreaId; mode: DuelMode; status: DuelStatus;
  hostUid: string; guestUid: string; hostRoomId: string; guestRoomId?: string;
  roundIds: string[];           // host tohumla seçer, iki taraf aynı sırayı görür
  round: number;                // aktif tur
  answers: Record<string, Record<string, { choice: number; ms: number }>>;  // uid → roundId → cevap
  scores: Record<string, number>;
  winnerUid?: string | null;    // null = beraberlik
  createdAt: number; expiresAt: number;
  hostAreaId: AreaId;           // davet eden başka alandan gelmiş olabilir; areaId = davet edilenin alanı
  hostName: string; guestName: string;
  roundCount: number;
  roundStartedAt?: number;      // sunucu saati; countdown'da kabul anı
  results?: Record<string, { host: number; guest: number }>;  // her istemcinin kendi hesabı
  gone?: Record<string, number>;  // uid → bağlantının koptuğu an (sunucu saati)
}

export interface DuelInvite {          // RTDB duelInbox/{uid}/{duelId}
  id: string; from: string; name: string; areaId: AreaId; mode: DuelMode; expiresAt: number;
}
export interface DuelCandidate {       // RTDB areaPlayers/{uid}
  uid: string; areaId: AreaId; displayName: string; roomId: string; level?: import('./index.ts').UserLevel | null;
  status: 'idle'|'solving'|'duel'; dnd: boolean; invitable: boolean;
}
export interface DuelGuest {           // RTDB rooms/{areaId}/{roomId}/duelGuests/{uid}; davet eden misafir
  uid: string; duelId: string; displayName: string; avatar: Avatar;
}
export interface DuelLeaderboardEntry { displayName: string; rating: number; wins: number }

export interface UserDuelStats {
 rating:number; wins:number; losses:number; streak:number; dayKey:string; dayCount:number; pairCounts:Record<string,number>
}
