import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  Check,
  Eye,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { AreaDef, ItemDef, Rarity, UserArea } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { isItemUnlocked } from '@/game/economy'
import { appActions, useAppStore } from './appStore'
import { useI18n } from './i18n'
import { ShopItemPreview } from './ShopItemPreview'

interface ShopDrawerProps {
  open: boolean
  areaDef: AreaDef
  userArea?: UserArea
  userCoin?: number
  onBuyItem?: (item: ItemDef) => Promise<{ ok: boolean; error?: string }>
  onPlaceItem?: (slotId: string, item: ItemDef) => Promise<{ ok: boolean; error?: string }>
  onClose: () => void
  onItemPlaced: (itemId: string) => void
  onTryInRoom: (item: ItemDef, slotId: string) => void
}

const RARITY_FILTER_KEYS = [
  { id: 'all', key: 'shop.all' },
  { id: 'common', key: 'shop.rarity.common' },
  { id: 'rare', key: 'shop.rarity.rare' },
  { id: 'epic', key: 'shop.rarity.epic' },
  { id: 'legendary', key: 'shop.rarity.legendary' },
] as const

function formatEffectBadge(effect: NonNullable<ItemDef['effect']>): string {
  switch (effect.type) {
    case 'tokenBoost':
      return `+%${Math.round(effect.value * 100)} Alan Jetonu`
    case 'extraTime':
      return `+${effect.value} sn Süre`
    case 'dailyHint':
      return `Günde +${effect.value} İpucu`
    case 'streakShield':
      return `${effect.value}x Seri Koruması`
  }
}

