import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/firebase'
import { savePlacementLevel, WELCOME_COINS } from '@/game/progress'
import { getPlacementQuestions, scorePlacement } from '@/ui/contentLoader'
import { useAppStore } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'
import { chip, cta } from '@/ui/PageHeader'

type Level = 'A1' | 'A2' | 'B1' | 'B2'
const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2']

const ABOUT: Record<Level, string> = {
  A1: 'Tanışma, sipariş ve kısa günlük cümlelerle başlıyorsun.',
  A2: 'Günlük işleri İngilizce halledebiliyorsun. Yol sorma, randevu ve sohbet seni bekliyor.',
  B1: 'Kendini rahat anlatıyorsun. Sorun çözme ve uzun sohbetlerle devam ediyorsun.',
  B2: 'Ayrıntılı konuşabiliyorsun. Şikâyet, pazarlık ve fikir savunma görevleri sana göre.',
}

/** First visit after sign-up, and again whenever the learner wants to retake the test. */
export function PlacementPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const state = useAppStore()
  const current = state.user.uid === user?.uid ? state.user.level : null
  const all = useMemo(() => getPlacementQuestions(), [])
  const [full, setFull] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<{ level: Level; welcome: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const questions = useMemo(
    () => (full ? all : LEVELS.flatMap((level) => all.find((q) => q.level === level) ?? [])),
    [all, full],
  )
  const question = questions[index]

  async function save(level: Level, then: () => void) {
    setBusy(true)
    setError(null)
    try {
      await savePlacementLevel(level)
      then()
    } catch (e) {
      setError(`Seviyen kaydedilemedi: ${e instanceof Error ? e.message : 'bilinmeyen hata'}`)
    } finally {
      setBusy(false)
    }
  }

  function choose(option: number) {
    const next = { ...answers, [index]: option }
    setAnswers(next)
    if (index + 1 < questions.length) return setIndex(index + 1)
    const level = scorePlacement(questions, next)
    const welcome = !current
    void save(level, () => setResult({ level, welcome }))
  }

  return (
    <div className="relative min-h-[100dvh] bg-day text-white">
      <FloatingNav />
      <main className="mx-auto flex min-h-[100dvh] max-w-[720px] flex-col justify-center px-5 pb-16 pt-28">
        {result ? (
          <section role="status">
            <h1 className="display text-[clamp(3rem,10vw,6rem)]">Seviyen {result.level}</h1>
            <p className="mt-5 max-w-[46ch] text-lg text-white/75">{ABOUT[result.level]}</p>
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
                }}
              >
                {full ? 'Kısa teste dön' : `${all.length} soruluk testi çöz`}
              </button>
            </div>
            <h1 lang="en" className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {question.question}
            </h1>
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
