import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { animate } from 'animejs'
import { completeRedirectLogin, firebaseConfigured, loginWithGoogle, useAuth } from '@/firebase'
import { LandingScene, RING_AREAS, type ScrollPhases } from './LandingScene'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Her yazının görünür olduğu aralık (story ilerlemesi): [giriş, çıkış]. Aralıklar çakışmaz.
const CAPTIONS: [string, number, number][] = [
  ['cap-0', -1, 0.05],
  ['cap-1', 0.08, 0.22],
  ['cap-2', 0.26, 0.33],
  ['cap-3', 0.37, 0.6],
  ['cap-4', 0.64, 0.73],
  ['cap-5', 0.77, 0.97],
]
const FADE = 0.022 // giriş ve çıkış aynı uzunlukta; aralıklar arasında en az bir FADE boşluk var
const BUY_AT = 0.82 // mağaza kartında "Satın al" → "Masanda" anı
// Çevrimiçi oda sahnesi yazıları (LandingScene ODA zamanlamasıyla uyumlu).
const ODA_CAPTIONS: [string, number, number][] = [
  ['oda-0', -1, 0.24],
  ['oda-1', 0.28, 0.44],
  ['oda-2', 0.47, 0.59],
  ['oda-3', 0.62, 0.73],
  ['oda-4', 0.76, 0.87],
  ['oda-5', 0.9, 2],
]
function updateOdaCaptions(p: number) {
  fadeCaptions(ODA_CAPTIONS, p)
  const power = document.getElementById('mert-power')
  if (power) power.textContent = String(Math.round(312 + 60 * Math.min(1, Math.max(0, (p - 0.32) / 0.08))))
  const rank = document.getElementById('my-rank')
  if (rank) rank.textContent = p >= 0.93 ? '3' : '4'
}
// Trafik sahnesi yazıları (LandingScene DRIVE zamanlamasıyla uyumlu).
const TRAFIK_CAPTIONS: [string, number, number][] = [
  ['trafik-0', -1, 0.22],
  ['trafik-1', 0.26, 0.52],
  ['trafik-2', 0.56, 0.8],
  ['trafik-3', 0.84, 2],
]
function fadeCaptions(list: [string, number, number][], p: number) {
  for (const [id, a, b] of list) {
    const el = document.getElementById(id)
    if (!el) continue
    const inT = a < 0 ? 1 : Math.min(1, Math.max(0, (p - a) / FADE))
    const outT = Math.min(1, Math.max(0, (p - b) / FADE))
    const v = inT * (1 - outT)
    el.style.opacity = String(v)
    el.style.transform = `translateY(${(1 - inT) * 40 - outT * 40}px)`
    el.style.visibility = v < 0.01 ? 'hidden' : 'visible'
    el.style.pointerEvents = v > 0.6 ? 'auto' : 'none'
  }
}
function updateCaptions(p: number) {
  for (const [id, a, b] of CAPTIONS) {
    const el = document.getElementById(id)
    if (!el) continue
    const inT = a < 0 ? 1 : Math.min(1, Math.max(0, (p - a) / FADE))
    const outT = Math.min(1, Math.max(0, (p - b) / FADE))
    const v = inT * (1 - outT)
    el.style.opacity = String(v)
    el.style.transform = `translateY(${(1 - inT) * 40 - outT * 40}px)`
    el.style.visibility = v < 0.01 ? 'hidden' : 'visible'
    // Sönmekte olan yazı tıklamaları yutmasın (ör. giriş butonunun üstünü kapatmasın).
    el.style.pointerEvents = v > 0.6 ? 'auto' : 'none'
  }
  const card = document.getElementById('shop-card')
  if (card) card.dataset.bought = p >= BUY_AT ? 'yes' : 'no'
}

// Günün saatleri ↔ gökyüzü rengi. Scroll ilerledikçe sayfa bir günü yaşar.
const SKY: [number, string, string][] = [
  [0, '#2a1a3e', '#ff8a4c'], // 07:30 gün doğumu
  [0.3, '#1b3a8f', '#4f8dff'], // öğlen
  [0.6, '#163c7a', '#2bb3a3'], // öğleden sonra
  [0.85, '#2b1259', '#c13dff'], // akşam
  [1, '#120a2e', '#ff4f8b'], // gece
]
const START_MIN = 7 * 60 + 30
const END_MIN = 20 * 60 + 30

