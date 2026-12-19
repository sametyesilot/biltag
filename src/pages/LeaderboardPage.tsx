import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, Crown, Flame, ShieldCheck, Sparkles, Swords, Trophy } from 'lucide-react'
import type { AreaId } from '@/types'
import { firebaseConfigured, useAuth, useDuelStats, useLeaderboard } from '@/firebase'
import { getAllAreas } from '@/ui/contentLoader'
import { buildLeaderboard, useAppStore } from '@/ui/appStore'
import type { RankedLeaderboardRow } from '@/ui/appStore'
import { useI18n } from '@/ui/i18n'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

type Scope = 'global' | 'duel' | AreaId

interface RankedDuelRow {
  uid: string
  displayName: string
  rating: number
  wins: number
  rank: number
  isSelf: boolean
}

const DEMO_DUEL_PLAYERS: { uid: string; displayName: string; rating: number; wins: number }[] = [
  { uid: 'demo-d1', displayName: 'Elif', rating: 1144, wins: 14 },
  { uid: 'demo-d2', displayName: 'Mert', rating: 1096, wins: 9 },
  { uid: 'demo-d3', displayName: 'Zeynep', rating: 1064, wins: 6 },
  { uid: 'demo-d4', displayName: 'Kerem', rating: 1032, wins: 4 },
  { uid: 'demo-d5', displayName: 'Selin', rating: 992, wins: 2 },
]

const DUEL_BADGE_LABELS: Record<number, string> = {
  5: 'Çırak Düellocu',
  25: 'Alan Ustası',
  100: 'Efsane Konuşmacı',
}

const PODIUM_STYLES = [
  'border-amber-400/50 bg-amber-500/12 text-amber-200',
  'border-slate-300/40 bg-slate-400/10 text-slate-200',
  'border-orange-400/40 bg-orange-500/10 text-orange-200',
] as const

