import { LEVELS } from '@/game/level'
import type { AreaId, UserLevel } from '@/types'

export type Level = UserLevel

export interface LaptopVideo {
  id: string
  title: string
  channel: string
  seconds: number
}

/**
 * Sahneler: mekâna özgü konuşma araması + başlıkta geçmesi gereken anahtar sözcükler.
 * Şarkılar: mekânın konusuna uyan, sözleri net, bilinen şarkılar; yalnızca "lyrics" videoları alınır.
 */
const TOPICS: Record<AreaId, { scene: string; keys: string[]; songs: string[] }> = {
  room: { scene: 'english conversation morning routine waking up', keys: ['morning', 'routine', 'daily', 'wake', 'bedroom'],
    songs: ['The Lazy Song Bruno Mars', 'Happy Pharrell Williams', 'Lovely Day Bill Withers', 'Here Comes the Sun Beatles'] },
  kitchen: { scene: 'english conversation cooking in the kitchen recipe', keys: ['cook', 'kitchen', 'recipe', 'food', 'breakfast', 'dinner'],
    songs: ['Sugar Maroon 5', 'Watermelon Sugar Harry Styles', 'Banana Pancakes Jack Johnson'] },
  transit: { scene: 'english conversation taking the bus train public transport', keys: ['bus', 'train', 'metro', 'subway', 'transport', 'ticket', 'station'],
    songs: ['Ticket to Ride Beatles', 'Leaving on a Jet Plane John Denver', 'Drive By Train', 'Ride Twenty One Pilots'] },
  school: { scene: 'english conversation at school classroom teacher students', keys: ['school', 'class', 'teacher', 'student'],
    songs: ['Wonderful World Sam Cooke', 'Count on Me Bruno Mars', 'Teach Your Children Crosby Stills Nash'] },
  library: { scene: 'english conversation at the library borrowing books', keys: ['library', 'book', 'librarian', 'read'],
    songs: ['Paperback Writer Beatles', 'Unwritten Natasha Bedingfield', 'Story of My Life One Direction'] },
  cafe: { scene: 'english conversation ordering coffee at a cafe', keys: ['coffee', 'cafe', 'café', 'barista', 'order'],
    songs: ["Tom's Diner Suzanne Vega", 'Coffee beabadoobee', 'Java Jive Ink Spots'] },
  pizzeria: { scene: 'english conversation ordering food at a restaurant pizza', keys: ['restaurant', 'pizza', 'order', 'waiter', 'menu', 'food'],
    songs: ["That's Amore Dean Martin", 'Mambo Italiano Dean Martin', 'Volare Dean Martin'] },
  market: { scene: 'english conversation shopping at the supermarket', keys: ['shop', 'supermarket', 'grocery', 'store', 'buy', 'market'],
    songs: ['Price Tag Jessie J', 'Money Money Money ABBA', 'Material Girl Madonna'] },
  gym: { scene: 'english conversation at the gym workout', keys: ['gym', 'workout', 'exercise', 'fitness', 'sport'],
    songs: ['Eye of the Tiger Survivor', 'Stronger Kelly Clarkson', 'Hall of Fame The Script', "Don't Stop Me Now Queen"] },
  car: { scene: 'english conversation asking for directions driving', keys: ['direction', 'driv', 'car', 'road', 'way'],
    songs: ['Life is a Highway Rascal Flatts', 'Drive My Car Beatles', 'Fast Car Tracy Chapman', 'On the Road Again Willie Nelson'] },
  pharmacy: { scene: 'english conversation at the pharmacy doctor medicine', keys: ['pharmac', 'doctor', 'medicine', 'sick', 'health', 'chemist'],
    songs: ['Heal the World Michael Jackson', 'Lean on Me Bill Withers', 'Fix You Coldplay'] },
}

/** Şarkılarda istenmeyenler: cover, karaoke, remix, saatlik döngü vb. */
const SONG_BAD = /karaoke|cover|remix|sped up|slowed|nightcore|reaction|1 hour|8d|instrumental|kids|live|español|espanol|legendado|chords|lesson|tabs|sub /i
/** Sahnelerde istenmeyenler: şarkı, kelime listesi, uzun ders derlemeleri. */
const SCENE_BAD = /song|lyrics|vocabulary|phrasal verbs|grammar|ielts|toefl|shorts|collocation|spanish|french|german|italian|portuguese|vietnamese|korean|japanese|chinese|turkish|arabic|hindi/i

const LEVEL_WORD: Record<Level, string> = {
  A1: 'for beginners',
  A2: 'easy elementary',
  B1: 'intermediate',
  B2: 'upper intermediate',
  C1: 'advanced',
  C2: 'advanced native speed',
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
  const t = TOPICS[area]
  // Şarkılarda YouTube'un "|" (veya) işleciyle tek aramada tüm listeyi ararız.
  const q = kind === 'song' ? t.songs.map((x) => `"${x}"`).join(' | ') + ' lyrics' : `${t.scene} ${LEVEL_WORD[level]}`
  const hit = cache.get(q) ?? JSON.parse(localStorage.getItem('yt3:' + q) ?? 'null')
  if (hit) return hit
  const p = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '20', q, key,
    videoEmbeddable: 'true', safeSearch: 'strict', relevanceLanguage: 'en',
    ...(kind === 'song'
      ? { videoCategoryId: '10' }
      : { videoCaption: 'closedCaption', videoDuration: 'medium', videoCategoryId: '27' }),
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
    .filter((v) => v.seconds >= SEGMENT_SECONDS && v.seconds <= 25 * 60)
    .filter((v) => {
      const title = v.title.toLowerCase()
      if (kind === 'song') return /lyric/.test(title) && !SONG_BAD.test(title)
      return fitsLevel(v.title, level) && !SCENE_BAD.test(title) && t.keys.some((k) => title.includes(k))
    })
  // Aynı şarkının birden çok lyrics videosundan yalnızca ilki kalsın.
  const seen = new Set<string>()
  const unique = kind === 'song'
    ? list.filter((v) => {
        const title = v.title.toLowerCase()
        const song = t.songs.find((x) => {
          const words = x.toLowerCase().split(' ').filter((w) => w.length >= 3)
          return words.filter((w) => title.includes(w)).length >= words.length - 1
        })
        if (!song || seen.has(song)) return false
        seen.add(song)
        return true
      })
    : list
  cache.set(q, unique)
  localStorage.setItem('yt3:' + q, JSON.stringify(unique))
  return unique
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
