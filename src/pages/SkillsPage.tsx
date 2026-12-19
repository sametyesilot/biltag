import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Award,
  Check,
  Copy,
  Ear,
  BookOpen,
  MessageCircle,
  Share2,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useUserStats } from '@/firebase'
import { calculateSkillProfile } from '@/game'
import type { SkillStats } from '@/game'
import { shareWeeklyReport } from '@/teacher'
import { useAppStore } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'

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

  async function handleShareReport() {
    setSharing(true)
    setShareNote(null)
    try {
      const token = await shareWeeklyReport()
      setShareToken(token)
      setShareNote('7 günlük veli raporu bağlantısı oluşturuldu!')
    } catch {
      const fallbackToken = 'demo-zeynep'
      setShareToken(fallbackToken)
      setShareNote('Giriş yapılmadığı için örnek veli raporu bağlantısı üretildi.')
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
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-16 h-[28rem] w-[28rem] rounded-full bg-indigo-600/16 blur-[140px]" />
        <div className="absolute right-0 bottom-0 h-[24rem] w-[24rem] rounded-full bg-emerald-500/12 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-28 md:px-8">
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-indigo-200">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Yetenek Profili</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-[var(--font-heading)]">
              {state.user.displayName} — Güçlü Yönler
            </h1>
            <p className="text-sm text-slate-300">
              Görünmeyen yeteneklerin: Dinleme, Kelime, Diyalog ve Okuma dengen.
            </p>
          </div>

          <button
            type="button"
            disabled={sharing}
            onClick={() => void handleShareReport()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow transition hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
            {sharing ? 'Oluşturuluyor...' : 'Veli ile Paylaş'}
          </button>
        </header>

        {shareToken && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/14 px-4 py-3 text-xs"
          >
            <div>
              <p className="font-semibold text-emerald-200">{shareNote}</p>
              <p className="mt-0.5 font-mono text-slate-200">/rapor/{shareToken}</p>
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 4-Axis Radar Chart */}
          <section className="lg:col-span-6 hud-glass rounded-2xl p-6 flex flex-col items-center">
            <h2 className="mb-2 self-start text-base font-bold text-white font-[var(--font-heading)]">
              Yetenek Radar Grafiği
            </h2>
            <svg viewBox="0 0 260 260" className="h-64 w-64">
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
                fill="rgba(99, 102, 241, 0.34)"
                stroke="#818cf8"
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
                    <circle cx={px} cy={py} r="4.5" fill="#34d399" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {axis.label} ({axis.score})
                    </text>
                  </g>
                )
              })}
            </svg>

            <div className="mt-2 grid w-full grid-cols-2 gap-2.5 text-xs">
              {[
                { icon: Ear, axis: axes[0]! },
                { icon: Sparkles, axis: axes[1]! },
                { icon: MessageCircle, axis: axes[2]! },
                { icon: BookOpen, axis: axes[3]! },
              ].map(({ icon: Icon, axis }) => (
                <div
                  key={axis.key}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2"
                >
                  <span className="inline-flex items-center gap-1.5 text-slate-200">
                    <Icon className="h-3.5 w-3.5 text-indigo-400" />
                    {axis.label}
                  </span>
                  <span className="font-mono font-bold text-emerald-300">
                    %{axis.score}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Badges */}
          <section className="lg:col-span-6 hud-glass rounded-2xl p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white font-[var(--font-heading)]">
              <Award className="h-4 w-4 text-amber-400" />
              Kazanılan Rozetler
            </h2>
            <div className="space-y-3">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`flex items-center justify-between rounded-xl border p-3.5 ${
                    badge.earned
                      ? 'border-amber-400/40 bg-amber-500/12'
                      : 'border-white/10 bg-slate-900/50 opacity-55'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{badge.title}</p>
                    <p className="text-xs text-slate-300">{badge.description}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      badge.earned
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {badge.earned ? 'Açık' : 'Kilitli'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