// RING_AREAS sırasıyla aynı: mekân turu bu metinleri gösterir.
const ROUTE: Record<string, [string, string, string]> = {
  room: ['07:30', 'Oda', 'Kendini tanıt, sabah rutinini anlat, masanı kur.'],
  kitchen: ['08:00', 'Mutfak', 'Tarif oku, malzemeleri say: chop, boil, stir.'],
  transit: ['08:30', 'Durak', 'Yol sor, bilet al, gecikmeyi anlat.'],
  school: ['09:00', 'Okul', 'Derste soru sor, ödevini konuş, sunum yap.'],
  library: ['14:00', 'Kütüphane', 'Kart çıkar, kitap ödünç al, sınava hazırlan.'],
  cafe: ['16:00', 'Kafe', 'Kahveni sipariş et, arkadaşınla sohbet et.'],
  market: ['17:30', 'Market', 'Listeni tamamla, fiyat sor, kasada öde.'],
  gym: ['18:30', 'Spor salonu', 'Antrenörünle konuş, hedefini anlat.'],
  pizzeria: ['19:30', 'Pizzacı', 'Menüyü oku, sipariş ver, hesabı böl.'],
  pharmacy: ['20:30', 'Eczane', 'Şikâyetini anlat, ilaç etiketini oku.'],
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) + ((((pb >> s) & 255) - ((pa >> s) & 255)) * t))
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}
function skyAt(p: number) {
  let i = 0
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++
  const [p0, t0, b0] = SKY[i], [p1, t1, b1] = SKY[i + 1]
  const t = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)))
  return [mix(t0, t1, t), mix(b0, b1, t)]
}