export function LeaderboardPage() {
  const navigate = useNavigate()
  const state = useAppStore()
  const { user: authUser } = useAuth()
  const { t } = useI18n()
  const areas = useMemo(() => getAllAreas(), [])
  const [scope, setScope] = useState<Scope>('global')

  const liveAreaEntries = useLeaderboard(scope === 'duel' ? 'global' : scope)
  const liveDuelEntries = useLeaderboard('duel')
  const { stats: duelStats, badges: duelBadgesList } = useDuelStats()

  const isDuelScope = scope === 'duel'
  const usingLive = isDuelScope
    ? Boolean(firebaseConfigured && authUser && liveDuelEntries.length > 0)
    : Boolean(firebaseConfigured && authUser && liveAreaEntries.length > 0)

  const rows: RankedLeaderboardRow[] = useMemo(() => {
    if (isDuelScope) return []
    if (usingLive) {
      return liveAreaEntries.map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        isSelf: entry.uid === authUser?.uid,
      }))
    }
    return buildLeaderboard(scope, state)
  }, [isDuelScope, usingLive, liveAreaEntries, authUser?.uid, scope, state])

  const duelRows: RankedDuelRow[] = useMemo(() => {
    if (usingLive && isDuelScope) {
      return liveDuelEntries.map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        isSelf: entry.uid === authUser?.uid,
      }))
    }
    const selfUid = authUser?.uid ?? 'self'
    const combined = [
      ...DEMO_DUEL_PLAYERS,
      {
        uid: selfUid,
        displayName: state.user.displayName,
        rating: duelStats.rating,
        wins: duelStats.wins,
      },
    ].sort((a, b) => b.rating - a.rating || b.wins - a.wins)
    return combined.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
      isSelf: entry.uid === selfUid,
    }))
  }, [usingLive, isDuelScope, liveDuelEntries, authUser?.uid, state.user.displayName, duelStats.rating, duelStats.wins])

  const selfRow = rows.find((r) => r.isSelf)
  const aboveRow = selfRow && selfRow.rank > 1 ? rows[selfRow.rank - 2] : null
  const selfDuelRow = duelRows.find((r) => r.isSelf)
  const activeArea =
    scope === 'global' || scope === 'duel' ? null : areas.find((a) => a.id === scope)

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
                <span>{t('leaderboard.badge')}</span>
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
                {usingLive ? t('leaderboard.live') : t('leaderboard.demo')}
              </span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white font-[var(--font-heading)]">
              {t('leaderboard.title')}
            </h1>
            <p className="text-sm text-slate-300">
              {t('leaderboard.subtitle')}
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

        {/* Scope Tabs: Genel + Düello + 10 Areas */}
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
            {t('leaderboard.global')}
          </button>
          <button
            type="button"
            onClick={() => setScope('duel')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              scope === 'duel'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-amber-400/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            }`}
          >
            <Swords className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t('leaderboard.duel')}</span>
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

        {/* DUEL LEADERBOARD VIEW (T-32 — useLeaderboard('duel') + useDuelStats()) */}
        {isDuelScope ? (
          <>
            {/* Personal Duel Stats & Win Badges (5 / 25 / 100) */}
            <section className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-[1.5rem] border border-amber-400/35 bg-amber-500/10 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-amber-200">{t('leaderboard.duelCard')}</p>
                    <p className="text-lg font-bold text-white font-[var(--font-heading)]">
                      {state.user.displayName}
                      {selfDuelRow ? ` · #${selfDuelRow.rank}` : ''}
                    </p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
                    <Swords className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center font-[var(--font-mono)]">
                  <div>
                    <p className="text-[10px] text-slate-400 font-[var(--font-body)]">
                      {t('leaderboard.rating')}
                    </p>
                    <p className="text-base font-bold text-amber-300">{duelStats.rating}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-[var(--font-body)]">
                      {t('leaderboard.wins')}
                    </p>
                    <p className="text-base font-bold text-emerald-300">{duelStats.wins}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-[var(--font-body)]">
                      {t('leaderboard.streak')}
                    </p>
                    <p className="inline-flex items-center gap-0.5 text-base font-bold text-orange-300">
                      <Flame className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {duelStats.streak}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {duelBadgesList.map((badge) => (
                  <div
                    key={badge.wins}
                    className={`flex flex-col justify-between gap-2.5 rounded-[1.5rem] border p-4 ${
                      badge.earned
                        ? 'border-emerald-400/45 bg-emerald-500/12'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <img
                        src={`/models/props/badge-${badge.wins}.png`}
                        alt={DUEL_BADGE_LABELS[badge.wins] ?? `${badge.wins}`}
                        width={48}
                        height={48}
                        loading="lazy"
                        className={`h-11 w-11 object-contain transition-all ${
                          badge.earned
                            ? 'drop-shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                            : 'opacity-50 grayscale'
                        }`}
                      />
                      <span className="font-[var(--font-mono)] text-xs font-bold text-white">
                        {Math.min(duelStats.wins, badge.wins)}/{badge.wins}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white font-[var(--font-heading)]">
                        {DUEL_BADGE_LABELS[badge.wins] ?? `${badge.wins} ${t('leaderboard.wins')}`}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {badge.earned
                          ? t('leaderboard.earnedBadge')
                          : `${badge.wins} ${t('leaderboard.wins')}`}
                      </p>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                        style={{ width: `${Math.round(badge.progress * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Duel Top 3 Podium */}
            <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {duelRows.slice(0, 3).map((row, idx) => (
                <motion.div
                  key={`duel-${row.uid}`}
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
                    <span className="text-emerald-300">{row.wins} Galibiyet</span>
                    <span className="text-base font-bold text-white">{row.rating}</span>
                  </div>
                </motion.div>
              ))}
            </section>

            {/* Duel Ranked Table */}
            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-1.5">
              <div className="overflow-x-auto rounded-[calc(1.75rem-0.375rem)] bg-[#101727]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5">Sıra</th>
                      <th className="px-5 py-3.5">Düellocu</th>
                      <th className="px-5 py-3.5 text-right">Galibiyet</th>
                      <th className="px-5 py-3.5 text-right">Düello Puanı (Rating)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {duelRows.map((row) => (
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
                          <span className="font-[var(--font-heading)] text-sm">
                            {row.displayName}
                          </span>
                          {row.isSelf && (
                            <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                              Sen
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-[var(--font-mono)] tabular-nums text-emerald-300">
                          {row.wins}
                        </td>
                        <td className="px-5 py-3.5 text-right font-[var(--font-mono)] tabular-nums text-sm font-bold text-amber-300">
                          {row.rating}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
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
                  <th className="px-5 py-3.5">{t('leaderboard.rank')}</th>
                  <th className="px-5 py-3.5">{t('leaderboard.player')}</th>
                  <th className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} />
                      {t('leaderboard.power')}
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />
                      {t('leaderboard.earned')}
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right">{t('leaderboard.total')}</th>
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
          </>
        )}
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
