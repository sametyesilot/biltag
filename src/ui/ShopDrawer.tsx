import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpCircle,
  BookOpen,
  Check,
  Coins,
  Eye,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'
import type { AreaDef, ItemDef, Rarity, UserArea } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { appActions, useAppStore } from './appStore'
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

const RARITY_FILTERS: { id: 'all' | Rarity; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'common', label: 'Sıradan' },
  { id: 'rare', label: 'Nadir' },
  { id: 'epic', label: 'Epik' },
  { id: 'legendary', label: 'Efsanevi' },
]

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
  const userArea = externalArea ?? state.areas[areaDef.id]
  const coinBalance = externalCoin ?? state.user.coin
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [placingItem, setPlacingItem] = useState<ItemDef | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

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
    return matching.length > 0 ? matching : areaDef.slots.slice(0, 4)
  }

  async function handleBuy(item: ItemDef) {
    const result = onBuyItem
      ? await onBuyItem(item)
      : appActions.buyAreaItem(areaDef.id, item)
    if (!result.ok) {
      setNotice({ ok: false, text: result.error ?? 'Satın alma başarısız.' })
      return
    }
    setNotice({ ok: true, text: `${item.nameTr} alındı! Şimdi bir slota yerleştir.` })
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
    setNotice({ ok: true, text: `${item.nameTr} yerleştirildi (+${item.power} Güç)!` })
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
  const selectedLock = selectedItem ? appActions.isItemUnlocked(selectedItem) : null
  const selectedOwned = selectedItem ? ownedSet.has(selectedItem.id) : false
  const selectedPlaced = selectedItem ? placedItemIds.has(selectedItem.id) : false
  const selectedUpgrade = selectedItem ? getUpgradeBadge(selectedItem) : null
  const selectedCanAfford = selectedItem
    ? coinBalance >= selectedItem.price.coin &&
      userArea.tokens >= selectedItem.price.areaToken
    : false

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 flex items-center justify-center bg-black/70 p-3 sm:p-5 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong flex max-h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                    {areaDef.name} Mağazası
                  </h2>
                  <p className="text-xs text-slate-400">
                    Karta tıkla, incele, alanında dene veya satın alıp yerleştir
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/12 px-3 py-1 text-xs font-bold text-amber-200 font-[var(--font-mono)] tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
                  {coinBalance} Coin
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/12 px-3 py-1 text-xs font-bold text-cyan-200 font-[var(--font-mono)] tabular-nums">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" strokeWidth={1.5} />
                  {userArea.tokens} {areaDef.tokenName}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Mağazayı kapat"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Rarity Filter + Status Notice */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-3 sm:px-6">
              <div className="flex flex-wrap gap-1.5">
                {RARITY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRarityFilter(f.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      rarityFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {f.label}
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

            {/* Slot Picker Banner */}
            {placingItem && (
              <div className="border-b border-indigo-400/30 bg-indigo-500/15 px-5 py-3 sm:px-6">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-indigo-100">
                    <MapPin className="h-4 w-4 text-indigo-300" strokeWidth={1.5} />
                    <span>
                      &ldquo;{placingItem.nameTr}&rdquo; için yerleştirmek istediğin slotu seç:
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setPlacingItem(null)}
                    className="text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Vazgeç
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {getCompatibleSlots(placingItem).map((slot) => {
                    const occupiedId = userArea.placed[slot.id]
                    const occupiedItem = areaDef.items.find((i) => i.id === occupiedId)
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => void handlePlaceInSlot(placingItem, slot.id)}
                        className="rounded-xl border border-indigo-300/40 bg-[#0f1626] px-3.5 py-2 text-xs text-white transition-colors hover:bg-indigo-600 cursor-pointer"
                      >
                        <span className="font-[var(--font-mono)] font-semibold">{slot.id}</span>
                        {occupiedItem && (
                          <span className="ml-1.5 text-[10px] text-amber-300">
                            (Üstüne: {occupiedItem.nameTr})
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Split Body: Left Item Grid + Right Detail Inspector */}
            <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
              {/* Item Cards Grid */}
              <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2 lg:col-span-7 xl:grid-cols-3">
                {filteredItems.map((item) => {
                  const rarity = RARITY_META[item.rarity]
                  const isOwned = ownedSet.has(item.id)
                  const isPlaced = placedItemIds.has(item.id)
                  const isSelected = selectedItem?.id === item.id
                  const lock = appActions.isItemUnlocked(item)
                  const upgrade = getUpgradeBadge(item)

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className={`group flex flex-col justify-between gap-2.5 rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                        rarity.className
                      } ${
                        isSelected
                          ? 'ring-2 ring-indigo-400 scale-[1.01]'
                          : 'hover:border-white/35'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="rounded-full border border-current/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                            {rarity.labelTr}
                          </span>
                          {upgrade && (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                upgrade.isNext
                                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                                  : 'bg-white/10 text-slate-200'
                              }`}
                            >
                              <ArrowUpCircle className="h-2.5 w-2.5" strokeWidth={1.75} />
                              {upgrade.label}
                            </span>
                          )}
                        </div>

                        <ShopItemPreview item={item} size="card" />

                        <div>
                          <h3 className="truncate text-xs font-bold text-white font-[var(--font-heading)] capitalize">
                            {item.nameTr}
                          </h3>
                          <p className="truncate text-[11px] text-slate-300/80">{item.nameEn}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] font-[var(--font-mono)]">
                        <span className="text-amber-300">
                          {item.price.coin}C
                          {item.price.areaToken > 0 && (
                            <span className="ml-1 text-cyan-300">+{item.price.areaToken}J</span>
                          )}
                        </span>
                        {!lock.unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.5} />
                        ) : isPlaced ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-300">
                            <Check className="h-3 w-3" strokeWidth={2} />
                            Takılı
                          </span>
                        ) : isOwned ? (
                          <span className="text-[10px] text-indigo-300">Sahip</span>
                        ) : (
                          <span className="text-emerald-300">+{item.power}</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Detail Panel (T-10) */}
              <div className="border-t border-white/10 bg-[#0d1424]/85 p-5 overflow-y-auto lg:col-span-5 lg:border-l lg:border-t-0 flex flex-col justify-between gap-5">
                {selectedItem ? (
                  <>
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${RARITY_META[selectedItem.rarity].className}`}
                        >
                          {RARITY_META[selectedItem.rarity].labelTr}
                        </span>
                        <div className="flex items-center gap-2">
                          {selectedUpgrade && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                selectedUpgrade.isNext
                                  ? 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                                  : 'border border-white/15 bg-white/10 text-slate-200'
                              }`}
                            >
                              <ArrowUpCircle className="h-3 w-3" strokeWidth={1.5} />
                              {selectedUpgrade.label}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200 font-[var(--font-mono)]">
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />+
                            {selectedItem.power} Güç
                          </span>
                        </div>
                      </div>

                      <ShopItemPreview item={selectedItem} size="detail" />

                      <div>
                        <h3 className="text-xl font-bold text-white font-[var(--font-heading)] capitalize">
                          {selectedItem.nameTr}
                        </h3>
                        <p className="text-sm font-medium text-indigo-200">{selectedItem.nameEn}</p>
                      </div>

                      {/* Vocabulary Example Sentence */}
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-1">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <BookOpen className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} />
                          <span>Örnek Cümle</span>
                        </p>
                        {selectedVocab ? (
                          <>
                            <p className="text-xs italic text-slate-100 leading-relaxed">
                              &ldquo;{selectedVocab.example}&rdquo;
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {selectedVocab.en} = {selectedVocab.tr}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs italic text-slate-200 leading-relaxed">
                            &ldquo;I placed a new {selectedItem.nameEn.toLowerCase()} in my{' '}
                            {areaDef.nameEn.toLowerCase()}.&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Bonus & Lock Info */}
                      {selectedItem.effect && (
                        <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-200">
                          Özel Bonus: {formatEffectBadge(selectedItem.effect)}
                        </div>
                      )}

                      {selectedLock && !selectedLock.unlocked && (
                        <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200">
                          <Lock className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                          <span>Kilit açılma şartı: {selectedLock.reason}</span>
                        </div>
                      )}
                    </div>

                    {/* Price + Actions */}
                    <div className="space-y-3 border-t border-white/10 pt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Fiyat</span>
                        <div className="flex items-center gap-3 font-[var(--font-mono)] font-bold">
                          <span className="text-amber-300">{selectedItem.price.coin} Coin</span>
                          {selectedItem.price.areaToken > 0 && (
                            <span className="text-cyan-300">
                              {selectedItem.price.areaToken} {areaDef.tokenName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5">
                        {/* Try in Room (Local Only — never writes presence) */}
                        <button
                          type="button"
                          onClick={() => handleTryItem(selectedItem)}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-indigo-400/45 bg-indigo-500/15 px-4 py-2.5 text-xs font-semibold text-indigo-100 transition-colors hover:bg-indigo-500/25 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" strokeWidth={1.5} />
                          <span>Alanımda Dene</span>
                        </button>

                        {selectedPlaced ? (
                          <button
                            type="button"
                            onClick={() => setPlacingItem(selectedItem)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-4 py-2.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
                          >
                            <Check className="h-4 w-4" strokeWidth={2} />
                            <span>Slot Değiştir</span>
                          </button>
                        ) : selectedOwned ? (
                          <button
                            type="button"
                            onClick={() => setPlacingItem(selectedItem)}
                            className="inline-flex flex-1 items-center justify-center rounded-full bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                          >
                            Slota Yerleştir
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!selectedLock?.unlocked || !selectedCanAfford}
                            onClick={() => void handleBuy(selectedItem)}
                            className="inline-flex flex-1 items-center justify-center rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#0b101b] hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                          >
                            {!selectedLock?.unlocked
                              ? 'Kilitli'
                              : selectedCanAfford
                                ? 'Satın Al'
                                : 'Yetersiz Bakiye'}
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">
                    Detaylarını görmek için sol taraftan bir eşya seç.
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