export function LandingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const reduced = Boolean(useReducedMotion())
  const phases = useRef<ScrollPhases>({ story: 0, ring: 0, seats: 0, ringIndex: 0, drive: 0 })
  const lastInteract = useRef(0)
  const [ringIndex, setRingIndex] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const clock = useRef<HTMLSpanElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const needLogin = Boolean((location.state as { needLogin?: boolean } | null)?.needLogin)
  const signedIn = Boolean(user && !user.isAnonymous)

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress
          const [top, glow] = skyAt(p)
          root.current?.style.setProperty('--sky', top)
          root.current?.style.setProperty('--glow', glow)
          const m = Math.round(START_MIN + (END_MIN - START_MIN) * p)
          if (clock.current) {
            clock.current.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
          }
        },
      })

      // Her bölüm 3D sahnenin kendi aşamasını sürer.
      ScrollTrigger.create({ trigger: '#hikaye', start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: (s) => { phases.current.story = s.progress; updateCaptions(s.progress) } })
      // Mekân bölümü normal scroll ile geçilir; gezinti sağ/sol ile yapılır.
      ScrollTrigger.create({ trigger: '#rota', start: 'top bottom', end: 'bottom top', scrub: true,
        onUpdate: (s) => { phases.current.ring = s.progress } })
      ScrollTrigger.create({ trigger: '#oda', start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: (s) => { phases.current.seats = s.progress; updateOdaCaptions(s.progress) } })
      ScrollTrigger.create({ trigger: '#trafik', start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: (s) => { phases.current.drive = s.progress; fadeCaptions(TRAFIK_CAPTIONS, s.progress) } })

      if (reduced) return
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((node) => {
        gsap.from(node, { y: 48, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: node, start: 'top 82%' } })
      })
    },
    { scope: root, dependencies: [reduced] },
  )

  // Halka: sağ/sol oklar, yatay kaydırma, sürükleme ve klavye; dokunulmazsa kendiliğinden döner.
  const go = (dir: number) => {
    lastInteract.current = Date.now()
    setRingIndex((i) => (i + dir + RING_AREAS.length) % RING_AREAS.length)
  }
  useEffect(() => {
    // Halka sonsuz döner: hedef açı en kısa yoldan ilerlesin diye birikimli tutulur.
    const cur = phases.current.ringIndex
    const n = RING_AREAS.length
    const delta = ((((ringIndex - cur) % n) + n + n / 2) % n) - n / 2
    phases.current.ringIndex = cur + delta
  }, [ringIndex])
  useEffect(() => {
    const el = document.getElementById('rota')
    if (!el) return
    let wheelLock = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return
      e.preventDefault()
      if (Date.now() < wheelLock) return
      wheelLock = Date.now() + 450
      go(e.deltaX > 0 ? 1 : -1)
    }
    let startX: number | null = null
    const down = (e: PointerEvent) => { startX = e.clientX }
    const up = (e: PointerEvent) => {
      if (startX !== null && Math.abs(e.clientX - startX) > 50) go(e.clientX < startX ? 1 : -1)
      startX = null
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    const timer = window.setInterval(() => {
      const r = phases.current.ring
      if (reduced || r < 0.3 || r > 0.7 || Date.now() - lastInteract.current < 6000) return
      setRingIndex((i) => (i + 1) % RING_AREAS.length)
    }, 3200)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
      window.clearInterval(timer)
    }
  }, [reduced])

  // Yarış bölümündeki sayaçlar (anime.js).
  useEffect(() => {
    const nodes = root.current?.querySelectorAll<HTMLElement>('[data-count]') ?? []
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        const node = e.target as HTMLElement
        const target = Number(node.dataset.count)
        const obj = { v: 0 }
        animate(obj, { v: target, duration: reduced ? 0 : 1600, ease: 'outExpo', onUpdate: () => { node.textContent = String(Math.round(obj.v)) } })
        io.unobserve(node)
      })
    }, { threshold: 0.6 })
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [reduced])

  // Yönlendirmeli girişten dönüldüyse haritaya geç.
  useEffect(() => {
    completeRedirectLogin()
      .then((u) => { if (u) navigate('/map') })
      .catch(() => setError('Google ile giriş tamamlanamadı. Tekrar dene.'))
  }, [navigate])

  async function start() {
    if (signedIn) return navigate('/map')
    if (!firebaseConfigured) return setError('Giriş şu an kullanılamıyor: Firebase yapılandırması eksik.')
    setBusy(true)
    setError(null)
    try {
      await loginWithGoogle()
      navigate((location.state as { from?: string } | null)?.from ?? '/map')
    } catch (e) {
      const code = (e as { code?: string }).code
      setError(
        code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
          ? 'Giriş penceresi kapatıldı. Tekrar dene.'
          : code === 'auth/popup-blocked'
            ? 'Tarayıcın giriş penceresini engelledi. Bu site için açılır pencerelere izin verip tekrar dene.'
            : code === 'auth/unauthorized-domain'
              ? 'Bu adres Google girişine kayıtlı değil. Siteyi ana adresinden aç.'
              : `Google ile giriş yapılamadı (${code ?? 'bilinmeyen hata'}). Tekrar dene.`,
      )
    } finally {
      setBusy(false)
    }
  }

  const cta = (
    <button
      type="button"
      onClick={start}
      disabled={busy}
      className="inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-[15px] font-semibold text-[#14102a] shadow-[0_10px_40px_-10px_var(--glow)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-60"
    >
      <GoogleMark />
      {signedIn ? 'Başla' : busy ? 'Giriş yapılıyor…' : 'Google ile kaydol ya da giriş yap'}
    </button>
  )

  return (
    <div
      ref={root}
      className="relative text-white"
      style={{
        ['--sky' as string]: '#2a1a3e',
        ['--glow' as string]: '#ff8a4c',
        // Sade, koyu ve tek parça zemin: saat rengi sadece hafif bir ton olarak sızar (köşelerde renk lekesi yok).
        background: 'linear-gradient(180deg, #06060d 0%, color-mix(in oklab, var(--sky) 38%, #06060d) 100%)',
        backgroundAttachment: 'fixed',
        fontFamily: '"Geist Variable", system-ui, sans-serif',
      }}
    >
      <LandingScene phases={phases} reduced={reduced} />
      {/* Metnin okunması için sol tarafta yumuşak karartma */}
      <div aria-hidden className="pointer-events-none fixed inset-y-0 left-0 z-[5] w-[min(62vw,820px)] bg-gradient-to-r from-[#06060d]/75 via-[#06060d]/30 to-transparent" />

      {/* Sabit üst çubuk: marka + günün saati */}
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-14">
        <span className="text-lg font-semibold tracking-tight">EduLife</span>
        <span className="flex items-baseline gap-2 tabular-nums" aria-live="off">
          <span ref={clock} className="text-2xl font-semibold tracking-tight">07:30</span>
          <span className="text-sm text-white/60">bugün</span>
        </span>
      </header>

      <main className="relative z-10">
        {/* 07:30 — Hero */}
        {/* Sinematik hikâye: tek sabit katman, yazılar sırayla geçer (üst üste binmez) */}
        <div id="hikaye" className="relative h-[1100dvh]">
          <div className="sticky top-0 h-[100dvh] overflow-hidden px-6 md:px-14">
            <Caption id="cap-0" className="top-[24vh]">
              <h1 className="max-w-[11ch] text-[clamp(2.8rem,6.2vw,6rem)] font-bold leading-[0.95] tracking-[-0.045em]">İngilizceyi yaşayarak öğren.</h1>
              <p className="mt-6 max-w-[34ch] text-lg text-white/75">Sabahtan akşama bir günü sanal olarak yaşarsın: odanda, okulda, kafede, pizzacıda. Her yerde gerçek hayattaki gibi İngilizce konuşursun.</p>
              {needLogin && <p className="mt-6 text-sm text-white/80" role="status">Haritayı açmak için Google hesabınla giriş yap.</p>}
              <div className="mt-8">{cta}</div>
            </Caption>
            <Caption id="cap-1" className="top-[36vh]">
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Her doğru cevapla odan dolar.</h2>
              <p className="mt-5 max-w-[30ch] text-lg text-white/75">Boş bir odayla başlarsın. Görevleri çözdükçe puan kazanır; masanı, monitörünü, lambanı kendin seçersin.</p>
            </Caption>
            <Caption id="cap-2" className="top-[40vh]">
              <h2 className="text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Bu senin karakterin.</h2>
              <p className="mt-5 max-w-[28ch] text-lg text-white/75">Avatarını oluştur, kıyafetini seç, masana otur. Artık başlamaya hazırsın.</p>
            </Caption>
            <Caption id="cap-3" className="top-[14vh]">
              <h2 className="max-w-[13ch] text-[clamp(2rem,4vw,3.6rem)] font-bold leading-[0.98] tracking-[-0.035em]">Ezberleme, konuş.</h2>
              <p className="mt-4 max-w-[28ch] text-base text-white/75">Ev arkadaşın Emma geldi. Ona İngilizce cevap ver: doğru seçersen sohbet sürer, yanlışsa nedenini hemen öğrenirsin.</p>
            </Caption>
            <Caption id="cap-4" className="top-[14vh]">
              <h2 className="max-w-[13ch] text-[clamp(2rem,4vw,3.6rem)] font-bold leading-[0.98] tracking-[-0.035em]">Doğru cevap, gerçek ödül.</h2>
              <p className="mt-4 max-w-[28ch] text-base text-white/75">Her görev sana coin ve o mekâna özel jeton kazandırır.</p>
            </Caption>
            <Caption id="cap-5" className="top-[14vh]">
              <h2 className="max-w-[13ch] text-[clamp(2rem,4vw,3.6rem)] font-bold leading-[0.98] tracking-[-0.035em]">Puanını harca, odanı büyüt.</h2>
              <p className="mt-4 max-w-[30ch] text-base text-white/75">Mağazadan yeni eşyalar al. Her eşya aynı zamanda öğrendiğin yeni bir İngilizce kelime.</p>
              <div id="shop-card" data-bought="no" className="group absolute left-[calc(100vw-300px-7rem)] top-[10vh] w-[300px] rounded-[28px] border border-white/15 bg-[#120d2a]/85 p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] backdrop-blur-xl max-md:static max-md:mt-8">
                <div className="grid aspect-[4/3] place-items-center rounded-[20px] bg-gradient-to-br from-fuchsia-500/30 to-indigo-500/20">
                  <img src="/models/thumbs/room/ultrawide-curved-monitor.png" alt="" className="h-[75%] object-contain drop-shadow-2xl" />
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">ultrawide curved monitor</div>
                    <div className="text-sm text-white/60">ultra geniş kavisli monitör · Efsanevi</div>
                  </div>
                  <div className="text-right text-sm tabular-nums text-amber-300">340 coin</div>
                </div>
                <div className="mt-4 rounded-full bg-white py-2.5 text-center text-sm font-semibold text-[#14102a] transition-all duration-500 group-data-[bought=yes]:bg-emerald-400 group-data-[bought=yes]:text-white">
                  <span className="group-data-[bought=yes]:hidden">Satın al</span>
                  <span className="hidden group-data-[bought=yes]:inline">Masanda ✓</span>
                </div>
              </div>
            </Caption>
          </div>
        </div>

        {/* Mekân turu: scroll 3D halkayı çevirir, öndeki mekân anlatılır */}
        <section id="rota" className="relative h-[220dvh] touch-pan-y select-none" onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }}>
          <div className="sticky top-0 flex h-[100dvh] flex-col justify-between px-6 pb-14 pt-28 md:px-14">
            <h2 data-reveal className="max-w-[12ch] text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em]">Bir günde on farklı yer.</h2>
            <div className="flex items-end justify-between gap-8">
              <motion.div key={RING_AREAS[ringIndex]} initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="max-w-[34ch]" aria-live="polite">
                <div className="text-sm tabular-nums text-white/65">{ROUTE[RING_AREAS[ringIndex]][0]}</div>
                <div className="mt-1 text-[clamp(2rem,4vw,3.5rem)] font-semibold tracking-tight">{ROUTE[RING_AREAS[ringIndex]][1]}</div>
                <p className="mt-2 text-lg text-white/75">{ROUTE[RING_AREAS[ringIndex]][2]}</p>
              </motion.div>
              <div className="flex flex-col items-end gap-4">
                <div className="flex gap-3">
                  <button type="button" onClick={() => go(-1)} aria-label="Önceki mekân" className="grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-white/10 text-xl backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">‹</button>
                  <button type="button" onClick={() => go(1)} aria-label="Sonraki mekân" className="grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-white/10 text-xl backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">›</button>
                </div>
                <ol className="hidden gap-2 md:flex" aria-label="Mekânlar">
                  {RING_AREAS.map((id, i) => (
                    <li key={id}>
                      <button type="button" onClick={() => { lastInteract.current = Date.now(); setRingIndex(i) }} aria-label={ROUTE[id][1]} aria-current={i === ringIndex} className={`block h-1.5 rounded-full transition-all duration-500 ${i === ringIndex ? 'w-8 bg-white' : 'w-1.5 bg-white/35 hover:bg-white/70'}`} />
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-white/55">Sağa-sola kaydırarak gez</p>
              </div>
            </div>
          </div>
        </section>

        {/* 18:00 — 5 kişilik oda (kamera geri çekilir) */}
        <section id="oda" className="relative h-[900dvh]">
          <div className="sticky top-0 h-[100dvh] overflow-hidden px-6 md:px-14">
            <Caption id="oda-0" className="top-[16vh]" hidden>
              <div className="flex items-center gap-2 text-sm text-white/80">
                <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70 motion-reduce:hidden" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" /></span>
                Çevrimiçi · odada 5 kişi
              </div>
              <h2 className="mt-4 max-w-[12ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Yalnız değilsin.</h2>
              <p className="mt-4 max-w-[30ch] text-lg text-white/75">Aynı odada 4 oyuncu daha var. Kim çalışıyor, kim ne aldı, anında görürsün.</p>
            </Caption>
            <Caption id="oda-1" className="top-[16vh]" hidden>
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Mert yeni bir eşya aldı.</h2>
              <p className="mt-5 max-w-[28ch] text-lg text-white/75">Neon tabela! Odasının Güç Skoru yükseldi: <span id="mert-power" className="font-semibold tabular-nums text-white">312</span></p>
            </Caption>
            <Caption id="oda-2" className="top-[16vh]" hidden>
              <h2 className="max-w-[12ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Arkadaşlarına tepki ver.</h2>
              <p className="mt-5 max-w-[28ch] text-lg text-white/75">Emoji gönder, İngilizce mesaj yaz. Sohbet etmek de pratik yapmaktır.</p>
            </Caption>
            <Caption id="oda-3" className="top-[16vh]" hidden>
              <h2 className="max-w-[12ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Zeynep seni düelloya çağırdı.</h2>
              <p className="mt-5 max-w-[28ch] text-lg text-white/75">Bir mekân seçilir, ikiniz aynı soruları aynı anda cevaplarsınız.</p>
            </Caption>
            <Caption id="oda-4" className="top-[16vh]" hidden>
              <h2 className="max-w-[12ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Aynı masa, aynı sorular.</h2>
              <p className="mt-5 max-w-[26ch] text-lg text-white/75">Pizzacıda karşılıklı oturuyorsunuz. Doğru ve hızlı cevap veren kazanır.</p>
            </Caption>
            <Caption id="oda-5" className="top-[16vh]" hidden>
              <h2 className="max-w-[12ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Kazandın, sıralamada yükseldin.</h2>
              <div className="mt-6 flex w-[260px] items-center gap-4 rounded-[24px] border border-white/15 bg-[#120d2a]/85 p-4 backdrop-blur-xl">
                <span className="text-4xl font-bold tabular-nums">#<span id="my-rank">4</span></span>
                <span className="text-sm text-white/70">Oda / Setup sıralaması<br /><span className="text-emerald-300">+1 sıra · +40 coin</span></span>
              </div>
            </Caption>
          </div>
        </section>

        {/* Trafik sahnesi: yolda da İngilizce, arabada düello */}
        <section id="trafik" className="relative h-[800dvh]">
          <div className="sticky top-0 h-[100dvh] overflow-hidden px-6 md:px-14">
            <Caption id="trafik-0" className="top-[16vh]" hidden>
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Şehirde de İngilizce.</h2>
              <p className="mt-5 max-w-[30ch] text-lg text-white/75">Arabanla trafiğe çık. Yol tarifi, tabelalar, trafik kelimeleri: hepsi yolda öğrenilir.</p>
            </Caption>
            <Caption id="trafik-1" className="top-[16vh]" hidden>
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Biri arabana biniyor.</h2>
              <p className="mt-5 max-w-[30ch] text-lg text-white/75">Biri arabana binince düello başlar. Yolculuk boyunca sırayla soru sorarsınız.</p>
            </Caption>
            <Caption id="trafik-2" className="top-[16vh]" hidden>
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Yolda düello.</h2>
              <p className="mt-5 max-w-[30ch] text-lg text-white/75">Doğru cevap veren puanı alır. Hedefe varana kadar en çok puanı toplayan kazanır.</p>
            </Caption>
            <Caption id="trafik-3" className="top-[16vh]" hidden>
              <h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.035em]">Her yolculuk bir ders.</h2>
              <p className="mt-5 max-w-[30ch] text-lg text-white/75">Kazandığın puanlarla arabanı da yükseltebilirsin.</p>
            </Caption>
          </div>
        </section>

        {/* 20:30 — Yarış + kayıt */}
        <section className="relative flex min-h-[100dvh] flex-col justify-end px-6 pb-16 md:px-14">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#06060d]/90 via-[#06060d]/55 to-transparent" />
          <div className="relative">
            <h2 className="max-w-[16ch] text-[clamp(2.6rem,6vw,5.5rem)] font-bold leading-[0.94] tracking-[-0.045em]">Gününü İngilizce yaşamaya bugün başla.</h2>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              {cta}
              {error && <p className="text-sm text-white" role="alert">{error}</p>}
            </div>
            <dl className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/15 pt-8">
              <Stat n={10} label="gerçek mekân" />
              <Stat n={223} label="toplanabilir eşya" />
              <Stat n={150} label="gerçek hayat görevi" />
            </dl>
            <p className="mt-8 text-sm text-white/50">Ücretsiz. Kayıt ve giriş sadece Google hesabıyla.</p>
          </div>
        </section>
      </main>
    </div>
  )
}

function Caption({ id, className, children, hidden }: { id: string; className: string; children: React.ReactNode; hidden?: boolean }) {
  const shown = id === 'cap-0' && !hidden
  return (
    <div id={id} className={`absolute left-6 md:left-14 ${className}`} style={{ opacity: shown ? 1 : 0, visibility: shown ? 'visible' : 'hidden', willChange: 'opacity, transform' }}>
      {children}
    </div>
  )
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="text-[clamp(2rem,5vw,3.5rem)] font-bold tabular-nums tracking-tight"><span data-count={n}>0</span></dd>
      <dd className="text-sm text-white/65">{label}</dd>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
