import { lazy, Suspense, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Accessibility,
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckCircle2,
  Compass,
  Globe,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import { firebaseConfigured, loginAsGuest, loginWithGoogle, useAuth } from '@/firebase'
import { savePlacementLevel } from '@/game/progress'
import { getPlacementQuestions, scorePlacement } from '@/ui/contentLoader'
import { appActions, useAppStore } from '@/ui/appStore'
import { accessibilityActions } from '@/ui/accessibility'
import { useI18n } from '@/ui/i18n'
import { MoodCheckIn } from '@/ui/MoodCheckIn'
import { SettingsPanel } from '@/ui/SettingsPanel'
import { SubtitleBar } from '@/ui/SubtitleBar'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

const LazyAvatarPreview = lazy(() =>
  import('@/three/Avatar').then((m) => ({ default: m.AvatarPreview })),
)

type FlowStep = 'landing' | 'placement' | 'result'

const EASE_OUT = [0.16, 1, 0.3, 1] as const

// Giriş vitrini: uygulamadan alınmış, eşyaları yerleşik mekân görüntüleri
const STAGE_AREAS = [
  { id: 'pizzeria', label: 'Pizzacı' },
  { id: 'library', label: 'Kütüphane' },
  { id: 'room', label: 'Oda' },
  { id: 'cafe', label: 'Kafe' },
] as const

const LEVEL_DESCRIPTIONS: Record<'A1' | 'A2' | 'B1' | 'B2', string> = {
  A1: 'Temel günlük kalıplar, tanışma ve basit diyaloglarla hızlı başlangıç rotası hazırlandı.',
  A2: 'Günlük rutin, sipariş verme ve yol sorma senaryolarıyla akıcı pratik rotası hazırlandı.',
  B1: 'Doğal sohbet, problem çözme ve gerçekçi mekân diyaloglarıyla orta seviye rota hazırlandı.',
  B2: 'İleri kalıplar, nüanslı ifadeler ve hızlı rol yapma görevleriyle üst düzey rota hazırlandı.',
}

export function LoginPage() {
  const navigate = useNavigate()
  const { user } = useAppStore()
  const { user: firebaseUser } = useAuth()
  const { lang, t } = useI18n()
  const allQuestions = useMemo(() => getPlacementQuestions(), [])

  const [step, setStep] = useState<FlowStep>('landing')
  const [show3DAvatar, setShow3DAvatar] = useState(false)
  const [stageArea, setStageArea] = useState<(typeof STAGE_AREAS)[number]['id']>('pizzeria')
  const [nameInput, setNameInput] = useState(firebaseUser?.displayName || user.displayName)
  const [authBusy, setAuthBusy] = useState<'google' | 'guest' | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [expressMode, setExpressMode] = useState(true)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [assignedLevel, setAssignedLevel] = useState<'A1' | 'A2' | 'B1' | 'B2'>(
    user.level ?? 'A1',
  )

  // Express mode picks 1 question per level (4 total) for fast demo; full mode uses all 12
  const activeQuestions = useMemo(() => {
    if (!expressMode) return allQuestions
    const levels: ('A1' | 'A2' | 'B1' | 'B2')[] = ['A1', 'A2', 'B1', 'B2']
    return levels
      .map((lvl) => allQuestions.find((q) => q.level === lvl))
      .filter((q): q is (typeof allQuestions)[number] => Boolean(q))
  }, [allQuestions, expressMode])

  const currentQuestion = activeQuestions[questionIndex]

  async function handleStartAuth(mode: 'google' | 'guest') {
    setAuthError(null)
    setAuthBusy(mode)
    let resolvedName = nameInput
    try {
      if (firebaseConfigured) {
        const fbUser = mode === 'google' ? await loginWithGoogle() : await loginAsGuest()
        if (fbUser.displayName && !nameInput.trim()) {
          resolvedName = fbUser.displayName
        }
      }
      appActions.signIn(mode, resolvedName)
      if (user.level) {
        navigate('/map')
        return
      }
      setQuestionIndex(0)
      setAnswers({})
      setStep('placement')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Giriş sırasında bir hata oluştu.'
      setAuthError(msg)
    } finally {
      setAuthBusy(null)
    }
  }

  function handleSelectOption(optionIdx: number) {
    const nextAnswers = { ...answers, [questionIndex]: optionIdx }
    setAnswers(nextAnswers)

    if (questionIndex + 1 < activeQuestions.length) {
      setQuestionIndex((prev) => prev + 1)
    } else {
      const level = scorePlacement(activeQuestions, nextAnswers)
      setAssignedLevel(level)
      appActions.completePlacement(level)
      if (firebaseConfigured) {
        void savePlacementLevel(level).catch(() => {})
      }
      setStep('result')
    }
  }

  function handleSkipPlacement() {
    const fallback = user.level ?? 'A2'
    setAssignedLevel(fallback)
    appActions.completePlacement(fallback)
    if (firebaseConfigured) {
      void savePlacementLevel(fallback).catch(() => {})
    }
    navigate('/map')
  }

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#070a12] text-slate-50">
      {/* Ambient Radial Mesh (fixed, pointer-events-none) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div className="absolute -left-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-indigo-600/20 blur-[140px]" />
        <div className="absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-emerald-500/14 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[24rem] w-[24rem] rounded-full bg-amber-500/10 blur-[130px]" />
      </div>

      {/* Minimal Floating Top Pill */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-6 md:px-10 max-w-7xl mx-auto">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 backdrop-blur-xl">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold text-indigo-200 font-[var(--font-heading)]">
            BT
          </span>
          <span className="text-sm font-semibold tracking-tight font-[var(--font-heading)]">
            BilTAG
          </span>
          <span className="hidden sm:inline-block h-3.5 w-px bg-white/15" />
          <span className="hidden sm:inline text-xs text-slate-400">
            3D Çok Oyunculu İngilizce Dünyası
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => accessibilityActions.setPanelOpen(true)}
            aria-label={t('nav.settings')}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Accessibility className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-[var(--font-mono)] uppercase">{lang}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/map')}
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-200 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/10 active:scale-[0.98] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('login.mapPreview')}</span>
          </button>
        </div>
      </header>

      {/* Main Editorial Split Layout */}
      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 py-10 md:py-16 lg:grid-cols-12 lg:gap-14 md:px-10">
        {/* Left Column: Editorial Headline + Auth */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
          className="lg:col-span-7 flex flex-col gap-7"
        >
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/12 px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('login.eyebrow')}</span>
          </div>

          <h1 className="text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl font-[var(--font-heading)]">
            Gerçek hayatı sanala taşı,{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-sky-200 to-emerald-300 bg-clip-text text-transparent">
              İngilizceyi yaşayarak
            </span>{' '}
            öğren.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Oda setup&apos;ından pizzacıya, kütüphaneden kafeye 10 gerçek mekânın 3D sanal
            kopyasında İngilizce görevler çöz; kazandığın puanlarla kendi alanını ve avatarını
            geliştir, aynı odadaki 5 oyuncuyla anlık yarış.
          </p>

          {/* Double-Bezel Auth Shell */}
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-2 max-w-xl">
            <div className="rounded-[calc(2rem-0.5rem)] bg-[#101625] p-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="player-name"
                  className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400"
                >
                  Oyuncu Adın
                </label>
                <input
                  id="player-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Örn. Yunus"
                  maxLength={24}
                  className="w-full rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* Primary Button-in-Button CTA */}
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={() => void handleStartAuth('google')}
                  className="group flex flex-1 items-center justify-between gap-3 rounded-full bg-indigo-600 ps-6 pe-2 py-2 text-sm font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="h-4 w-4 text-indigo-200" strokeWidth={1.5} aria-hidden="true" />
                    <span>{authBusy === 'google' ? 'Bağlanıyor...' : t('login.google')}</span>
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                </button>

                {/* Secondary Guest CTA */}
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={() => void handleStartAuth('guest')}
                  className="flex items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.05] px-6 py-3 text-sm font-medium text-slate-100 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/10 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  <span>{authBusy === 'guest' ? 'Giriliyor...' : t('login.guest')}</span>
                </button>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-sm text-rose-200"
                >
                  {authError}
                </p>
              )}

              {user.level && (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs">
                  <span className="text-emerald-200">
                    Mevcut seviyen: <strong className="font-[var(--font-mono)]">{user.level}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionIndex(0)
                      setAnswers({})
                      setStep('placement')
                    }}
                    className="font-medium text-indigo-300 underline-offset-4 hover:underline cursor-pointer"
                  >
                    Seviye testini yenile
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* T-13 Emotional Support Mood Check-in */}
          <div className="max-w-xl">
            <MoodCheckIn />
          </div>

          {/* 3 Compact Feature Metrics */}
          <div className="grid grid-cols-3 gap-3 max-w-xl pt-2">
            {[
              { icon: Compass, value: '10 Mekân', label: 'Sabah → Akşam rota' },
              { icon: Users, value: '5 Kişilik Oda', label: 'Canlı yan yana 3D' },
              { icon: Zap, value: 'A1 → B2', label: 'Kişisel görev akışı' },
            ].map(({ icon: Icon, value, label }) => (
              <div
                key={value}
                className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3.5"
              >
                <Icon className="h-4 w-4 text-indigo-300 mb-2" strokeWidth={1.5} aria-hidden="true" />
                <p className="text-sm font-semibold text-white font-[var(--font-heading)]">
                  {value}
                </p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Right Column: Double-Bezel Interactive Stage (3D Avatar Preview OR Placement Quiz) */}
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE_OUT }}
          className="lg:col-span-5"
        >
          <div className="rounded-[2rem] border border-white/12 bg-white/[0.04] p-2">
            <div className="rounded-[calc(2rem-0.5rem)] bg-[#0f1626] p-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] min-h-[470px] flex flex-col justify-between">
              <AnimatePresence mode="wait">
                {step === 'landing' && (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="flex h-full flex-col gap-5"
                  >
                    <h2 className="text-lg font-semibold text-white">Kendi Alanın &amp; Karakterin</h2>

                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b101b]">
                      {show3DAvatar ? (
                        <Suspense
                          fallback={
                            <div className="flex h-72 w-full items-center justify-center text-sm text-slate-300 sm:h-80">
                              3D Avatar yükleniyor...
                            </div>
                          }
                        >
                          <LazyAvatarPreview avatar={user.avatar} status="idle" className="h-72 w-full sm:h-80" />
                        </Suspense>
                      ) : (
                        <div className="relative h-72 w-full sm:h-80">
                          <img
                            src={`/models/thumbs/areas/${stageArea}.webp`}
                            alt={STAGE_AREAS.find((a) => a.id === stageArea)?.label ?? ''}
                            width={640}
                            height={400}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setShow3DAvatar(true)}
                            className="absolute bottom-3 end-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[rgba(11,16,27,0.82)] px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-600"
                          >
                            <Box className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                            3D karakteri incele
                          </button>
                        </div>
                      )}
                      {show3DAvatar && (
                        <p className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl bg-[rgba(11,16,27,0.82)] px-3.5 py-2 text-center text-sm text-slate-200">
                          Sürükleyerek 360° incele
                        </p>
                      )}
                    </div>

                    <div role="group" aria-label="Mekân önizlemesi" className="grid grid-cols-4 gap-2">
                      {STAGE_AREAS.map((a) => {
                        const active = !show3DAvatar && stageArea === a.id
                        return (
                          <button
                            key={a.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setStageArea(a.id)
                              setShow3DAvatar(false)
                            }}
                            className={`cursor-pointer overflow-hidden rounded-xl border-2 text-xs font-medium transition-colors ${
                              active
                                ? 'border-indigo-400 text-white'
                                : 'border-transparent text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <img
                              src={`/models/thumbs/areas/${a.id}.webp`}
                              alt=""
                              width={640}
                              height={400}
                              className="h-14 w-full rounded-lg object-cover"
                            />
                            <span className="block truncate py-1">{a.label}</span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="flex items-center justify-between rounded-2xl gap-3 bg-white/[0.05] px-4 py-2 text-sm text-slate-200">
                      <span>Kısa testle A1–B2 seviyeni belirle</span>
                      <button
                        type="button"
                        onClick={() => {
                          appActions.signIn('guest', nameInput)
                          setQuestionIndex(0)
                          setAnswers({})
                          setStep('placement')
                        }}
                        className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap font-semibold text-indigo-200 hover:text-white"
                      >
                        Teste Başla
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 'placement' && currentQuestion && (
                  <motion.div
                    key={`q-${questionIndex}`}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className="flex h-full flex-col justify-between gap-6"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200 font-[var(--font-mono)]">
                          Soru {questionIndex + 1} / {activeQuestions.length} · {currentQuestion.level}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setExpressMode((prev) => !prev)
                            setQuestionIndex(0)
                            setAnswers({})
                          }}
                          className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          {expressMode ? '12 soruluk tam test' : '4 soruluk hızlı test'}
                        </button>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-transform duration-300 origin-left"
                          style={{
                            transform: `scaleX(${(questionIndex + 1) / activeQuestions.length})`,
                          }}
                        />
                      </div>

                      <h2 className="pt-2 text-xl font-semibold leading-snug text-white font-[var(--font-heading)]">
                        {currentQuestion.question}
                      </h2>

                      <div className="flex flex-col gap-3 pt-2">
                        {currentQuestion.options.map((opt, idx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelectOption(idx)}
                            className="group flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition-all duration-200 hover:border-indigo-400/60 hover:bg-indigo-500/15 active:scale-[0.99] cursor-pointer"
                          >
                            <span>{opt}</span>
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 text-xs font-[var(--font-mono)] text-slate-400 group-hover:border-indigo-300 group-hover:text-indigo-200">
                              {String.fromCharCode(65 + idx)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/8 pt-2 text-sm">
                      <button
                        type="button"
                        onClick={() => setStep('landing')}
                        className="min-h-11 text-slate-300 hover:text-slate-200 cursor-pointer"
                      >
                        ← Geri dön
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipPlacement}
                        className="min-h-11 text-slate-300 hover:text-indigo-300 cursor-pointer"
                      >
                        Testi atla (A2) →
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 'result' && (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                    className="flex h-full flex-col items-center justify-center gap-6 py-6 text-center"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                      <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-300">
                        Seviye Belirlendi
                      </p>
                      <h2 className="text-4xl font-bold text-white font-[var(--font-heading)]">
                        Seviyen: <span className="text-indigo-300">{assignedLevel}</span>
                      </h2>
                      <p className="max-w-sm text-sm leading-relaxed text-slate-300">
                        {LEVEL_DESCRIPTIONS[assignedLevel]}
                      </p>
                    </div>

                    <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold text-amber-200 font-[var(--font-mono)]">
                      Hoş Geldin Ödülü: +30 Coin
                    </span>

                    <button
                      type="button"
                      onClick={() => navigate('/map')}
                      className="group flex items-center gap-3 rounded-full bg-indigo-600 ps-7 pe-2 py-2 text-sm font-semibold text-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-indigo-500 active:scale-[0.98] cursor-pointer"
                    >
                      <span>Günün Rotasına Geç</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.section>
      </main>

      <OpenLicenseFooter />
      <SettingsPanel />
      <SubtitleBar />
    </div>
  )
}
