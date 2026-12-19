import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { animate } from 'animejs'
import { firebaseConfigured, loginWithGoogle, useAuth } from '@/firebase'
import { LandingScene } from './LandingScene'

gsap.registerPlugin(ScrollTrigger, useGSAP)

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

const ROUTE = [
  ['07:30', 'Oda'], ['08:00', 'Mutfak'], ['08:30', 'Durak'], ['09:00', 'Okul'],
  ['14:00', 'Kütüphane'], ['16:00', 'Kafe'], ['17:30', 'Market'], ['18:30', 'Spor salonu'],
  ['19:30', 'Pizzacı'], ['20:30', 'Eczane'],
] as const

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
  const progress = useRef(0)
  const root = useRef<HTMLDivElement>(null)
  const clock = useRef<HTMLSpanElement>(null)
  const track = useRef<HTMLDivElement>(null)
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
          progress.current = p
          const [top, glow] = skyAt(p)
          root.current?.style.setProperty('--sky', top)
          root.current?.style.setProperty('--glow', glow)
          const m = Math.round(START_MIN + (END_MIN - START_MIN) * p)
          if (clock.current) {
            clock.current.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
          }
        },
      })

      if (reduced) return
      // Günün rotası: dikey scroll yatay yolculuğa dönüşür.
      const el = track.current
      if (el) {
        gsap.to(el, {
          x: () => -(el.scrollWidth - window.innerWidth + 64),
          ease: 'none',
          scrollTrigger: { trigger: '#rota', start: 'top top', end: () => `+=${el.scrollWidth}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
        })
      }
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((node) => {
        gsap.from(node, { y: 48, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: node, start: 'top 82%' } })
      })
    },
    { scope: root, dependencies: [reduced] },
  )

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
      setError(code === 'auth/popup-closed-by-user' ? 'Giriş penceresi kapatıldı. Tekrar dene.' : 'Google ile giriş yapılamadı. Bağlantını kontrol edip tekrar dene.')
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
      {signedIn ? 'Haritaya git' : busy ? 'Giriş yapılıyor…' : 'Google ile giriş yap'}
    </button>
  )

  return (
    <div
      ref={root}
      className="relative text-white"
      style={{
        ['--sky' as string]: '#2a1a3e',
        ['--glow' as string]: '#ff8a4c',
        background: 'radial-gradient(120% 80% at 70% 110%, color-mix(in oklab, var(--glow) 55%, transparent), transparent 60%), linear-gradient(180deg, #07071a 0%, var(--sky) 100%)',
        backgroundAttachment: 'fixed',
        fontFamily: '"Geist Variable", system-ui, sans-serif',
      }}
    >
      <LandingScene progress={progress} reduced={reduced} />

      {/* Sabit üst çubuk: marka + günün saati */}
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-10">
        <span className="text-lg font-semibold tracking-tight">BilTAG</span>
        <span className="flex items-baseline gap-2 tabular-nums" aria-live="off">
          <span ref={clock} className="text-2xl font-semibold tracking-tight">07:30</span>
          <span className="text-sm text-white/60">bugün</span>
        </span>
      </header>

      <main className="relative z-10">
        {/* 07:30 — Hero */}
        <section className="flex min-h-[100dvh] items-end px-6 pb-24 md:px-10 md:pb-32">
          <div className="max-w-[15ch]">
            <motion.h1
              initial={reduced ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="text-[clamp(3rem,9vw,8.5rem)] font-bold leading-[0.92] tracking-[-0.045em]"
            >
              Odan boş. Gün yeni başladı.
            </motion.h1>
            <motion.p
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 1 }}
              className="mt-6 max-w-[38ch] text-lg text-white/75"
            >
              İngilizceyi ezberleme, bir günün içinde yaşa. Her doğru cümle odana bir şey getirir.
            </motion.p>
            {needLogin && <p className="mt-6 text-sm text-white/80" role="status">Haritayı açmak için Google hesabınla giriş yap.</p>}
            <div className="mt-8">{cta}</div>
          </div>
        </section>

        {/* 08:00 — Eşyalar iner (3D scroll ile) */}
        <section className="flex min-h-[160dvh] items-center px-6 md:px-10">
          <div data-reveal className="ml-auto max-w-[30ch] md:mr-[6vw]">
            <h2 className="text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em]">Her doğru cevap, masana bir eşya.</h2>
            <p className="mt-5 text-lg text-white/75">Monitör, lamba, bitki… Puanını mağazada harca, alanını kendin kur. Aldığın her eşyanın İngilizcesi artık senin.</p>
          </div>
        </section>

        {/* 09:00 — Gerçek diyalog */}
        <section className="flex min-h-[140dvh] items-center px-6 md:px-10">
          <div className="w-full max-w-md">
            <h2 data-reveal className="text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em]">Ezber yok. Konuşma var.</h2>
            <div className="mt-8 space-y-3" aria-label="Örnek diyalog">
              <Bubble who="Emma, yeni ev arkadaşın" side="left">Hi! I'm Emma. What's your name?</Bubble>
              <Choice wrong>Name is good.</Choice>
              <Choice>Hi Emma, I'm Deniz. Nice to meet you!</Choice>
              <Bubble side="note">Mükemmel: isim + "Nice to meet you". +25 coin</Bubble>
            </div>
          </div>
        </section>

        {/* 12:00 — Günün rotası (yatay) */}
        <section id="rota" className="flex min-h-[100dvh] flex-col justify-center overflow-hidden">
          <h2 className="px-6 text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em] md:px-10">Bir günde on yer.</h2>
          <p className="mt-4 max-w-[46ch] px-6 text-lg text-white/75 md:px-10">Kahvaltıda tarif oku, otobüste yol sor, pizzacıda sipariş ver. Her yerin kendi kelimeleri, kendi eşyaları.</p>
          <div ref={track} className="mt-12 flex w-max gap-5 px-6 md:px-10">
            {ROUTE.map(([time, name]) => (
              <div key={name} className="w-[min(72vw,300px)] shrink-0 rounded-[28px] border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md">
                <div className="text-sm tabular-nums text-white/60">{time}</div>
                <div className="mt-16 text-3xl font-semibold tracking-tight">{name}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 18:00 — 5 kişilik oda (kamera geri çekilir) */}
        <section className="flex min-h-[180dvh] items-start px-6 pt-[30vh] md:px-10">
          <div data-reveal className="max-w-[28ch]">
            <h2 className="text-[clamp(2.2rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em]">Aynı odada beş kişi.</h2>
            <p className="mt-5 text-lg text-white/75">Komşu masalara bak, kıyasla, sohbet et. Kimin setup'ı daha güçlü, herkes anlık görür.</p>
          </div>
        </section>

        {/* 20:30 — Yarış + giriş */}
        <section className="flex min-h-[100dvh] flex-col justify-end px-6 pb-20 md:px-10">
          <dl className="grid max-w-3xl grid-cols-3 gap-6">
            <Stat n={10} label="gerçek mekân" />
            <Stat n={223} label="toplanabilir eşya" />
            <Stat n={150} label="gerçek hayat görevi" />
          </dl>
          <h2 className="mt-16 max-w-[16ch] text-[clamp(2.6rem,7vw,6.5rem)] font-bold leading-[0.92] tracking-[-0.045em]">Yarın sabah odan dolu olsun.</h2>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            {cta}
            {error && <p className="text-sm text-white" role="alert">{error}</p>}
          </div>
          <p className="mt-10 text-sm text-white/50">Ücretsiz. Sadece Google hesabınla giriş yapılır.</p>
        </section>
      </main>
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

function Bubble({ children, who, side }: { children: React.ReactNode; who?: string; side: 'left' | 'note' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={side === 'note' ? 'text-sm text-white/80' : 'w-fit max-w-[32ch] rounded-3xl rounded-bl-md bg-white px-5 py-3 text-[#14102a]'}
    >
      {who && <div className="mb-1 text-xs font-medium text-[#14102a]/55">{who}</div>}
      {children}
    </motion.div>
  )
}

function Choice({ children, wrong }: { children: React.ReactNode; wrong?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      whileInView={{ opacity: wrong ? 0.45 : 1, x: 0, scale: wrong ? 0.98 : 1 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ duration: 0.6, delay: wrong ? 0.1 : 0.45 }}
      className={`ml-auto w-fit max-w-[34ch] rounded-3xl rounded-br-md px-5 py-3 ${wrong ? 'border border-white/25 line-through decoration-white/50' : 'bg-[var(--glow)] font-medium text-white'}`}
    >
      {children}
    </motion.div>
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
