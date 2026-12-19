import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AreaId } from '@/types'
import { firebaseConfigured, useAuth, useDuelStats, useLeaderboard } from '@/firebase'
import { getAllAreas } from '@/ui/contentLoader'
import { buildLeaderboard, useAppStore } from '@/ui/appStore'
import type { RankedLeaderboardRow } from '@/ui/appStore'
import { useI18n } from '@/ui/i18n'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { PageHeader, Stat, chip, cta } from '@/ui/PageHeader'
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

/** Tek sıralama listesi: ilk üç büyük yazıyla öne çıkar, oyuncunun kendi satırı beyazdır. */
function RankList({
  rows,
  unit,
}: {
  rows: { uid: string; rank: number; displayName: string; isSelf: boolean; detail: string; score: number }[]
  unit: string
}) {
  return (
    <ol className="border-t border-white/10">
      {rows.map((row) => {
        const top = row.rank <= 3
        return (
          <li
            key={row.uid}
            aria-current={row.isSelf || undefined}
            className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 border-b sm:grid-cols-[5rem_1fr_auto] ${
              row.isSelf
                ? 'my-1 rounded-[20px] border-transparent bg-white px-4 text-[#14102a]'
                : 'border-white/10 px-4 text-white'
            } ${top ? 'py-5 sm:py-6' : 'py-4'}`}
          >
            <span
              className={`tabular-nums ${
                top ? 'text-3xl font-semibold tracking-tight sm:text-5xl' : 'text-lg opacity-60'
              }`}
            >
              {row.rank}
            </span>
            <span className="min-w-0">
              <span
                className={`block truncate font-semibold tracking-tight ${top ? 'text-xl sm:text-3xl' : 'text-lg'}`}
              >
                {row.displayName}
                {row.isSelf && <span className="font-normal opacity-60"> (sen)</span>}
              </span>
              <span className="block text-sm tabular-nums opacity-65">{row.detail}</span>
            </span>
            <span className="text-end">
              <span
                className={`block font-semibold tabular-nums tracking-tight ${top ? 'text-2xl sm:text-3xl' : 'text-lg'}`}
              >
                {row.score}
              </span>
              <span className="block text-sm opacity-65">{unit}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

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
    <div className="relative min-h-[100dvh] bg-day text-slate-50">

      <DayBackdrop area="gym" />
      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
        <PageHeader title={t('leaderboard.title')} lead={t('leaderboard.subtitle')}>
          {isDuelScope ? (
            <>
              <Stat value={duelStats.rating} label={t('leaderboard.rating')} />
              <Stat value={duelStats.wins} label={t('leaderboard.wins')} />
              <Stat value={duelStats.streak} label={t('leaderboard.streak')} />
            </>
          ) : activeArea ? (
            <button type="button" onClick={() => navigate(`/area/${activeArea.id}`)} className={cta}>
              {activeArea.name} odasına gir
            </button>
          ) : null}
        </PageHeader>

        <div className="-mx-5 mb-8 flex gap-1 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
          <button
            type="button"
            aria-pressed={scope === 'global'}
            onClick={() => setScope('global')}
            className={chip(scope === 'global')}
          >
            {t('leaderboard.global')}
          </button>
          <button
            type="button"
            aria-pressed={isDuelScope}
            onClick={() => setScope('duel')}
            className={chip(isDuelScope)}
          >
            {t('leaderboard.duel')}
          </button>
          {areas.map((area) => (
            <button
              key={area.id}
              type="button"
              aria-pressed={scope === area.id}
              onClick={() => setScope(area.id)}
              className={chip(scope === area.id)}
            >
              {area.name}
            </button>
          ))}
        </div>

        <p className="mb-6 text-base text-white/70">
          {isDuelScope
            ? selfDuelRow && `${selfDuelRow.rank}. sıradasın.`
            : selfRow &&
              (aboveRow
                ? `${selfRow.rank}. sıradasın. ${aboveRow.displayName} adlı oyuncuyu geçmek için ${Math.max(1, aboveRow.score - selfRow.score)} puan daha gerekiyor.`
                : 'Birinci sıradasın.')}{' '}
          <span className="text-white/50">{usingLive ? t('leaderboard.live') : t('leaderboard.demo')}</span>
        </p>

        {isDuelScope && (
          <ul className="mb-12 grid gap-6 sm:grid-cols-3">
            {duelBadgesList.map((badge) => (
              <li key={badge.wins} className="flex items-center gap-4">
                <img
                  src={`/models/props/badge-${badge.wins}.png`}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                  className={`h-[72px] w-[72px] object-contain ${badge.earned ? '' : 'opacity-45 grayscale'}`}
                />
                <div>
                  <p className="text-lg font-semibold tracking-tight">
                    {DUEL_BADGE_LABELS[badge.wins] ?? `${badge.wins} ${t('leaderboard.wins')}`}
                  </p>
                  <p className="text-sm tabular-nums text-white/60">
                    {badge.earned
                      ? t('leaderboard.earnedBadge')
                      : `${Math.min(duelStats.wins, badge.wins)}/${badge.wins} ${t('leaderboard.wins')}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {isDuelScope ? (
          <RankList
            unit={t('leaderboard.rating')}
            rows={duelRows.map((r) => ({ ...r, detail: `${r.wins} ${t('leaderboard.wins')}`, score: r.rating }))}
          />
        ) : (
          <RankList
            unit={t('leaderboard.total')}
            rows={rows.map((r) => ({
              ...r,
              detail: `${r.power} ${t('leaderboard.power')} · ${r.earned} ${t('leaderboard.earned')}`,
            }))}
          />
        )}
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
