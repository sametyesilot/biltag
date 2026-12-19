import { useMemo, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import type { AreaDef, ItemDef, Rarity, UserArea } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { isItemUnlocked } from '@/game/economy'
import { appActions, useAppStore } from '../appStore'
import { useI18n } from '../i18n'
import { ShopItemPreview } from '../ShopItemPreview'
import { PRIMARY, Panel, SECONDARY, Segmented } from './kit'

interface ShopPanelProps {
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

const capital = (text: string) => text.charAt(0).toLocaleUpperCase('tr') + text.slice(1)

/** `counter-right` → `Counter right`: slot adları İngilizce kalır, teknik yazımı kalkar. */
function slotLabel(id: string): string {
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
    return <span className="font-semibold text-good">Ücretsiz</span>
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 font-semibold tabular-nums">
      <span className="inline-flex items-center gap-1 text-gold">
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

export function ShopPanel({
  areaDef,
  userArea: externalArea,
  userCoin: externalCoin,
  onBuyItem,
  onPlaceItem,
  onClose,
  onItemPlaced,
  onTryInRoom,
}: ShopPanelProps) {
  const state = useAppStore()
  const { t } = useI18n()
  const userArea = externalArea ?? state.areas[areaDef.id]
  const coinBalance = externalCoin ?? state.user.coin
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [placingItem, setPlacingItem] = useState<ItemDef | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const filteredItems = useMemo(() => {
    return rarityFilter === 'all'
      ? areaDef.items
      : areaDef.items.filter((i) => i.rarity === rarityFilter)
  }, [areaDef.items, rarityFilter])

  const selectedItem = areaDef.items.find((i) => i.id === selectedItemId) ?? null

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
  }

  const actions = selectedItem && (
    <div className="space-y-3">
      <p role="status" className={`text-sm font-medium first-letter:uppercase empty:hidden ${notice?.ok ? 'text-good' : 'text-bad'}`}>
        {notice?.text}
      </p>
      {placingItem ? (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Nereye koyalım?</p>
            <button type="button" onClick={() => setPlacingItem(null)} className="min-h-11 cursor-pointer px-2 text-sm text-white/75 hover:text-white">
              Vazgeç
            </button>
          </div>
          <div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto">
            {getCompatibleSlots(placingItem).map((slot) => {
              const occupiedItem = areaDef.items.find((i) => i.id === userArea.placed[slot.id])
              return (
                <button
                  key={slot.id}
                  type="button"
                  data-slot={slot.id}
                  disabled={busy}
                  onClick={() => void once(() => handlePlaceInSlot(placingItem, slot.id))}
                  className={`${SECONDARY} flex-col items-start gap-0 py-2 text-start`}
                >
                  {slotLabel(slot.id)}
                  {occupiedItem && (
                    <span className="text-xs font-normal text-white/75">
                      {occupiedItem.id === placingItem.id ? 'Şu an burada' : `${occupiedItem.nameTr} kalkar`}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <>
          {!selectedOwned && selectedLock?.unlocked && !selectedCanAfford && (
            <p className="text-sm text-white/75">
              {[missingCoin > 0 && `${missingCoin} coin`, missingToken > 0 && `${missingToken} ${areaDef.tokenName}`]
                .filter(Boolean)
                .join(' ve ')}{' '}
              eksik. Görev çözerek kazanabilirsin.
            </p>
          )}
          <div className="flex gap-2">
            {/* Yalnız yerelde gösterir, odaya yazmaz */}
            <button type="button" onClick={() => handleTryItem(selectedItem)} className={`${SECONDARY} flex-1`}>
              {t('shop.tryInRoom')}
            </button>
            {selectedOwned ? (
              <button
                type="button"
                onClick={() => {
                  setNotice(null)
                  setPlacingItem(selectedItem)
                }}
                className={`${PRIMARY} flex-1`}
              >
                {selectedPlaced ? 'Yerini değiştir' : t('shop.place')}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !selectedLock?.unlocked || !selectedCanAfford}
                onClick={() => void once(() => handleBuy(selectedItem))}
                className={`${PRIMARY} flex-1`}
              >
                {!selectedLock?.unlocked ? 'Kilitli' : busy ? 'Alınıyor…' : selectedCanAfford ? t('shop.buy') : 'Yetersiz bakiye'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )

  if (selectedItem) {
    return (
      <Panel
        key="item"
        title={capital(selectedItem.nameTr)}
        subtitle={selectedItem.nameEn}
        closeLabel="Mağazayı kapat"
        onClose={onClose}
        onBack={() => (placingItem ? setPlacingItem(null) : setSelectedItemId(null))}
        footer={actions}
      >
        <ShopItemPreview item={selectedItem} size="detail" key={selectedItem.id} />
        <div className="mt-4 text-lg">
          {selectedOwned ? (
            <span className="font-semibold text-good">{selectedPlaced ? 'Odanda duruyor' : 'Sende var'}</span>
          ) : (
            <PriceTag item={selectedItem} tokenName={areaDef.tokenName} />
          )}
        </div>
        {selectedLock && !selectedLock.unlocked && (
          <p className="mt-3 flex gap-2 text-sm text-gold">
            <Lock className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            Kilidi açmak için {selectedLock.reason}
          </p>
        )}
        <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-sm">
          {[
            ['Güç', `+${selectedItem.power}`],
            ['Nadirlik', RARITY_META[selectedItem.rarity].labelTr],
            selectedUpgrade && ['Yükseltme', selectedUpgrade.label],
            selectedItem.effect && ['Bonus', formatEffectBadge(selectedItem.effect)],
          ].map(
            (row) =>
              row && (
                <div key={row[0]} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-white/65">{row[0]}</dt>
                  <dd className="font-medium">{row[1]}</dd>
                </div>
              ),
          )}
        </dl>
        <p lang="en" className="mt-4 text-base leading-relaxed">
          {selectedVocab
            ? selectedVocab.example
            : `I placed a new ${selectedItem.nameEn.toLowerCase()} in my ${areaDef.nameEn.toLowerCase()}.`}
        </p>
        {selectedVocab && (
          <p className="text-sm text-white/65">
            {selectedVocab.en}: {selectedVocab.tr}
          </p>
        )}
      </Panel>
    )
  }

  return (
    <Panel
      key="list"
      title={t('shop.title')}
      subtitle={`${coinBalance} coin, ${userArea.tokens} ${areaDef.tokenName}`}
      closeLabel="Mağazayı kapat"
      onClose={onClose}
      toolbar={
        <div className="overflow-x-auto">
          <Segmented
            label="Nadirliğe göre süz"
            options={RARITY_FILTER_KEYS.map((f) => ({ id: f.id, label: t(f.key) }))}
            value={rarityFilter}
            onChange={setRarityFilter}
          />
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-5">
        {filteredItems.map((item) => {
          const rarity = RARITY_META[item.rarity]
          const lock = lockOf(item)
          return (
            <button
              key={item.id}
              type="button"
              data-item={item.id}
              onClick={() => selectItem(item.id)}
              className="group flex cursor-pointer flex-col rounded-lg text-start"
            >
              <ShopItemPreview item={item} size="card" />
              <span className="mt-2 flex items-start gap-1.5 text-sm font-semibold leading-snug">
                <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ backgroundColor: rarity.color }} />
                {capital(item.nameTr)}
                <span className="sr-only">, {rarity.labelTr}</span>
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-sm">
                {placedItemIds.has(item.id) ? (
                  <span className="text-good">Odanda</span>
                ) : ownedSet.has(item.id) ? (
                  <span className="text-good">Sende var</span>
                ) : (
                  <>
                    {!lock.unlocked && <Lock aria-label="Kilitli" className="size-3.5 text-white/65" strokeWidth={2} />}
                    <PriceTag item={item} tokenName={areaDef.tokenName} />
                  </>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}
