import type { AreaId } from '@/types'

export type Level = 'A1' | 'A2' | 'B1' | 'B2'

export interface LaptopVideo {
  id: string
  title: string
  channel: string
  seconds: number
}

/** Her alan için sahne ve şarkı arama sözcükleri. */
const TOPICS: Record<AreaId, { scene: string; song: string }> = {
  room: { scene: 'daily routine morning english conversation', song: 'daily routine song english' },
  kitchen: { scene: 'cooking in the kitchen english conversation', song: 'food song english' },
  transit: { scene: 'taking the bus english conversation', song: 'transportation song english' },
  school: { scene: 'at school classroom english conversation', song: 'school song english' },
  library: { scene: 'at the library english conversation', song: 'reading books song english' },
  cafe: { scene: 'ordering coffee at a cafe english conversation', song: 'coffee shop song english lyrics' },
  pizzeria: { scene: 'ordering pizza restaurant english conversation', song: 'pizza song english' },
  market: { scene: 'shopping at the supermarket english conversation', song: 'shopping song english' },
  gym: { scene: 'at the gym english conversation', song: 'exercise song english' },
  car: { scene: 'driving a car asking for directions english conversation', song: 'road trip song english lyrics' },
  pharmacy: { scene: 'at the pharmacy english conversation', song: 'health song english' },
}

const LEVEL_WORD: Record<Level, string> = {
  A1: 'for beginners',
  A2: 'easy elementary',
  B1: 'intermediate',
  B2: 'upper intermediate',
}

export const SEGMENT_SECONDS = 60

export function youtubeKey(): string | undefined {
  const key = import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined
  return key && key.length > 20 ? key : undefined
}

function isoSeconds(iso: string): number {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso)
  return m ? (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + +(m[3] ?? 0) : 0
}

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
/** Başlıkta başka bir seviye yazan ya da seviyeye uymayan videoları eler (ör. B2 için "C1 Level"). */
export function fitsLevel(title: string, level: Level): boolean {
  const t = title.toUpperCase()
  const named = LEVELS.filter((l) => new RegExp(`\\b${l}\\b`).test(t))
  if (named.length && !named.includes(level)) return false
  const rank = LEVELS.indexOf(level)
  if (/ADVANCED|PROFICIEN|NATIVE SPEED/.test(t) && rank < 3) return false
  if (/ADVANCED|PROFICIEN/.test(t) && rank === 3 && !/UPPER/.test(t)) return false
  if (/BEGINNER|ABSOLUTE|KIDS|CHILDREN/.test(t) && rank >= 2) return false
  return true
}

const cache = new Map<string, LaptopVideo[]>()

/** YouTube Data API: gömülebilir, güvenli, altyazılı videolar. Her istek 100 + 1 kota birimi. */
export async function searchVideos(area: AreaId, level: Level, kind: 'scene' | 'song'): Promise<LaptopVideo[]> {
  const key = youtubeKey()
  if (!key) throw new Error('YouTube anahtarı yok')
  const q = `${TOPICS[area][kind]} ${LEVEL_WORD[level]}`
  const hit = cache.get(q) ?? JSON.parse(sessionStorage.getItem('yt2:' + q) ?? 'null')
  if (hit) return hit
  const p = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '20', q, key,
    videoEmbeddable: 'true', safeSearch: 'strict', videoCaption: 'closedCaption',
    relevanceLanguage: 'en', videoDuration: 'medium',
  })
  const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + p)
  if (!r.ok) throw new Error('YouTube araması başarısız (' + r.status + ')')
  const items: { id: { videoId: string } }[] = (await r.json()).items ?? []
  const ids = items.map((i) => i.id.videoId).join(',')
  const d = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${ids}&key=${key}`)
  if (!d.ok) throw new Error('YouTube ayrıntıları alınamadı (' + d.status + ')')
  type V = { id: string; snippet: { title: string; channelTitle: string }; contentDetails: { duration: string }; status: { embeddable: boolean } }
  const list = ((await d.json()).items as V[])
    .filter((v) => v.status.embeddable)
    .map((v) => ({ id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, seconds: isoSeconds(v.contentDetails.duration) }))
    .filter((v) => v.seconds >= SEGMENT_SECONDS && fitsLevel(v.title, level))
  cache.set(q, list)
  sessionStorage.setItem('yt2:' + q, JSON.stringify(list))
  return list
}

const DONE_KEY = 'edulife:watched'
export function watchedSegments(): Set<string> {
  return new Set(JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]'))
}
export function markWatched(id: string, seg: number) {
  const s = watchedSegments()
  s.add(id + ':' + seg)
  localStorage.setItem(DONE_KEY, JSON.stringify([...s]))
}
