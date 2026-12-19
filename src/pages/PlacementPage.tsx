import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/firebase'
import { savePlacementLevel, WELCOME_COINS } from '@/game/progress'
import { getPlacementQuestions } from '@/ui/contentLoader'
import { scorePlacement, shortTest } from '@/ui/placement'
import type { PlacementAnswer } from '@/ui/placement'
import type { UserLevel } from '@/types'
import { useAppStore } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'
import { chip, cta } from '@/ui/PageHeader'


const ABOUT: Record<UserLevel, string> = {
  A1: 'Tanışma, sipariş ve kısa günlük cümlelerle başlıyorsun.',
  A2: 'Günlük işleri İngilizce halledebiliyorsun. Yol sorma, randevu ve sohbet seni bekliyor.',
  B1: 'Kendini rahat anlatıyorsun. Sorun çözme ve uzun sohbetlerle devam ediyorsun.',
  B2: 'Ayrıntılı konuşabiliyorsun. Şikâyet, pazarlık ve fikir savunma görevleri sana göre.',
  C1: 'Karmaşık konuları akıcı ve rahat anlatıyorsun. Odalarda en zor (B2) hikâyelerle devam ediyorsun.',
  C2: 'İngilizceyi ince anlam farklarına kadar kullanıyorsun. Odalarda en zor (B2) hikâyelerle devam ediyorsun.',
}

/** First visit after sign-up, and again whenever the learner wants to retake the test. */
export function PlacementPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const state = useAppStore()
  const current = state.user.uid === user?.uid ? state.user.level : null
  const all = useMemo(() => getPlacementQuestions(), [])
  const [full, setFull] = useState(true)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, PlacementAnswer>>({})
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<{ level: UserLevel; saved: UserLevel; welcome: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const questions = useMemo(() => (full ? all : shortTest(all)), [all, full])
  const question = questions[index]

  async function save(level: UserLevel, then: (saved: UserLevel) => void) {
    setBusy(true)
    setError(null)
    try {
      then(await savePlacementLevel(level))
    } catch (e) {
      setError(`Seviyen kaydedilemedi: ${e instanceof Error ? e.message : 'bilinmeyen hata'}`)
    } finally {
      setBusy(false)
    }
  }

  function choose(answer: PlacementAnswer) {
    const next = { ...answers, [index]: answer }
    setAnswers(next)
    setTyped('')
    if (index + 1 < questions.length) return setIndex(index + 1)
    const level = scorePlacement(questions, next)
    const welcome = !current
    void save(level, (saved) => setResult({ level, saved, welcome }))
  }

  return (
    <div className="relative min-h-[100dvh] bg-day text-white">
      <FloatingNav />
      <main className="mx-auto flex min-h-[100dvh] max-w-[720px] flex-col justify-center px-5 pb-16 pt-28">
        {result ? (
          <section role="status">
            <h1 className="display text-[clamp(3rem,10vw,6rem)]">Seviyen {result.level}</h1>
            <p className="mt-5 max-w-[46ch] text-lg text-white/75">{ABOUT[result.level]}</p>
            {result.saved !== result.level && (
              <p className="mt-3 max-w-[46ch] text-gold">
                {result.level} henüz hesaplara kaydedilemiyor, profilinde şimdilik {result.saved} görünecek.
              </p>
            )}
            {result.welcome && <p className="mt-3 text-lg">Hoş geldin hediyen: {WELCOME_COINS} coin.</p>}
            <button type="button" onClick={() => navigate('/map', { state: { levelSaved: true } })} className={`${cta} mt-8`}>
              Odaları gör
            </button>
          </section>
        ) : question ? (
          <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-white/70">
                Seviye testi, soru {index + 1} / {questions.length}
              </p>
              <button
                type="button"
                className={chip(false)}
                onClick={() => {
                  setFull(!full)
                  setIndex(0)
                  setAnswers({})
                  setTyped('')
                }}
              >
                {full ? 'Kısa teste dön' : `${all.length} soruluk testi çöz`}
              </button>
            </div>
            <h1 lang="en" className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {'answers' in question
                ? question.question.split('___').map((part, i) => (
                    <span key={i}>
                      {i > 0 && (
                        <span className="mx-1 inline-block min-w-20 border-b-2 border-white/50 px-1 text-center">
                          {typed || '\u00a0'}
                        </span>
                      )}
                      {part}
                    </span>
                  ))
                : question.question}
            </h1>
            {'answers' in question ? (
              <form
                key={index}
                onSubmit={(e) => {
                  e.preventDefault()
                  if (typed.trim() && !busy) choose(typed)
                }}
              >
                <p className="mt-4 text-lg text-white/75">{question.tr}</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <input
                    autoFocus
                    lang="en"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    maxLength={30}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Eksik kelime"
                    placeholder="Eksik kelimeyi yaz"
                    className="min-h-14 min-w-0 flex-1 rounded-2xl border border-white/20 bg-white/10 px-5 text-lg placeholder:text-white/60"
                  />
                  <button type="submit" disabled={busy || !typed.trim()} className={`${cta} disabled:opacity-50`}>
                    {index + 1 < questions.length ? 'Sonraki' : 'Bitir'}
                  </button>
                </div>
                <button type="button" disabled={busy} onClick={() => choose('')} className={`${chip(false)} mt-4`}>
                  Bilmiyorum
                </button>
              </form>
            ) : (
              <div className="mt-8 grid gap-3">
                {question.options.map((option, i) => (
                  <button
                    key={option}
                    type="button"
                    lang="en"
                    disabled={busy}
                    onClick={() => choose(i)}
                    className="min-h-14 cursor-pointer rounded-2xl bg-white/10 px-5 py-3 text-start text-lg transition-colors hover:bg-white hover:text-[#14102a] disabled:opacity-50"
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              className="mt-8 min-h-11 cursor-pointer text-white/70 underline-offset-4 hover:text-white hover:underline"
              onClick={() => (current ? navigate(-1) : void save('A1', () => navigate('/map', { state: { levelSaved: true } })))}
            >
              {current ? `Vazgeç, ${current} kalsın` : 'Testi atla, A1 ile başla'}
            </button>
          </section>
        ) : null}
        {error && (
          <p role="alert" className="mt-5 text-rose-300">
            {error}
          </p>
        )}
      </main>
    </div>
  )
}
