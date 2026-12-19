import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Check, Copy } from 'lucide-react'
import { useAuth, useUserStats } from '@/firebase'
import { calculateSkillProfile } from '@/game'
import type { SkillStats } from '@/game'
import { shareWeeklyReport } from '@/teacher'
import { useAppStore } from '@/ui/appStore'
import { MentorAdvice } from '@/ui/MentorAdvice'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { chip, PageHeader, cta } from '@/ui/PageHeader'

interface SkillAxis {
  key: 'listening' | 'vocabulary' | 'dialogue' | 'reading'
  label: string
  score: number
}

interface SkillBadge {
  id: string
  title: string
  description: string
  earned: boolean
}

function buildRadarPoints(axes: SkillAxis[], radius: number, cx: number, cy: number): string {
  return axes
    .map((axis, idx) => {
      const angle = (idx * Math.PI) / 2 - Math.PI / 2
      const r = (Math.max(10, Math.min(100, axis.score)) / 100) * radius
      const x = cx + Math.cos(angle) * r
      const y = cy + Math.sin(angle) * r
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function SkillsPage() {
  const state = useAppStore()
  const userStats = useUserStats()
  const { user } = useAuth()
  const [shareToken, setShareToken] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shareNote, setShareNote] = useState<string | null>(null)

  const totalCompleted = useMemo(
    () =>
      Object.values(state.areas).reduce(
        (sum, a) => sum + a.completedScenarios.length,
        0,
      ),
    [state.areas],
  )
  const totalPower = useMemo(
    () => Object.values(state.areas).reduce((sum, a) => sum + a.power, 0),
    [state.areas],
  )

  const totalStatsAttempts = useMemo(
    () =>
      Object.values(userStats.byType).reduce((sum, s) => sum + s.total, 0),
    [userStats.byType],
  )

  const liveProfile = useMemo(() => {
    const mapped: SkillStats = {
      listening: {
        correct: userStats.byType.listening.ok,
        attempts: userStats.byType.listening.total,
      },
      vocabulary: {
        correct: userStats.byType.vocabulary.ok,
        attempts: userStats.byType.vocabulary.total,
      },
      dialogue: {
        correct: userStats.byType.dialogue.ok,
        attempts: userStats.byType.dialogue.total,
      },
      reading: {
        correct: userStats.byType.reading.ok,
        attempts: userStats.byType.reading.total,
      },
    }
    return calculateSkillProfile(mapped)
  }, [userStats.byType])

  const axes: SkillAxis[] = useMemo(() => {
    if (totalStatsAttempts > 0) {
      return [
        { key: 'listening', label: 'Dinleme', score: liveProfile.scores.listening },
        { key: 'vocabulary', label: 'Kelime', score: liveProfile.scores.vocabulary },
        { key: 'dialogue', label: 'Diyalog', score: liveProfile.scores.dialogue },
        { key: 'reading', label: 'Okuma', score: liveProfile.scores.reading },
      ]
    }
    const base = Math.min(35, totalCompleted * 6)
    return [
      { key: 'listening', label: 'Dinleme', score: Math.min(96, 54 + base) },
      { key: 'vocabulary', label: 'Kelime', score: Math.min(98, 62 + Math.min(30, Math.round(totalPower / 10))) },
      { key: 'dialogue', label: 'Diyalog', score: Math.min(95, 58 + base) },
      { key: 'reading', label: 'Okuma', score: Math.min(94, 52 + base) },
    ]
  }, [totalStatsAttempts, liveProfile.scores, totalCompleted, totalPower])

  const badges: SkillBadge[] = useMemo(() => {
    if (totalStatsAttempts > 0) {
      const earnedIds = new Set(liveProfile.badges.map((b) => b.id))
      return [
        {
          id: 'natural-speaker',
          title: 'Doğal Konuşmacı',
          description: 'Diyalog görevlerinde en az 5 deneme ve %80+ doğruluk',
          earned: earnedIds.has('natural-speaker'),
        },
        {
          id: 'sharp-ear',
          title: 'Keskin Kulak',
          description: 'Dinleme görevlerinde en az 5 deneme ve %80+ doğruluk',
          earned: earnedIds.has('sharp-ear'),
        },
        {
          id: 'word-wizard',
          title: 'Kelime Ustası',
          description: 'Kelime görevlerinde en az 5 deneme ve %80+ doğruluk',
          earned: earnedIds.has('word-wizard'),
        },
        {
          id: 'keen-reader',
          title: 'Dikkatli Okur',
          description: 'Okuma görevlerinde en az 5 deneme ve %80+ doğruluk',
          earned: earnedIds.has('keen-reader'),
        },
      ]
    }
    return [
      {
        id: 'natural-speaker',
        title: 'Doğal Konuşmacı',
        description: 'Diyalog görevlerinde %75+ doğruluk',
        earned: axes[2]!.score >= 60,
      },
      {
        id: 'sharp-ear',
        title: 'Keskin Kulak',
        description: 'Dinleme görevlerinde istikrarlı başarı',
        earned: axes[0]!.score >= 60,
      },
      {
        id: 'word-wizard',
        title: 'Kelime Mimarı',
        description: 'Alan eşyalarıyla 50+ Güç Skoru',
        earned: totalPower >= 50,
      },
      {
        id: 'streak-keeper',
        title: 'İstikrarlı Öğrenci',
        description: 'Aktif öğrenme serisi korundu',
        earned: state.user.streak >= 1,
      },
    ]
  }, [totalStatsAttempts, liveProfile.badges, axes, totalPower, state.user.streak])

  const [shareError, setShareError] = useState<string | null>(null)

  async function handleShareReport() {
    setSharing(true)
    setShareNote(null)
    setShareError(null)
    try {
      const token = await shareWeeklyReport()
      setShareToken(token)
      setShareNote('7 günlük veli raporu bağlantısı oluşturuldu!')
    } catch (error) {
      setShareToken(null)
      setShareError(`Rapor oluşturulamadı: ${error instanceof Error ? error.message : 'bilinmeyen hata'}`)
    } finally {
      setSharing(false)
    }
  }

  function handleCopyLink() {
    if (!shareToken) return
    const url = `${window.location.origin}/rapor/${shareToken}`
    try {
      void navigator.clipboard?.writeText(url)
    } catch {
      // Ignore clipboard failures.
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const cx = 130
  const cy = 130
  const radius = 88
  const polygonPoints = buildRadarPoints(axes, radius, cx, cy)

  return (
    <div className="relative min-h-[100dvh] bg-day text-slate-50">

      <DayBackdrop area="library" />
      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
        <PageHeader
          title={state.user.displayName}
          lead="Dinleme, kelime, diyalog ve okuma becerilerinin dengesi."
        >
          <button type="button" disabled={sharing} onClick={() => void handleShareReport()} className={cta}>
            {sharing ? 'Oluşturuluyor' : 'Veli ile paylaş'}
          </button>
          <Link to="/seviye" className={chip(false)}>
            {state.user.level ? `Seviyen ${state.user.level}, testi yenile` : 'Seviye testini çöz'}
          </Link>
        </PageHeader>
        {shareError && <p role="alert" className="mb-6 text-rose-300">{shareError}</p>}

        {shareToken && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/14 px-4 py-3 text-xs"
          >
            <div>
              <p className="font-semibold text-emerald-200">{shareNote}</p>
              <p className="mt-0.5 tabular-nums text-slate-200">/rapor/{shareToken}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-medium text-white hover:bg-white/20 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Kopyalandı' : 'Linki Kopyala'}
              </button>
              <Link
                to={`/rapor/${shareToken}`}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                Raporu Aç
              </Link>
            </div>
          </motion.div>
        )}

        {user && <MentorAdvice key={user.uid} uid={user.uid} stats={userStats} level={state.user.level} />}

        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* 4-Axis Radar Chart */}
          <section className="lg:col-span-6">
            <svg viewBox="-45 0 350 260" className="w-full max-w-[34rem]" role="img" aria-label="Beceri dengesi grafiği">
              {[25, 50, 75, 100].map((pct) => {
                const r = (pct / 100) * radius
                return (
                  <polygon
                    key={pct}
                    points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                )
              })}
              <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="rgba(255,255,255,0.12)" />
              <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="rgba(255,255,255,0.12)" />

              <polygon
                points={polygonPoints}
                fill="rgba(255, 255, 255, 0.16)"
                stroke="#ffffff"
                strokeWidth="2.5"
              />

              {axes.map((axis, idx) => {
                const angle = (idx * Math.PI) / 2 - Math.PI / 2
                const r = (axis.score / 100) * radius
                const px = cx + Math.cos(angle) * r
                const py = cy + Math.sin(angle) * r
                const lx = cx + Math.cos(angle) * (radius + 22)
                const ly = cy + Math.sin(angle) * (radius + 18)
                return (
                  <g key={axis.key}>
                    <circle cx={px} cy={py} r="4" fill="#ffffff" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {axis.label} {axis.score}
                    </text>
                  </g>
                )
              })}
            </svg>

          </section>

          {/* Badges */}
          <section className="lg:col-span-6">
            <h2 className="mb-4 text-3xl font-semibold tracking-tight">Rozetler</h2>
            <ul className="border-t border-white/10">
              {badges.map((badge) => (
                <li
                  key={badge.id}
                  className="flex items-baseline justify-between gap-6 border-b border-white/10 py-5"
                >
                  <div className={badge.earned ? '' : 'text-white/60'}>
                    <p className="text-xl font-semibold tracking-tight">{badge.title}</p>
                    <p className="mt-1 text-base text-white/65">{badge.description}</p>
                  </div>
                  <span className={`shrink-0 text-sm ${badge.earned ? 'text-emerald-300' : 'text-white/60'}`}>
                    {badge.earned ? 'Kazanıldı' : 'Henüz değil'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  )
}
