import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Check, Lock } from 'lucide-react'
import type { WardrobeItem } from '@/types'
import { wearWardrobeItem } from '@/firebase'
import { AvatarPreview } from '@/three'
import { RARITY_META } from '@/styles/tailwind-theme'
import { getWardrobeItems } from '@/ui/contentLoader'
import { appActions, computeWardrobeStyleScore, useAppStore } from '@/ui/appStore'
import { useI18n } from '@/ui/i18n'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { PageHeader, Stat, chip } from '@/ui/PageHeader'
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
  const [busy, setBusy] = useState(false)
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

  async function handleSelectItem(item: WardrobeItem) {
    const owned = user.ownedWardrobe.includes(item.id)
    if (user.authMode === 'google') {
      if (busy) return
      setBusy(true)
      try {
        await wearWardrobeItem(item, user.avatar, catalog)
        setNotice({ ok: true, text: `${item.nameTr} ${owned ? 'giyildi!' : 'satın alındı ve giyildi!'}` })
      } catch (error) {
        setNotice({ ok: false, text: error instanceof Error ? error.message : 'Satın alınamadı.' })
      } finally {
        setBusy(false)
      }
      return
    }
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
    <div className="relative min-h-[100dvh] bg-day text-slate-50">

      <DayBackdrop area="room" />
      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
        <PageHeader title={t('wardrobe.title')} lead={t('wardrobe.subtitle')}>
          <Stat value={styleScore} label={t('wardrobe.styleScore')} />
          <Stat value={user.coin} label="Coin" />
        </PageHeader>

        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Left: Live 3D Avatar Preview */}
          <section className="z-20 lg:col-span-5 max-lg:[@media(min-height:740px)]:sticky max-lg:[@media(min-height:740px)]:top-20">
            <div className="rounded-[28px] bg-[#120d20] p-3 sm:p-4 lg:sticky lg:top-28">
              <div className="flex flex-col gap-3 lg:gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="truncate text-base font-bold text-white">{user.displayName}</h2>
                  <div role="group" aria-label="Duruş" className="flex rounded-full bg-white/[0.07] p-1 text-sm">
                    <button
                      type="button"
                      aria-pressed={pose === 'idle'}
                      onClick={() => setPose('idle')}
                      className={`min-h-9 rounded-full px-3.5 font-medium cursor-pointer ${
                        pose === 'idle' ? 'bg-white text-[#14102a]' : 'text-slate-300'
                      }`}
                    >
                      {t('wardrobe.poseIdle')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={pose === 'solving'}
                      onClick={() => setPose('solving')}
                      className={`min-h-9 rounded-full px-3.5 font-medium cursor-pointer ${
                        pose === 'solving' ? 'bg-white text-[#14102a]' : 'text-slate-300'
                      }`}
                    >
                      {t('wardrobe.poseSolving')}
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-[20px] bg-black/30">
                  <AvatarPreview avatar={user.avatar} status={pose} className="h-56 w-full sm:h-64 lg:h-96" />
                </div>

                <p className="hidden px-1 pb-1 text-sm text-white/60 lg:block">
                  {catalog
                    .filter((c) => equippedSet.has(c.id))
                    .map((c) => c.nameTr)
                    .join(', ')}
                </p>
              </div>
            </div>
          </section>

          {/* Right: Wardrobe Catalog */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            <div role="group" aria-label="Kıyafet türüne göre süz" className="-mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
              {SLOT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={slotFilter === tab.id}
                  onClick={() => setSlotFilter(tab.id)}
                  className={chip(slotFilter === tab.id)}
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
                    className="flex flex-col gap-2.5"
                  >
                    <div
                      className={`item-stage flex aspect-square w-full items-center justify-center rounded-[20px] ${
                        isEquipped ? 'ring-2 ring-white ring-offset-4 ring-offset-[#0a0812]' : ''
                      }`}
                    >
                      <img
                        src={`/models/thumbs/wardrobe/${item.id}.png`}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className="h-3/4 w-3/4 object-contain"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-medium">
                      <span style={{ color: rarity.textColor }}>{rarity.labelTr}</span>
                      {item.style > 0 && (
                        <span className="tabular-nums text-white/80">+{item.style} Stil</span>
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
                          {item.price.coin} coin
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
                        disabled={busy || (!isOwned && (!lock.unlocked || missingCoin > 0))}
                        onClick={() => void handleSelectItem(item)}
                        aria-label={`${item.nameTr}: ${isOwned ? t('wardrobe.equip') : lock.unlocked ? t('shop.buy') : 'locked'}`}
                        className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-300 ${
                          isOwned
                            ? 'bg-white text-[#14102a] hover:bg-white/85'
                            : 'bg-white text-[#14102a] hover:bg-slate-200'
                        }`}
                      >
                        {isOwned ? t('wardrobe.equip') : lock.unlocked ? t('shop.buy') : 'Kilitli'}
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
