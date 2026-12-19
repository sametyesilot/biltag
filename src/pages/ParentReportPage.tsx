import { DayBackdrop } from '@/ui/DayBackdrop'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { CheckCircle2, GraduationCap } from 'lucide-react'
import { firebaseConfigured } from '@/firebase'
import { getParentReport } from '@/teacher'
import { getStoredParentReports } from './TeacherPage'
import type { ParentReportSummary } from './TeacherPage'

const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const
const LIVE_TOKEN_REGEX = /^[a-f0-9]{32}$/

export function ParentReportPage() {
  const { token } = useParams<{ token: string }>()
  const [liveReport, setLiveReport] = useState<ParentReportSummary | null>(null)
  const [loadingLive, setLoadingLive] = useState(false)
  const [liveNotFound, setLiveNotFound] = useState(false)

  useEffect(() => {
    if (!token || !LIVE_TOKEN_REGEX.test(token) || !firebaseConfigured) {
      setLiveReport(null)
      setLiveNotFound(false)
      return
    }

    let cancelled = false
    setLoadingLive(true)
    setLiveNotFound(false)

    getParentReport(token)
      .then((data) => {
        if (cancelled) return
        if (!data) {
          setLiveNotFound(true)
          return
        }
        const tasks = typeof data.tasks === 'number' ? data.tasks : 0
        const streak = typeof data.streak === 'number' ? data.streak : 0
        const words: string[] = Array.isArray(data.words)
          ? data.words.filter((w): w is string => typeof w === 'string')
          : []
        setLiveReport({
          token,
          studentName: 'EduLife Öğrencisi',
          className: '7 Günlük Paylaşılan Özet',
          level: LEVELS.find((l) => l === data.level) ?? null,
          weekRange: 'Son 7 Gün',
          tasksCompleted: tasks,
          streak,
          power: null,
          daysInactive: 0,
          strongestSkill: null,
          focusNote:
            tasks > 0
              ? 'Düzenli pratik harika gidiyor! Günlük kısa diyalog senaryolarıyla seri devam ettirilebilir.'
              : 'Bu hafta yeni kelimeleri pekiştirmek için günde 5 dakikalık kısa bir senaryo tamamlanabilir.',
          learnedWords: words.map((w) => ({
            en: w,
            tr: '',
            area: '',
          })),
        })
      })
      .catch(() => {
        if (!cancelled) setLiveNotFound(true)
      })
      .finally(() => {
        if (!cancelled) setLoadingLive(false)
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const demoReport = useMemo(
    () => (token?.startsWith('demo-') ? getStoredParentReports()[token] : undefined),
    [token],
  )
  const report = liveReport ?? demoReport

  if (!report) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-day px-5 text-white">
        <main className="max-w-[46ch]" role="status">
          {loadingLive || (token && LIVE_TOKEN_REGEX.test(token) && !liveNotFound) ? (
            <p>Rapor yükleniyor…</p>
          ) : (
            <>
              <h1 className="display text-4xl sm:text-5xl">Bu rapor açılamıyor</h1>
              <p className="mt-4 text-lg text-white/75">
                Bağlantı yanlış ya da 7 günlük süresi dolmuş. Öğrenciden profil sayfasındaki “Veli ile paylaş”
                düğmesiyle yeni bir bağlantı iste.
              </p>
              <Link to="/" className="mt-6 inline-block underline underline-offset-4">
                EduLife ana sayfası
              </Link>
            </>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="relative min-h-[100dvh] bg-day px-4 py-12 text-slate-50 sm:px-8">

      <DayBackdrop area="library" />
      <main className="relative z-10 mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-white"
          >
            EduLife Veli Raporu
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 text-xs text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {liveReport ? 'Canlı 7 Günlük Rapor' : 'Örnek rapor'}
          </span>
        </div>

        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="hud-glass-strong rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs text-white/80">
                <span>{report.weekRange}</span>
                <span>·</span>
                <span>{report.className}</span>
              </div>
              <h1 className="display text-4xl text-white sm:text-5xl">
                {report.studentName}
              </h1>
              {report.strongestSkill && (
                <p className="text-xs text-slate-300">
                  Güçlü yön: <span className="font-semibold text-white">{report.strongestSkill}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 self-start rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5">
              <GraduationCap className="h-5 w-5 text-white/80" />
              <div>
                <p className="text-xs text-white/80">
                  Seviye
                </p>
                <p className="text-lg font-bold text-white tabular-nums">{report.level ?? 'Belirlenmedi'}</p>
              </div>
            </div>
          </div>

          <div className="my-6 grid grid-cols-3 gap-3">
            <div>
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums">
                {report.tasksCompleted}
              </p>
              <p className="text-xs text-slate-400">Haftalık Görev</p>
            </div>
            <div>
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums">
                {report.streak} gün
              </p>
              <p className="text-xs text-slate-400">Günlük Seri</p>
            </div>
            <div>
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums">
                {report.power ?? report.learnedWords.length}
              </p>
              <p className="text-xs text-slate-400">{report.power === null ? 'Öğrenilen Kelime' : 'Güç Skoru'}</p>
            </div>
          </div>

          <section className="mb-6">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              Bu Hafta Öğrenilen Kelimeler
            </h2>
            {report.learnedWords.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {report.learnedWords.map((w) => (
                  <div
                    key={w.en}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{w.en}</p>
                      <p className="text-slate-400">{w.tr}</p>
                    </div>
                    {w.area && (
                      <span className="rounded-full bg-white/8 px-2 py-0.5 text-xs text-slate-300">{w.area}</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-xs text-slate-400">
                Bu hafta henüz kelime kaydı oluşmadı.
              </p>
            )}
          </section>

          <section
            className={`rounded-2xl border p-4 text-xs leading-relaxed ${
              report.daysInactive >= 3
                ? 'border-rose-400/40 bg-rose-500/12 text-rose-100'
                : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              Haftalık Öneri
            </div>
            <p>{report.focusNote}</p>
          </section>
        </motion.article>
      </main>
    </div>
  )
}
