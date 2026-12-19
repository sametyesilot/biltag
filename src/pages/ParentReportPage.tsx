import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  Sparkles,
  Zap,
} from 'lucide-react'
import { firebaseConfigured } from '@/firebase'
import { getParentReport } from '@/teacher'
import { getStoredParentReports } from './TeacherPage'
import type { ParentReportSummary } from './TeacherPage'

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
          level: 'A2',
          weekRange: 'Son 7 Gün',
          tasksCompleted: tasks,
          streak,
          power: tasks * 15,
          daysInactive: streak > 0 ? 0 : 1,
          strongestSkill: 'Düzenli Haftalık Pratik',
          focusNote:
            streak > 0
              ? 'Düzenli pratik harika gidiyor! Günlük kısa diyalog senaryolarıyla seri devam ettirilebilir.'
              : 'Bu hafta yeni kelimeleri pekiştirmek için günde 5 dakikalık kısa bir senaryo tamamlanabilir.',
          learnedWords: words.map((w) => ({
            en: w,
            tr: 'Haftalık pratik kelimesi',
            area: 'EduLife',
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

  const reports = useMemo(() => getStoredParentReports(), [])
  const fallbackReport = useMemo(() => {
    if (token && reports[token]) return reports[token]
    return reports['demo-zeynep']
  }, [token, reports])

  const report = liveReport ?? fallbackReport
  const isKnownDemo = Boolean(!token || reports[token] || liveReport)

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] px-4 py-12 text-slate-50 sm:px-8">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-10 top-10 h-[26rem] w-[26rem] rounded-full bg-indigo-600/16 blur-[140px]" />
        <div className="absolute right-0 bottom-0 h-[24rem] w-[24rem] rounded-full bg-emerald-500/12 blur-[140px]" />
      </div>

      <main className="relative z-10 mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-slate-900/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/30 text-[10px] font-bold text-indigo-200">
              BT
            </span>
            EduLife Veli Raporu
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 text-[11px] text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {liveReport ? 'Canlı 7 Günlük Rapor' : 'Giriş gerektirmez'}
          </span>
        </div>

        {loadingLive && (
          <div className="mb-4 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2.5 text-xs text-indigo-200">
            Canlı haftalık rapor yükleniyor...
          </div>
        )}

        {(!isKnownDemo || liveNotFound) && !loadingLive && (
          <div className="mb-4 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-200">
            Paylaşılan rapor kodu (<span className="font-mono">{token}</span>) bulunamadı
            veya süresi dolmuş; örnek haftalık özet gösteriliyor.
          </div>
        )}

        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="hud-glass-strong rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs text-indigo-300">
                <Calendar className="h-3.5 w-3.5" />
                <span>{report.weekRange}</span>
                <span>·</span>
                <span>{report.className}</span>
              </div>
              <h1 className="text-2xl font-bold text-white sm:text-3xl font-[var(--font-heading)]">
                {report.studentName}
              </h1>
              <p className="text-xs text-slate-300">
                Güçlü yön: <span className="font-semibold text-white">{report.strongestSkill}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-2xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2.5">
              <GraduationCap className="h-5 w-5 text-indigo-300" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-indigo-200/80">
                  Seviye
                </p>
                <p className="text-lg font-bold text-white font-mono">{report.level}</p>
              </div>
            </div>
          </div>

          <div className="my-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-3.5 text-center">
              <Award className="mx-auto h-4 w-4 text-sky-400" />
              <p className="mt-1.5 text-xl font-bold text-white font-mono">
                {report.tasksCompleted}
              </p>
              <p className="text-[11px] text-slate-400">Haftalık Görev</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-3.5 text-center">
              <Flame className="mx-auto h-4 w-4 text-orange-400" />
              <p className="mt-1.5 text-xl font-bold text-orange-300 font-mono">
                {report.streak} gün
              </p>
              <p className="text-[11px] text-slate-400">Günlük Seri</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-3.5 text-center">
              <Zap className="mx-auto h-4 w-4 text-emerald-400" />
              <p className="mt-1.5 text-xl font-bold text-emerald-300 font-mono">
                {report.power}
              </p>
              <p className="text-[11px] text-slate-400">Güç Skoru</p>
            </div>
          </div>

          <section className="mb-6">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <BookOpen className="h-4 w-4 text-amber-400" />
              Bu Hafta Öğrenilen Kelimeler
            </h2>
            {report.learnedWords.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {report.learnedWords.map((w) => (
                  <div
                    key={w.en}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{w.en}</p>
                      <p className="text-slate-400">{w.tr}</p>
                    </div>
                    <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] text-slate-300">
                      {w.area}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-white/10 bg-slate-900/45 px-4 py-3 text-xs text-slate-400">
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
              <Sparkles className="h-3.5 w-3.5" />
              Haftalık Öneri
            </div>
            <p>{report.focusNote}</p>
          </section>
        </motion.article>
      </main>
    </div>
  )
}
