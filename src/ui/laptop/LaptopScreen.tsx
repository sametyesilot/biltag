import { useEffect, useRef, useState } from 'react'
import type { AreaId } from '@/types'
import {
  SEGMENT_SECONDS, markWatched, searchVideos, watchedSegments, youtubeKey,
  type LaptopVideo, type Level,
} from './videoSource'

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let apiReady: Promise<any> | null = null
function loadYT(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiReady ??= new Promise((res) => {
    window.onYouTubeIframeAPIReady = () => res(window.YT)
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(s)
  })
  return apiReady
}

interface Props {
  areaId: AreaId
  level: Level
  onClose: () => void
  /** Bir dakikalık parça baştan sona izlenince çağrılır. */
  onSegmentDone: () => Promise<{ coin: number; areaToken: number } | undefined>
}

export function LaptopScreen({ areaId, level, onClose, onSegmentDone }: Props) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<'scene' | 'song'>('scene')
  const [videos, setVideos] = useState<LaptopVideo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState<{ v: LaptopVideo; seg: number } | null>(null)
  const [watched, setWatched] = useState(watchedSegments)

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 450)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => { clearTimeout(t); window.removeEventListener('keydown', esc) }
  }, [onClose])

  useEffect(() => {
    if (!youtubeKey()) { setError('Video kaynağı henüz bağlı değil.'); return }
    setVideos(null); setError(null)
    searchVideos(areaId, level, kind).then(setVideos, (e: Error) => setError(e.message))
  }, [areaId, level, kind])

  return (
    <div
      className="h-full w-full overflow-hidden bg-gradient-to-b from-[#101826] to-[#070b12] text-slate-100 transition-opacity duration-500"
      style={{ opacity: open ? 1 : 0 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
            {playing ? (
              <SegmentPlayer
                key={playing.v.id + playing.seg}
                video={playing.v}
                seg={playing.seg}
                onBack={() => setPlaying(null)}
                onDone={async () => {
                  markWatched(playing.v.id, playing.seg)
                  setWatched(watchedSegments())
                  return onSegmentDone()
                }}
              />
            ) : (
              <div className="flex h-full">
                <aside className="flex w-36 shrink-0 flex-col gap-1 border-r border-white/10 bg-white/[0.03] p-3">
                  <p className="mb-2 text-[15px] font-semibold tracking-tight">İzle<span className="text-sky-400">.</span></p>
                  {(['scene', 'song'] as const).map((k) => (
                    <button key={k} onClick={() => setKind(k)}
                      className={`rounded-lg px-2.5 py-2 text-left text-xs transition ${kind === k ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:bg-white/5'}`}>
                      {k === 'scene' ? '🎬 Sahneler' : '🎵 Şarkılar'}
                    </button>
                  ))}
                  <div className="mt-auto rounded-lg bg-white/5 p-2 text-[10px] leading-snug text-slate-400">
                    Seviyen <b className="text-slate-100">{level}</b><br />
                    Toplam izlediğin <b className="text-emerald-300">{watched.size}</b> dk
                  </div>
                  <button onClick={onClose} className="mt-1 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-400 hover:bg-white/5">Laptopu kapat</button>
                </aside>
                <section className="flex min-w-0 flex-1 flex-col p-3">
                  <p className="mb-2 text-[11px] text-slate-400">Bir dakikalık bir parça seç. Sonuna kadar izlersen ödülü alırsın, ileri saramazsın.</p>
                  {error && <p className="m-auto max-w-xs text-center text-sm text-amber-300">{error}</p>}
                  {!error && !videos && (
                    <div className="grid grid-cols-2 gap-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-lg bg-white/5" />)}</div>
                  )}
                  {videos?.length === 0 && <p className="m-auto text-sm text-slate-400">Bu seviyede video bulunamadı.</p>}
                  <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {videos?.map((v) => {
                      const segs = Math.min(5, Math.floor(v.seconds / SEGMENT_SECONDS))
                      const next = Array.from({ length: segs }, (_, i) => i).find((i) => !watched.has(v.id + ':' + i))
                      return (
                        <li key={v.id} className="flex gap-3 rounded-xl bg-white/[0.04] p-2 hover:bg-white/[0.07]">
                          <button disabled={next === undefined} onClick={() => next !== undefined && setPlaying({ v, seg: next })}
                            className="group relative w-32 shrink-0 overflow-hidden rounded-lg">
                            <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" className="aspect-video w-full object-cover transition group-hover:scale-105" />
                            <span className="absolute inset-0 m-auto flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-sm">{next === undefined ? '✓' : '▶'}</span>
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-xs font-medium leading-snug">{v.title}</p>
                            <p className="mt-0.5 truncate text-[10px] text-slate-500">{v.channel}</p>
                            <div className="mt-2 flex gap-1" aria-label="Dakikalar">
                              {Array.from({ length: segs }, (_, s) => {
                                const done = watched.has(v.id + ':' + s)
                                return (
                                  <button key={s} disabled={done} title={`${s + 1}. dakika`} onClick={() => setPlaying({ v, seg: s })}
                                    className={`h-1.5 flex-1 rounded-full transition ${done ? 'bg-emerald-400' : s === next ? 'bg-sky-400 hover:bg-sky-300' : 'bg-white/15 hover:bg-white/30'}`} />
                                )
                              })}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              </div>
            )}
    </div>
  )
}

function SegmentPlayer({ video, seg, onBack, onDone }: {
  video: LaptopVideo; seg: number; onBack: () => void
  onDone: () => Promise<{ coin: number; areaToken: number } | undefined>
}) {
  const host = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState(SEGMENT_SECONDS)
  const [state, setState] = useState<'play' | 'done' | 'error'>('play')
  const [reward, setReward] = useState<string>('')
  const start = seg * SEGMENT_SECONDS
  const end = start + SEGMENT_SECONDS
  // `onDone` oda her çizildiğinde yenilenir; oynatıcıyı baştan kurdurmasın, ödül de bir kez verilsin.
  const doneRef = useRef(onDone)
  useEffect(() => { doneRef.current = onDone })

  useEffect(() => {
    let player: any
    let timer = 0
    let last = start
    let watchedSec = 0
    let finished = false
    let gone = false
    loadYT().then((YT) => {
      if (gone || !host.current) return
      player = new YT.Player(host.current, {
        videoId: video.id,
        playerVars: { start, end, controls: 0, disablekb: 1, modestbranding: 1, rel: 0, cc_load_policy: 1, cc_lang_pref: 'en', playsinline: 1 },
        events: {
          onReady: () => player.playVideo(),
          onError: () => setState('error'),
        },
      })
      timer = window.setInterval(() => {
        if (!player?.getCurrentTime || finished) return
        const t = player.getCurrentTime()
        // İleri sarma: son konuma geri dön.
        if (t > last + 2.5) { player.seekTo(last, true); return }
        if (t > last && player.getPlayerState() === 1) watchedSec += t - last
        last = Math.max(start, t)
        setLeft(Math.max(0, Math.ceil(end - t)))
        if (t >= end - 0.6 || player.getPlayerState() === 0) {
          if (watchedSec >= SEGMENT_SECONDS - 6) {
            finished = true
            player.pauseVideo()
            setState('done')
            doneRef.current().then(
              (r) => setReward(r && r.coin > 0 ? `+${r.coin} coin, +${r.areaToken} alan puanı` : 'Bugünkü izleme ödülü doldu.'),
              () => setReward('Ödül kaydedilemedi.'),
            )
          } else { player.seekTo(last - 1, true) }
        }
      }, 500)
    })
    return () => { gone = true; clearInterval(timer); player?.destroy?.() }
  }, [video.id, start, end])

  return (
    <div className="relative h-full w-full bg-black">
      <div ref={host} className="h-full w-full" />
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/80 p-2 text-xs">
        <button onClick={onBack} className="rounded-full bg-white/15 px-3 py-1">Listeye dön</button>
        <span className="truncate">{video.title} · {seg + 1}. dakika</span>
        <span className="ml-auto tabular-nums">{state === 'play' ? `${left} sn` : ''}</span>
      </div>
      {state === 'done' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 text-center">
          <p className="text-lg font-semibold text-emerald-300">Görev tamamlandı</p>
          <p className="text-sm">{reward || 'Ödül kaydediliyor…'}</p>
          <button onClick={onBack} className="mt-2 rounded-full bg-sky-500 px-4 py-1.5 text-sm">Başka parça seç</button>
        </div>
      )}
      {state === 'error' && <p className="absolute inset-0 m-auto h-fit text-center text-sm text-amber-300">Bu video burada oynatılamıyor. Listeden başkasını seç.</p>}
    </div>
  )
}
