import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Check, Coins, Lock, Shirt, Sparkles } from 'lucide-react'
import type { WardrobeItem } from '@/types'
import { AvatarPreview } from '@/three'
import { RARITY_META } from '@/styles/tailwind-theme'
import { getWardrobeItems } from '@/ui/contentLoader'
import { appActions, computeWardrobeStyleScore, useAppStore } from '@/ui/appStore'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter } from '@/ui/OpenLicenseFooter'

type SlotFilter = 'all' | WardrobeItem['slot']

const SLOT_TABS: { id: SlotFilter; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'hair', label: 'Saç' },
  { id: 'top', label: 'Üst' },
  { id: 'bottom', label: 'Alt' },
  { id: 'shoes', label: 'Ayakkabı' },
  { id: 'accessory', label: 'Aksesuar' },
]

export function WardrobePage() {
  const { user } = useAppStore()
  const catalog = useMemo(() => getWardrobeItems(), [])
  const [slotFilter, setSlotFilter] = useState<SlotFilter>('all')
  const [pose, setPose] = useState<'idle' | 'solving'>('idle')
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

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
        <header className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/12 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-violet-200">
              <Shirt className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>3D Avatar Dolabı</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white font-[var(--font-heading)]">
              Karakterini Özelleştir
            </h1>
            <p className="text-sm text-slate-300">
              Kıyafetler tüm odalarda diğer oyunculara anlık görünür ve kıyaslamada Stil Puanı
              kazandırır.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-4 py-2 text-xs font-bold text-indigo-200 font-[var(--font-mono)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              Stil Puanı: {styleScore}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 font-[var(--font-mono)]">
              <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
              {user.coin} Coin
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Live 3D Avatar Preview */}
          <section className="lg:col-span-5">
            <div className="sticky top-28 rounded-[2rem] border border-white/10 bg-white/[0.04] p-2">
              <div className="rounded-[calc(2rem-0.5rem)] bg-[#101727] p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Canlı 3D</p>
                    <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                      {user.displayName}
                    </h2>
                  </div>
                  <div className="flex rounded-full border border-white/12 bg-white/[0.04] p-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPose('idle')}
                      className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                        pose === 'idle' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                      }`}
                    >
                      Rahat
                    </button>
                    <button
                      type="button"
                      onClick={() => setPose('solving')}
                      className={`rounded-full px-3 py-1 font-medium cursor-pointer ${
                        pose === 'solving' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                      }`}
                    >
                      Çalışıyor
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b101b]">
                  <AvatarPreview avatar={user.avatar} status={pose} className="h-80 w-full" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(equippedSet).map((id) => {
                    const item = catalog.find((c) => c.id === id)
                    if (!item) return null
                    return (
                      <span
                        key={id}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] capitalize ${RARITY_META[item.rarity].className}`}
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {SLOT_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSlotFilter(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      slotFilter === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {notice && (
                <span
                  className={`text-xs font-medium ${
                    notice.ok ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {notice.text}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {filtered.map((item) => {
                const rarity = RARITY_META[item.rarity]
                const isOwned = user.ownedWardrobe.includes(item.id)
                const isEquipped = equippedSet.has(item.id)
                const lock = appActions.isItemUnlocked(item)
                const canAfford = user.coin >= item.price.coin

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${rarity.className}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-current/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                          {rarity.labelTr}
                        </span>
                        <span className="text-xs font-bold text-indigo-200 font-[var(--font-mono)]">
                          +{item.style} Stil
                        </span>
                      </div>
                      <div className="flex h-24 w-full items-center justify-center rounded-xl border border-white/10 bg-[#0b101b]/90 p-2">
                        <img
                          src={`/models/thumbs/wardrobe/${item.id}.png`}
                          alt={item.nameTr}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                          className="h-20 w-20 object-contain"
                        />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white font-[var(--font-heading)] capitalize">
                          {item.nameTr}
                        </h3>
                        <p className="text-xs text-slate-300/80">{item.nameEn}</p>
                      </div>
                      {!lock.unlocked && (
                        <p className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-black/35 px-2.5 py-1.5 text-[11px] text-amber-200">
                          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                          <span>{lock.reason}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-xs font-bold text-amber-300 font-[var(--font-mono)]">
                        {item.price.coin === 0 ? 'Ücretsiz' : `${item.price.coin} Coin`}
                      </span>

                      {isEquipped ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                          <Check className="h-3 w-3" strokeWidth={2} />
                          Üzerinde
                        </span>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => handleSelectItem(item)}
                          className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                        >
                          Giy
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!lock.unlocked || !canAfford}
                          onClick={() => handleSelectItem(item)}
                          className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#0b101b] hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                        >
                          {!lock.unlocked ? 'Kilitli' : 'Satın Al'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </section>
        </div>
      </main>
      <OpenLicenseFooter />
    </div>
  )
}
