import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { Check, Coins, Lock, Shirt, Sparkles } from 'lucide-react'
import type { WardrobeItem } from '@/types'
import { AvatarPreview } from '@/three'
import { RARITY_META } from '@/styles/tailwind-theme'
import { getWardrobeItems } from '@/ui/contentLoader'
import { appActions, computeWardrobeStyleScore, useAppStore } from '@/ui/appStore'
import { useI18n } from '@/ui/i18n'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

type SlotFilter = 'all' | WardrobeItem['slot']

const SLOT_TABS = [
  { id: 'all', key: 'wardrobe.slot.all' },
  { id: 'hair', key: 'wardrobe.slot.hair' },
  { id: 'top', key: 'wardrobe.slot.top' },
  { id: 'bottom', key: 'wardrobe.slot.bottom' },
  { id: 'shoes', key: 'wardrobe.slot.shoes' },
  { id: 'accessory', key: 'wardrobe.slot.accessory' },
] as const

export function WardrobePage() {
  const { user } = useAppStore()
  const { t } = useI18n()
  const catalog = useMemo(() => getWardrobeItems(), [])
  const [slotFilter, setSlotFilter] = useState<SlotFilter>('all')
  const [pose, setPose] = useState<'idle' | 'solving'>('idle')
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 3500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const filtered = useMemo(
    () =>
      slotFilter === 'all' ? catalog : catalog.filter((item) => item.slot === slotFilter),
    [catalog, slotFilter],
  )

  const equippedSet = useMemo(
    () => new Set([user.avatar.hair, ...user.avatar.outfitIds]),
    [user.avatar],
  )

  const styleScore = useMemo(() => computeWardrobeStyleScore(user.avatar), [user.avatar])

  function handleSelectItem(item: WardrobeItem) {
    const owned = user.ownedWardrobe.includes(item.id)
    if (owned) {
      appActions.equipWardrobeItem(item)
      setNotice({ ok: true, text: `${item.nameTr} giyildi!` })
      return
    }

    const res = appActions.buyWardrobeItem(item)
    if (!res.ok) {
      setNotice({ ok: false, text: res.error ?? 'Satın alınamadı.' })
      return
    }
    appActions.equipWardrobeItem(item)
    setNotice({ ok: true, text: `${item.nameTr} satın alındı ve giyildi!` })
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-16 h-[28rem] w-[28rem] rounded-full bg-indigo-600/16 blur-[140px]" />
        <div className="absolute right-0 bottom-0 h-[24rem] w-[24rem] rounded-full bg-violet-500/14 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-28 md:px-8">
        <header className="mb-6 flex sm:mb-10 flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/12 px-3.5 py-1 text-xs font-medium uppercase tracking-[0.18em] text-violet-200">
              <Shirt className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{t('wardrobe.badge')}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white font-[var(--font-heading)]">
              {t('wardrobe.title')}
            </h1>
            <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
              {t('wardrobe.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-indigo-500/20 px-4 py-2 text-sm font-bold tabular-nums text-indigo-100">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              {t('wardrobe.styleScore')}: {styleScore}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-500/20 px-4 py-2 text-sm font-bold tabular-nums text-amber-200">
              <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
              {user.coin} Coin
            </span>
          </div>
        </header>

        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Left: Live 3D Avatar Preview */}
          <section className="z-20 lg:col-span-5 max-lg:[@media(min-height:740px)]:sticky max-lg:[@media(min-height:740px)]:top-20">
            <div className="rounded-[1.75rem] border border-white/12 bg-[#101727] p-3 shadow-[0_18px_40px_rgba(4,7,14,0.55)] sm:p-5 lg:sticky lg:top-28">
              <div className="flex flex-col gap-3 lg:gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="truncate text-base font-bold text-white">{user.displayName}</h2>
                  <div role="group" aria-label="Duruş" className="flex rounded-full bg-white/[0.07] p-1 text-sm">
                    <button
                      type="button"
                      aria-pressed={pose === 'idle'}
                      onClick={() => setPose('idle')}
                      className={`min-h-9 rounded-full px-3.5 font-medium cursor-pointer ${
                        pose === 'idle' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                      }`}
                    >
                      {t('wardrobe.poseIdle')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={pose === 'solving'}
                      onClick={() => setPose('solving')}
                      className={`min-h-9 rounded-full px-3.5 font-medium cursor-pointer ${
                        pose === 'solving' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                      }`}
                    >
                      {t('wardrobe.poseSolving')}
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b101b]">
                  <AvatarPreview avatar={user.avatar} status={pose} className="h-56 w-full sm:h-64 lg:h-96" />
                </div>

                <div className="hidden flex-wrap gap-1.5 lg:flex">
                  {Array.from(equippedSet).map((id) => {
                    const item = catalog.find((c) => c.id === id)
                    if (!item) return null
                    return (
                      <span
                        key={id}
                        className={`rounded-full border px-2.5 py-0.5 text-xs capitalize ${RARITY_META[item.rarity].className}`}
                      >
                        {item.nameTr}
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Right: Wardrobe Catalog */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            <div role="group" aria-label="Kıyafet türüne göre süz" className="flex flex-wrap gap-2">
              {SLOT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={slotFilter === tab.id}
                  onClick={() => setSlotFilter(tab.id)}
                  className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
                    slotFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white/[0.07] text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {t(tab.key)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => {
                const rarity = RARITY_META[item.rarity]
                const isOwned = user.ownedWardrobe.includes(item.id)
                const isEquipped = equippedSet.has(item.id)
                const lock = appActions.isItemUnlocked(item)
                const missingCoin = Math.max(0, item.price.coin - user.coin)

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex flex-col gap-2.5 rounded-2xl border bg-white/[0.04] p-2.5 ${
                      isEquipped ? 'ring-2 ring-emerald-400/70' : ''
                    }`}
                    style={{ borderColor: `${rarity.color}66` }}
                  >
                    <div
                      className="item-stage flex h-28 w-full items-center justify-center rounded-xl border border-white/10"
                      style={{ '--stage': rarity.color } as CSSProperties}
                    >
                      <img
                        src={`/models/thumbs/wardrobe/${item.id}.png`}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className="h-24 w-24 object-contain"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-medium">
                      <span style={{ color: rarity.textColor }}>{rarity.labelTr}</span>
                      {item.style > 0 && (
                        <span className="tabular-nums text-indigo-200">+{item.style} Stil</span>
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 className="text-sm font-bold capitalize leading-snug text-white">
                        {item.nameTr}
                      </h3>
                      <p className="text-xs text-slate-300">{item.nameEn}</p>
                    </div>

                    {!isOwned && (
                      <p className="flex flex-wrap items-center gap-x-2 text-sm">
                        <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-amber-300">
                          <Coins className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          {item.price.coin}
                          <span className="sr-only">Coin</span>
                        </span>
                        {!lock.unlocked ? (
                          <span className="inline-flex items-start gap-1 text-xs text-amber-200">
                            <Lock className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                            {lock.reason}
                          </span>
                        ) : (
                          missingCoin > 0 && (
                            <span className="text-xs text-rose-300">{missingCoin} eksik</span>
                          )
                        )}
                      </p>
                    )}

                    {isEquipped ? (
                      <span className="inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-emerald-300">
                        <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {t('wardrobe.equipped')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isOwned && (!lock.unlocked || missingCoin > 0)}
                        onClick={() => handleSelectItem(item)}
                        aria-label={`${item.nameTr}: ${isOwned ? t('wardrobe.equip') : lock.unlocked ? t('shop.buy') : 'locked'}`}
                        className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-300 ${
                          isOwned
                            ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                            : 'bg-white text-[#0b101b] hover:bg-slate-200'
                        }`}
                      >
                        {isOwned ? t('wardrobe.equip') : lock.unlocked ? t('shop.buy') : '🔒'}
                      </button>
                    )}
                  </motion.article>
                )
              })}
            </div>
          </section>
        </div>
      </main>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-5 flex justify-center"
        style={{ zIndex: 'var(--z-modal)' }}
      >
        {notice && (
          <p
            className={`hud-glass-strong rounded-2xl px-5 py-3 text-sm font-semibold first-letter:uppercase ${
              notice.ok ? 'text-emerald-200' : 'text-rose-200'
            }`}
          >
            {notice.text}
          </p>
        )}
      </div>
      <OpenLicenseFooter />
    </div>
  )
}
