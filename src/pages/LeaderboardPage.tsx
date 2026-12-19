import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AreaId, LeaderboardEntry } from '@/types'
import { useAuth, useDuelStats, useLeaderboard } from '@/firebase'
import { getAllAreas } from '@/ui/contentLoader'
import { useI18n } from '@/ui/i18n'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { PageHeader, Stat, chip, cta } from '@/ui/PageHeader'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

type Scope = 'global' | 'duel' | AreaId

interface RankedLeaderboardRow extends LeaderboardEntry {
  uid: string
  rank: number
  isSelf: boolean
}

interface RankedDuelRow {
  uid: string
  displayName: string
  rating: number
  wins: number
  rank: number
  isSelf: boolean
}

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
  const { user: authUser } = useAuth()
  const { t } = useI18n()
  const areas = useMemo(() => getAllAreas(), [])
  const [scope, setScope] = useState<Scope>('global')

  const liveAreaEntries = useLeaderboard(scope === 'duel' ? 'global' : scope)
  const liveDuelEntries = useLeaderboard('duel')
  const { stats: duelStats, badges: duelBadgesList } = useDuelStats()

  const isDuelScope = scope === 'duel'

  const rows: RankedLeaderboardRow[] = liveAreaEntries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isSelf: entry.uid === authUser?.uid,
  }))
  const duelRows: RankedDuelRow[] = liveDuelEntries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isSelf: entry.uid === authUser?.uid,
  }))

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
                : 'Birinci sıradasın.')}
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

        {(isDuelScope ? duelRows : rows).length === 0 ? (
          <div className="border-t border-white/10 py-10">
            <p className="text-2xl font-semibold tracking-tight">
              {isDuelScope ? 'Henüz tamamlanmış düello yok.' : 'Bu listede henüz kimse yok.'}
            </p>
            <p className="mt-2 max-w-[46ch] text-white/70">
              {isDuelScope
                ? 'Bir odaya gir, çevrimiçi bir arkadaşını düelloya çağır. İlk sıra boş.'
                : 'Bir görev çözünce adın burada görünür. İlk sıra boş.'}
            </p>
            <button type="button" onClick={() => navigate(activeArea ? `/area/${activeArea.id}` : '/map')} className={`${cta} mt-6`}>
              {activeArea ? `${activeArea.name} odasına gir` : 'Bir oda seç'}
            </button>
          </div>
        ) : isDuelScope ? (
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
