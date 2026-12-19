import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check,
  Coins,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'
import type { AreaDef, ItemDef, Rarity } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { appActions, useAppStore } from './appStore'

interface ShopDrawerProps {
  open: boolean
  areaDef: AreaDef
  onClose: () => void
  onItemPlaced: (itemId: string) => void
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

export function ShopDrawer({ open, areaDef, onClose, onItemPlaced }: ShopDrawerProps) {
  const state = useAppStore()
  const userArea = state.areas[areaDef.id]
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all')
  const [placingItem, setPlacingItem] = useState<ItemDef | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const filteredItems = useMemo(() => {
    const list =
      rarityFilter === 'all'
        ? areaDef.items
        : areaDef.items.filter((i) => i.rarity === rarityFilter)
    return list
  }, [areaDef.items, rarityFilter])

  const placedItemIds = useMemo(
    () => new Set(Object.values(userArea.placed)),
    [userArea.placed],
  )

  function getCompatibleSlots(item: ItemDef) {
    const matching = areaDef.slots.filter((slot) => slot.accepts.includes(item.category))
    return matching.length > 0 ? matching : areaDef.slots.slice(0, 4)
  }

  function handleBuy(item: ItemDef) {
    const result = appActions.buyAreaItem(areaDef.id, item)
    if (!result.ok) {
      setNotice({ ok: false, text: result.error ?? 'Satın alma başarısız.' })
      return
    }
    setNotice({ ok: true, text: `${item.nameTr} alındı! Şimdi bir slota yerleştir.` })
    setPlacingItem(item)
  }

  function handlePlaceInSlot(item: ItemDef, slotId: string) {
    appActions.placeAreaItem(areaDef.id, slotId, item.id)
    onItemPlaced(item.id)
    setPlacingItem(null)
    setNotice({ ok: true, text: `${item.nameTr} yerleştirildi (+${item.power} Güç)!` })
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong flex max-h-[86dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-white font-[var(--font-heading)]">
                    {areaDef.name} Mağazası
                  </h2>
                  <p className="text-xs text-slate-400">
                    Eşya satın al, slota yerleştir ve Güç Skorunu anında yükselt
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/12 px-3 py-1 text-xs font-bold text-amber-200 font-[var(--font-mono)] tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
                  {state.user.coin} Coin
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-6 py-3">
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

            {/* Slot Picker Banner (when placing an item) */}
            {placingItem && (
              <div className="border-b border-indigo-400/30 bg-indigo-500/15 px-6 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-semibold text-indigo-100 flex items-center gap-1.5">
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
                        onClick={() => handlePlaceInSlot(placingItem, slot.id)}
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

            {/* Item Grid */}
            <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
                const rarity = RARITY_META[item.rarity]
                const isOwned = userArea.owned.includes(item.id)
                const isPlaced = placedItemIds.has(item.id)
                const lock = appActions.isItemUnlocked(item)
                const canAfford =
                  state.user.coin >= item.price.coin &&
                  userArea.tokens >= item.price.areaToken

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${rarity.className}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-current/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                          {rarity.labelTr}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 font-[var(--font-mono)]">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />+{item.power}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-white font-[var(--font-heading)] capitalize">
                          {item.nameTr}
                        </h3>
                        <p className="text-[11px] text-slate-300/80">{item.nameEn}</p>
                      </div>

                      {item.effect && (
                        <span className="inline-block rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          {formatEffectBadge(item.effect)}
                        </span>
                      )}

                      {!lock.unlocked && (
                        <p className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-black/35 px-2.5 py-1.5 text-[11px] text-amber-200">
                          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                          <span>{lock.reason}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <div className="flex flex-col text-[11px] font-[var(--font-mono)]">
                        <span className="text-amber-300">{item.price.coin} Coin</span>
                        {item.price.areaToken > 0 && (
                          <span className="text-cyan-300">
                            {item.price.areaToken} {areaDef.tokenName}
                          </span>
                        )}
                      </div>

                      {isPlaced ? (
                        <button
                          type="button"
                          onClick={() => setPlacingItem(item)}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                        >
                          <Check className="h-3 w-3" strokeWidth={2} />
                          <span>Yerleştirildi</span>
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => setPlacingItem(item)}
                          className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                        >
                          Yerleştir
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!lock.unlocked || !canAfford}
                          onClick={() => handleBuy(item)}
                          className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#0b101b] transition-opacity hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                        >
                          {!lock.unlocked ? 'Kilitli' : 'Satın Al'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
