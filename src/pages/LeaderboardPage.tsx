import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, Crown, ShieldCheck, Sparkles, Trophy } from 'lucide-react'
import type { AreaId } from '@/types'
import { firebaseConfigured, useAuth, useLeaderboard } from '@/firebase'
import { getAllAreas } from '@/ui/contentLoader'
import { buildLeaderboard, useAppStore } from '@/ui/appStore'
import type { RankedLeaderboardRow } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

type Scope = 'global' | AreaId

const PODIUM_STYLES = [
  'border-amber-400/50 bg-amber-500/12 text-amber-200',
  'border-slate-300/40 bg-slate-400/10 text-slate-200',
  'border-orange-400/40 bg-orange-500/10 text-orange-200',
] as const

export function LeaderboardPage() {
  const navigate = useNavigate()
  const state = useAppStore()
  const { user: authUser } = useAuth()
  const areas = useMemo(() => getAllAreas(), [])
  const [scope, setScope] = useState<Scope>('global')

  const liveEntries = useLeaderboard(scope)
  const usingLive = Boolean(firebaseConfigured && authUser && liveEntries.length > 0)

  const rows: RankedLeaderboardRow[] = useMemo(() => {
    if (usingLive) {
      return liveEntries.map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        isSelf: entry.uid === authUser?.uid,
      }))
    }
    return buildLeaderboard(scope, state)
  }, [usingLive, liveEntries, authUser?.uid, scope, state])

  const selfRow = rows.find((r) => r.isSelf)
  const aboveRow = selfRow && selfRow.rank > 1 ? rows[selfRow.rank - 2] : null
  const activeArea = scope === 'global' ? null : areas.find((a) => a.id === scope)

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute right-10 top-10 h-[28rem] w-[28rem] rounded-full bg-amber-500/12 blur-[140px]" />
        <div className="absolute left-0 bottom-0 h-[26rem] w-[26rem] rounded-full bg-indigo-600/16 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-28 md:px-8">
        {/* Header */}
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/12 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-amber-200">
                <Trophy className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Anlık Toplam Sıralama</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                  usingLive
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/12 bg-white/[0.05] text-slate-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    usingLive ? 'bg-emerald-400' : 'bg-indigo-400'
                  }`}
                />
                {usingLive ? 'Canlı Firestore' : 'Demo Sıralama'}
              </span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white font-[var(--font-heading)]">
              Liderlik Tablosu
            </h1>
            <p className="text-sm text-slate-300">
              Alan Güç Skoru ve kazanılan puanların birleşimiyle genel veya alan bazlı sıralama.
            </p>
          </div>

          {activeArea && (
            <button
              type="button"
              onClick={() => navigate(`/area/${activeArea.id}`)}
              className="group inline-flex w-fit items-center gap-2.5 rounded-full bg-indigo-600 pl-5 pr-2 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <span>{activeArea.name} Odasına Gir</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            </button>
          )}
        </header>

        {/* Scope Tabs: Genel + 10 Areas */}
        <div className="mb-8 flex gap-1.5 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setScope('global')}
            className={`rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              scope === 'global'
                ? 'bg-indigo-600 text-white'
                : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
            }`}
          >
            Genel Sıralama
          </button>
          {areas.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => setScope(area.id)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                scope === area.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              {area.name}
            </button>
          ))}
        </div>

        {/* Own Rank Highlight Strip */}
        {selfRow && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-indigo-400/40 bg-indigo-500/12 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-base font-bold text-white font-[var(--font-mono)]">
                #{selfRow.rank}
              </span>
              <div>
                <p className="text-xs text-indigo-200">
                  Senin Sıran ({activeArea ? activeArea.name : 'Genel'})
                </p>
                <p className="text-base font-bold text-white font-[var(--font-heading)]">
                  {selfRow.displayName} ·{' '}
                  <span className="font-[var(--font-mono)] text-emerald-300">
                    {selfRow.score} Puan
                  </span>
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-200">
              {aboveRow
                ? `Bir üst sıradaki ${aboveRow.displayName} için +${Math.max(1, aboveRow.score - selfRow.score)} puan gerekiyor.`
                : 'Zirvedesin! Liderliği koru.'}
            </p>
          </div>
        )}

        {/* Top 3 Podium */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {rows.slice(0, 3).map((row, idx) => (
            <motion.div
              key={`${scope}-${row.uid}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col gap-3 rounded-[1.5rem] border p-5 ${PODIUM_STYLES[idx]} ${
                row.isSelf ? 'ring-2 ring-indigo-400' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold font-[var(--font-mono)]">
                  <Crown className="h-4 w-4" strokeWidth={1.5} />#{row.rank}
                </span>
                {row.isSelf && (
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    Sen
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                {row.displayName}
              </h2>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs font-[var(--font-mono)]">
                <span className="text-emerald-300">Güç {row.power}</span>
                <span className="text-base font-bold text-white">{row.score}</span>
              </div>
            </motion.div>
          ))}
        </section>

        {/* Full Ranked Table */}
        <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-1.5">
          <div className="overflow-x-auto rounded-[calc(1.75rem-0.375rem)] bg-[#101727]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5">Sıra</th>
                  <th className="px-5 py-3.5">Oyuncu</th>
                  <th className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} />
                      Güç Skoru
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />
                      Kazanılan
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right">Toplam Skor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {rows.map((row) => (
                  <tr
                    key={row.uid}
                    className={
                      row.isSelf
                        ? 'bg-indigo-500/18 font-semibold text-white'
                        : 'text-slate-200 hover:bg-white/[0.03]'
                    }
                  >
                    <td className="px-5 py-3.5 font-[var(--font-mono)] font-bold">
                      #{row.rank}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-[var(--font-heading)] text-sm">{row.displayName}</span>
                      {row.isSelf && (
                        <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Sen
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-[var(--font-mono)] tabular-nums text-emerald-300">
                      {row.power}
                    </td>
                    <td className="px-5 py-3.5 text-right font-[var(--font-mono)] tabular-nums text-amber-300">
                      {row.earned}
                    </td>
                    <td className="px-5 py-3.5 text-right font-[var(--font-mono)] tabular-nums text-sm font-bold text-white">
                      {row.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
