import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Ear,
  Flame,
  MessageSquare,
  Sparkles,
  Target,
} from 'lucide-react'
import { AREA_ORDER } from '@/ui/contentLoader'
import { useAppStore } from '@/ui/appStore'
import type { TalentAxis } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

const AXES: { key: TalentAxis; label: string; angleDeg: number }[] = [
  { key: 'listening', label: 'Dinleme', angleDeg: -90 },
  { key: 'vocabulary', label: 'Kelime', angleDeg: 0 },
  { key: 'dialogue', label: 'Diyalog', angleDeg: 90 },
  { key: 'reading', label: 'Okuma', angleDeg: 180 },
]

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

export function TalentProfilePage() {
  const state = useAppStore()

  const scores = useMemo(() => {
    const map = {} as Record<TalentAxis, number>
    for (const axis of AXES) {
      const stat = state.talents[axis.key]
      const pct =
        stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : 50
      map[axis.key] = Math.max(15, Math.min(100, pct))
    }
    return map
  }, [state.talents])

  const strongestAxis = useMemo(() => {
    return [...AXES].sort((a, b) => scores[b.key] - scores[a.key])[0]
  }, [scores])

  const totalPower = useMemo(
    () => AREA_ORDER.reduce((sum, id) => sum + state.areas[id].power, 0),
    [state.areas],
  )

  const badges = useMemo(
    () => [
      {
        id: 'natural-speaker',
        title: 'Doğal Konuşmacı',
        desc: 'Diyalog başarısı %75 ve üzeri',
        earned: scores.dialogue >= 75,
        icon: MessageSquare,
      },
      {
        id: 'sharp-ear',
        title: 'Keskin Kulak',
        desc: 'Dinleme görevlerinde %75+ doğruluk',
        earned: scores.listening >= 75,
        icon: Ear,
      },
      {
        id: 'word-hunter',
        title: 'Kelime Avcısı',
        desc: 'Kelime görevlerinde %70+ başarı',
        earned: scores.vocabulary >= 70,
        icon: Sparkles,
      },
      {
        id: 'deep-reader',
        title: 'Okuma Ustası',
        desc: 'Senaryo & okuma görevlerinde %70+ başarı',
        earned: scores.reading >= 70,
        icon: BookOpen,
      },
      {
        id: 'streak-keeper',
        title: 'Seri Koruyucusu',
        desc: '3 gün ve üzeri kesintisiz öğrenme',
        earned: state.user.streak >= 3,
        icon: Flame,
      },
      {
        id: 'space-architect',
        title: 'Tasarım Mimarı',
        desc: 'Toplam 50+ Alan Güç Skoru',
        earned: totalPower >= 50,
        icon: Target,
      },
    ],
    [scores, state.user.streak, totalPower],
  )

  const cx = 140
  const cy = 140
  const maxR = 96

  const dataPoints = AXES.map((axis) => {
    const r = (scores[axis.key] / 100) * maxR
    const pt = polarToCartesian(cx, cy, r, axis.angleDeg)
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
  }).join(' ')

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50 flex flex-col">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-20 h-[26rem] w-[26rem] rounded-full bg-emerald-500/14 blur-[140px]" />
        <div className="absolute right-0 bottom-10 h-[26rem] w-[26rem] rounded-full bg-indigo-600/16 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-28 md:px-8">
        <header className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-200">
              <Award className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Alt Tema 2.03 · Görünmeyen Yetenekler</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white font-[var(--font-heading)]">
              Yetenek Profili — {state.user.displayName}
            </h1>
            <p className="text-sm text-slate-300">
              En güçlü yönün şu an{' '}
              <strong className="text-emerald-300">{strongestAxis.label}</strong> (%
              {scores[strongestAxis.key]}). Çözdüğün her görev radar grafiğini anında günceller.
            </p>
          </div>
          <Link
            to="/map"
            className="inline-flex w-fit items-center rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Günün Rotasına Dön
          </Link>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Radar Chart Card */}
          <section className="lg:col-span-5 rounded-[2rem] border border-white/10 bg-white/[0.04] p-2">
            <div className="rounded-[calc(2rem-0.5rem)] bg-[#101727] p-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col items-center gap-5">
              <h2 className="text-base font-bold text-white font-[var(--font-heading)] self-start">
                4 Beceride Güçlü Yön Radarı
              </h2>

              <svg
                viewBox="0 0 280 280"
                className="h-64 w-64 max-w-full"
                role="img"
                aria-label="Dinleme, Kelime, Diyalog ve Okuma yetenek radar grafiği"
              >
                {/* Grid polygons */}
                {[0.25, 0.5, 0.75, 1].map((level) => {
                  const ring = AXES.map((a) => {
                    const p = polarToCartesian(cx, cy, maxR * level, a.angleDeg)
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
                  }).join(' ')
                  return (
                    <polygon
                      key={level}
                      points={ring}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1"
                    />
                  )
                })}

                {/* Axis lines */}
                {AXES.map((a) => {
                  const p = polarToCartesian(cx, cy, maxR, a.angleDeg)
                  return (
                    <line
                      key={a.key}
                      x1={cx}
                      y1={cy}
                      x2={p.x}
                      y2={p.y}
                      stroke="rgba(255,255,255,0.15)"
                      strokeWidth="1"
                    />
                  )
                })}

                {/* Data Area */}
                <polygon
                  points={dataPoints}
                  fill="rgba(99, 102, 241, 0.34)"
                  stroke="#34d399"
                  strokeWidth="2.5"
                />

                {/* Vertices + Labels */}
                {AXES.map((a) => {
                  const valPt = polarToCartesian(cx, cy, (scores[a.key] / 100) * maxR, a.angleDeg)
                  const lblPt = polarToCartesian(cx, cy, maxR + 24, a.angleDeg)
                  return (
                    <g key={a.key}>
                      <circle cx={valPt.x} cy={valPt.y} r="4.5" fill="#34d399" />
                      <text
                        x={lblPt.x}
                        y={lblPt.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="fill-slate-200 text-[11px] font-semibold"
                      >
                        {a.label}
                      </text>
                    </g>
                  )
                })}
              </svg>

              <div className="grid w-full grid-cols-2 gap-2.5">
                {AXES.map((axis) => (
                  <div
                    key={axis.key}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b101b] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-slate-300">{axis.label}</span>
                    <span className="font-[var(--font-mono)] font-bold text-emerald-300 tabular-nums">
                      %{scores[axis.key]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Badges Grid */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
              Yetenek Rozetleri ({badges.filter((b) => b.earned).length}/{badges.length})
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {badges.map(({ id, title, desc, earned, icon: Icon }) => (
                <div
                  key={id}
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                    earned
                      ? 'border-emerald-400/40 bg-emerald-500/12 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 opacity-75'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      earned
                        ? 'border-emerald-300/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold font-[var(--font-heading)]">{title}</h3>
                      {earned && (
                        <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          Kazanıldı
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-85">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <OpenLicenseFooter />
    </div>
  )
}