/** `counter-right` → `Counter right`: slot adları İngilizce kalır, teknik yazımı kalkar. */
export function slotLabel(id: string): string {
  const text = id.replace(/-/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function PriceTag({
  item,
  tokenName,
}: {
  item: ItemDef
  tokenName: string
}) {
  if (item.price.coin === 0 && item.price.areaToken === 0) {
    return <span className="font-semibold text-emerald-300">Ücretsiz</span>
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 font-semibold tabular-nums">
      <span className="inline-flex items-center gap-1 text-white">
        {item.price.coin}
        <span className="font-normal text-white/60">coin</span>
      </span>
      {item.price.areaToken > 0 && (
        <span className="inline-flex items-center gap-1 text-white/75">
          {item.price.areaToken}
          <span className="font-normal text-white/60">{tokenName}</span>
        </span>
      )}
    </span>
  )
}

export function ShopDrawer({
  open,
  areaDef,
  userArea: externalArea,
  userCoin: externalCoin,
  onBuyItem,
  onPlaceItem,
  onClose,
  onItemPlaced,
  onTryInRoom,
}: ShopDrawerProps) {
  const state = useAppStore()
  const { t } = useI18n()
  const userArea = externalArea ?? state.areas[areaDef.id]
  const coinBalance = externalCoin ?? state.user.coin
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [placingItem, setPlacingItem] = useState<ItemDef | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  // lg altında liste ve ayrıntı aynı yeri paylaşır; lg ve üstünde ikisi yan yana görünür.
  const [detailOpen, setDetailOpen] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const escapeRef = useRef<() => void>(() => {})

  useEffect(() => {
    escapeRef.current = () => {
      if (placingItem) setPlacingItem(null)
      else if (detailOpen && !window.matchMedia('(min-width: 1024px)').matches) setDetailOpen(false)
      else onClose()
    }
  })

  // Pencere açılınca odak içeri girer, Tab içeride döner, kapanınca açan düğmeye geri gider.
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()

    function onKeyDown(e: KeyboardEvent) {
      const dialog = dialogRef.current
      if (!dialog) return
      if (e.key === 'Escape') {
        e.preventDefault()
        escapeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter(
        (el) => el.offsetParent !== null,
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      const outside = !dialog.contains(active) || active === dialog
      if (e.shiftKey && (outside || active === first)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (outside || active === last)) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [open])

  const filteredItems = useMemo(() => {
    return rarityFilter === 'all'
      ? areaDef.items
      : areaDef.items.filter((i) => i.rarity === rarityFilter)
  }, [areaDef.items, rarityFilter])

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return filteredItems[0] ?? null
    return (
      areaDef.items.find((i) => i.id === selectedItemId) ?? filteredItems[0] ?? null
    )
  }, [areaDef.items, filteredItems, selectedItemId])

  const ownedSet = useMemo(() => new Set(userArea.owned), [userArea.owned])
  const placedItemIds = useMemo(
    () => new Set(Object.values(userArea.placed)),
    [userArea.placed],
  )

  // Upgrade chain lookup: group items by variantOf (or self id if root)
  const upgradeChains = useMemo(() => {
    const map = new Map<string, ItemDef[]>()
    for (const item of areaDef.items) {
      const root = item.variantOf ?? item.id
      const list = map.get(root) ?? []
      list.push(item)
      map.set(root, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.tier ?? 1) - (b.tier ?? 1))
    }
    return map
  }, [areaDef.items])

  function getUpgradeBadge(item: ItemDef): { label: string; isNext: boolean } | null {
    const root = item.variantOf ?? item.id
    const chain = upgradeChains.get(root)
    if (!chain || chain.length < 2) return null

    const idx = chain.findIndex((c) => c.id === item.id)
    if (idx <= 0) {
      return item.tier ? { label: `Seviye ${item.tier}`, isNext: false } : null
    }
    const prevItem = chain[idx - 1]
    if (!ownedSet.has(item.id) && ownedSet.has(prevItem.id)) {
      return { label: 'Sonraki seviye', isNext: true }
    }
    return { label: `Seviye ${item.tier ?? idx + 1}`, isNext: false }
  }

  function getVocabForItem(item: ItemDef) {
    const byId = areaDef.vocabulary.find((v) => v.itemId === item.id)
    if (byId) return byId
    const lowerEn = item.nameEn.toLowerCase()
    return (
      areaDef.vocabulary.find(
        (v) =>
          v.en.toLowerCase() === lowerEn ||
          lowerEn.includes(v.en.toLowerCase()) ||
          v.en.toLowerCase().includes(lowerEn),
      ) ?? null
    )
  }

  function getCompatibleSlots(item: ItemDef) {
    const matching = areaDef.slots.filter((slot) => slot.accepts.includes(item.category))
    return matching
  }

  // The same check the purchase itself makes, so an open item never turns out to be locked.
  function lockOf(item: ItemDef): { unlocked: boolean; reason?: string } {
    if (isItemUnlocked(state.user, userArea, item)) return { unlocked: true }
    const need = item.unlock!
    return {
      unlocked: false,
      reason:
        need.type === 'streak'
          ? `${need.value} gün seri gerekir (şu an ${state.user.streak})`
          : `bu odada ${need.value} senaryo bitir (şu an ${userArea.completedScenarios.length})`,
    }
  }

  async function once(work: () => Promise<void>) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      await work()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function handleBuy(item: ItemDef) {
    const result = onBuyItem
      ? await onBuyItem(item)
      : appActions.buyAreaItem(areaDef.id, item)
    if (!result.ok) {
      setNotice({ ok: false, text: result.error ?? 'Satın alma başarısız.' })
      return
    }
    // With a single suitable place there is nothing to choose.
    const places = getCompatibleSlots(item)
    if (places.length === 1 && !userArea.placed[places[0].id]) return handlePlaceInSlot(item, places[0].id)
    setNotice({ ok: true, text: `${item.nameTr} alındı. Şimdi yerini seç.` })
    setPlacingItem(item)
  }

  async function handlePlaceInSlot(item: ItemDef, slotId: string) {
    if (onPlaceItem) {
      const res = await onPlaceItem(slotId, item)
      if (!res.ok) {
        setNotice({ ok: false, text: res.error ?? 'Yerleştirme başarısız.' })
        return
      }
    } else {
      appActions.placeAreaItem(areaDef.id, slotId, item.id)
    }
    onItemPlaced(item.id)
    setPlacingItem(null)
    setNotice({ ok: true, text: `${item.nameTr} odana yerleşti, +${item.power} güç.` })
  }

  function handleTryItem(item: ItemDef) {
    const slots = getCompatibleSlots(item)
    const emptySlot = slots.find((s) => !userArea.placed[s.id])
    const targetSlot = emptySlot ?? slots[0]
    if (!targetSlot) {
      setNotice({ ok: false, text: 'Bu eşya için uygun slot bulunamadı.' })
      return
    }
    onTryInRoom(item, targetSlot.id)
    onClose()
  }

  const selectedVocab = selectedItem ? getVocabForItem(selectedItem) : null
  const selectedLock = selectedItem ? lockOf(selectedItem) : null
  const selectedOwned = selectedItem ? ownedSet.has(selectedItem.id) : false
  const selectedPlaced = selectedItem ? placedItemIds.has(selectedItem.id) : false
  const selectedUpgrade = selectedItem ? getUpgradeBadge(selectedItem) : null
  const missingCoin = Math.max(0, (selectedItem?.price.coin ?? 0) - coinBalance)
  const missingToken = Math.max(0, (selectedItem?.price.areaToken ?? 0) - userArea.tokens)
  const selectedCanAfford = missingCoin === 0 && missingToken === 0

  function selectItem(id: string) {
    setSelectedItemId(id)
    setPlacingItem(null)
    setNotice(null)
    setDetailOpen(true)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-5"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="shop-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl text-slate-100 outline-none sm:h-[90dvh] sm:rounded-3xl"
          >
            {/* Başlık + bakiye */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <h2 id="shop-title" className="truncate text-2xl font-semibold tracking-tight text-white">
                  {areaDef.name} · {t('shop.title')}
                </h2>
              </div>

              <div className="flex items-center gap-5 max-sm:order-last max-sm:w-full">
                <span className="whitespace-nowrap text-base font-semibold tabular-nums text-white">
                  {coinBalance} Coin
                </span>
                <span className="whitespace-nowrap text-base font-semibold tabular-nums text-white">
                  {userArea.tokens} {areaDef.tokenName}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Mağazayı kapat"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.07] text-slate-200 transition-colors hover:bg-white/15"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="relative grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
              {/* Liste */}
              <div
                className={`min-h-0 flex-col lg:col-span-7 lg:flex ${detailOpen ? 'hidden' : 'flex'}`}
              >
                <div
                  role="group"
                  aria-label="Nadirliğe göre süz"
                  className="flex flex-wrap gap-2 px-4 pb-1 pt-4 sm:px-6"
                >
                  {RARITY_FILTER_KEYS.map((f) => {
                    const count =
                      f.id === 'all'
                        ? areaDef.items.length
                        : areaDef.items.filter((i) => i.rarity === f.id).length
                    const active = rarityFilter === f.id
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRarityFilter(f.id)}
                        className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#14102a]'
                            : 'bg-white/[0.07] text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        {t(f.key)}
                        <span className={`tabular-nums ${active ? 'opacity-60' : 'text-slate-400'}`}>
                          {count}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-2 gap-3 overflow-y-auto px-4 pb-6 pt-3 sm:grid-cols-3 sm:px-6 lg:grid-cols-2 xl:grid-cols-3">
                  {filteredItems.map((item) => {
                    const rarity = RARITY_META[item.rarity]
                    const isSelected = selectedItem?.id === item.id
                    const lock = lockOf(item)
                    const upgrade = getUpgradeBadge(item)

                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectItem(item.id)}
                        className={`group flex cursor-pointer flex-col gap-2.5 rounded-2xl border bg-white/[0.04] p-2.5 text-start transition-colors duration-200 hover:bg-white/[0.09] ${
                          isSelected ? 'lg:ring-2 lg:ring-white/70' : ''
                        }`}
                        style={{ borderColor: `${rarity.color}66` }}
                      >
                        <ShopItemPreview item={item} size="card" />

                        <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium">
                          <span style={{ color: rarity.textColor }}>{rarity.labelTr}</span>
                          {upgrade && (
                            <span className={upgrade.isNext ? 'text-emerald-300' : 'text-slate-400'}>
                              {upgrade.label}
                            </span>
                          )}
                        </div>

                        <div className="flex-1">
                          <h3 className="text-sm font-bold capitalize leading-snug text-white">
                            {item.nameTr}
                          </h3>
                          <p className="text-xs text-slate-300">{item.nameEn}</p>
                        </div>

                        <div className="flex min-h-5 items-center justify-between gap-2 text-sm">
                          {placedItemIds.has(item.id) ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                              <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                              Takılı
                            </span>
                          ) : ownedSet.has(item.id) ? (
                            <span className="font-medium text-white/80">Sende var</span>
                          ) : (
                            <PriceTag item={item} tokenName={areaDef.tokenName} />
                          )}
                          {!lock.unlocked && (
                            <span className="text-amber-300">
                              <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              <span className="sr-only">Kilitli</span>
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Ayrıntı: kaydırılan içerik + altta sabit eylem çubuğu */}
              <div
                className={`min-h-0 flex-col border-white/10 bg-black/25 lg:col-span-5 lg:flex lg:border-s ${
                  detailOpen ? 'flex' : 'hidden'
                }`}
              >
                {selectedItem ? (
                  <>
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                      <button
                        type="button"
                        onClick={() => setDetailOpen(false)}
                        className="-ms-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-2 text-sm font-medium text-slate-200 hover:text-white lg:hidden"
                      >
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                        Tüm eşyalar
                      </button>

                      <ShopItemPreview item={selectedItem} size="detail" key={selectedItem.id} />

                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-bold capitalize text-white">
                            {selectedItem.nameTr}
                          </h3>
                          <p className="text-base text-white/80">{selectedItem.nameEn}</p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-bold tabular-nums text-emerald-200">
                          <ShieldCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          <bdi dir="ltr">+{selectedItem.power}</bdi> Güç
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium">
                        <span style={{ color: RARITY_META[selectedItem.rarity].textColor }}>
                          {RARITY_META[selectedItem.rarity].labelTr}
                        </span>
                        {selectedUpgrade && (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              selectedUpgrade.isNext ? 'text-emerald-300' : 'text-slate-300'
                            }`}
                          >
                            <ArrowUpCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                            {selectedUpgrade.label}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 rounded-2xl bg-white/[0.05] p-4">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                          <BookOpen className="h-4 w-4 text-white/80" strokeWidth={1.5} aria-hidden="true" />
                          Örnek cümle
                        </p>
                        <p lang="en" dir="ltr" className="text-base leading-relaxed text-white">
                          {selectedVocab
                            ? selectedVocab.example
                            : `I placed a new ${selectedItem.nameEn.toLowerCase()} in my ${areaDef.nameEn.toLowerCase()}.`}
                        </p>
                        {selectedVocab && (
                          <p className="text-sm text-slate-300">
                            {selectedVocab.en} = {selectedVocab.tr}
                          </p>
                        )}
                      </div>

                      {selectedItem.effect && (
                        <p className="rounded-2xl bg-emerald-500/12 px-4 py-3 text-sm font-semibold text-emerald-200">
                          Özel bonus: {formatEffectBadge(selectedItem.effect)}
                        </p>
                      )}

                      {selectedLock && !selectedLock.unlocked && (
                        <p className="flex items-center gap-2 rounded-2xl bg-amber-500/12 px-4 py-3 text-sm text-amber-200">
                          <Lock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                          Kilidi açmak için: {selectedLock.reason}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 space-y-3 border-t border-white/10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
                      <p
                        role="status"
                        className={`text-sm font-medium first-letter:uppercase empty:hidden ${
                          notice?.ok ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {notice?.text}
                      </p>

                      {placingItem ? (
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                              <MapPin className="h-4 w-4 text-white/80" strokeWidth={1.5} aria-hidden="true" />
                              Nereye koyalım?
                            </p>
                            <button
                              type="button"
                              onClick={() => setPlacingItem(null)}
                              className="min-h-11 cursor-pointer px-2 text-sm text-slate-300 hover:text-white"
                            >
                              Vazgeç
                            </button>
                          </div>
                          <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto p-0.5">
                            {getCompatibleSlots(placingItem).map((slot) => {
                              const occupiedItem = areaDef.items.find(
                                (i) => i.id === userArea.placed[slot.id],
                              )
                              return (
                                <button
                                  key={slot.id}
                                  type="button"
                                  data-slot={slot.id}
                                  disabled={busy}
                                  onClick={() => void once(() => handlePlaceInSlot(placingItem, slot.id))}
                                  className="min-h-11 cursor-pointer rounded-xl bg-white/10 px-4 py-1.5 text-start text-sm font-semibold text-white transition-colors hover:bg-white/15"
                                >
                                  {slotLabel(slot.id)}
                                  {occupiedItem && (
                                    <span className="block text-xs font-normal text-amber-200">
                                      {occupiedItem.id === placingItem.id
                                        ? 'Şu an burada'
                                        : `${occupiedItem.nameTr} kalkar`}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ) : (
                        <>
                          {!selectedOwned && (
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-base">
                              <PriceTag item={selectedItem} tokenName={areaDef.tokenName} />
                              {selectedLock?.unlocked && !selectedCanAfford && (
                                <span className="text-sm text-rose-300">
                                  {[
                                    missingCoin > 0 && `${missingCoin} Coin`,
                                    missingToken > 0 && `${missingToken} ${areaDef.tokenName}`,
                                  ]
                                    .filter(Boolean)
                                    .join(' ve ')}{' '}
                                  eksik, görev çözerek kazan
                                </span>
                              )}
                            </div>
                          )}
                          <div className="flex gap-2.5">
                            {/* Yalnız yerelde gösterir, odaya yazmaz */}
                            <button
                              type="button"
                              onClick={() => handleTryItem(selectedItem)}
                              className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                            >
                              <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              {t('shop.tryInRoom')}
                            </button>
                            {selectedOwned ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setNotice(null)
                                  setPlacingItem(selectedItem)
                                }}
                                className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-white px-4 text-sm font-semibold text-[#14102a] transition-colors hover:bg-white/85"
                              >
                                {selectedPlaced ? t('shop.placed') : t('shop.place')}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy || !selectedLock?.unlocked || !selectedCanAfford}
                                onClick={() => void once(() => handleBuy(selectedItem))}
                                className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-white px-4 text-sm font-bold text-[#14102a] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-300"
                              >
                                {!selectedLock?.unlocked
                                  ? 'Kilitli'
                                  : busy
                                    ? 'Alınıyor…'
                                    : selectedCanAfford
                                    ? t('shop.buy')
                                    : 'Yetersiz Bakiye'}
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="p-6 text-sm text-slate-300">
                    Ayrıntısını görmek için bir eşya seç.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
