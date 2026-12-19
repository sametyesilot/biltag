import { AnimatePresence, motion } from 'motion/react'
import { Scale, ShieldCheck, Shirt, Sparkles, X } from 'lucide-react'
import type { AreaDef, Rarity, RoomPlayer } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { computeWardrobeStyleScore } from './appStore'
import { getWardrobeItems } from './contentLoader'

interface CompareModalProps {
  open: boolean
  areaDef: AreaDef
  selfPlayer: RoomPlayer
  neighbor: RoomPlayer | null
  onClose: () => void
}

function summarizeRarities(areaDef: AreaDef, placed: Record<string, string>): Record<Rarity, number> {
  const byId = new Map(areaDef.items.map((i) => [i.id, i]))
  const counts: Record<Rarity, number> = { common: 0, rare: 0, epic: 0, legendary: 0 }
  for (const itemId of Object.values(placed)) {
    const item = byId.get(itemId)
    if (item) counts[item.rarity] += 1
  }
  return counts
}

export function CompareModal({
  open,
  areaDef,
  selfPlayer,
  neighbor,
  onClose,
}: CompareModalProps) {
  if (!neighbor) return null

  const wardrobeById = new Map(getWardrobeItems().map((w) => [w.id, w]))
  const selfRarities = summarizeRarities(areaDef, selfPlayer.placed)
  const neighborRarities = summarizeRarities(areaDef, neighbor.placed)
  const selfStyle = computeWardrobeStyleScore(selfPlayer.avatar)
  const neighborStyle = computeWardrobeStyleScore(neighbor.avatar)
  const powerDiff = selfPlayer.power - neighbor.power

  const sides = [
    {
      label: 'Senin Alanın',
      player: selfPlayer,
      rarities: selfRarities,
      styleScore: selfStyle,
      accent: 'border-indigo-400/40 bg-indigo-500/10',
    },
    {
      label: `Komşu · Koltuk ${neighbor.seat + 1}`,
      player: neighbor,
      rarities: neighborRarities,
      styleScore: neighborStyle,
      accent: 'border-emerald-400/35 bg-emerald-500/10',
    },
  ]

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          style={{ zIndex: 'var(--z-modal)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong w-full max-w-2xl overflow-hidden rounded-[1.75rem] text-slate-100"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-indigo-300" strokeWidth={1.5} />
                <div>
                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    Alan Kıyaslama — {areaDef.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Güç Skoru, eşya nadirliği ve kıyafet stil puanı karşılaştırması
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Kıyaslamayı kapat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Power Delta Summary */}
            <div className="border-b border-white/8 bg-white/[0.02] px-6 py-3 text-center text-xs">
              {powerDiff > 0 ? (
                <span className="font-semibold text-emerald-300">
                  +{powerDiff} Güç Skoru öndesin!
                </span>
              ) : powerDiff < 0 ? (
                <span className="font-semibold text-amber-300">
                  {neighbor.displayName} şu an +{Math.abs(powerDiff)} Güç önde — yeni eşyayla
                  yakalayabilirsin!
                </span>
              ) : (
                <span className="font-semibold text-indigo-200">
                  Güç Skorlarınız eşit ({selfPlayer.power})!
                </span>
              )}
            </div>

            {/* Side-by-Side Columns */}
            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
              {sides.map(({ label, player, rarities, styleScore, accent }) => {
                const placedCount = Object.keys(player.placed).length
                const outfitItems = [player.avatar.hair, ...player.avatar.outfitIds]
                  .map((id) => wardrobeById.get(id))
                  .filter(Boolean)

                return (
                  <div
                    key={label}
                    className={`flex flex-col gap-4 rounded-2xl border p-4 ${accent}`}
                  >
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">{label}</p>
                      <h3 className="text-lg font-bold text-white font-[var(--font-heading)]">
                        {player.displayName}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-white/10 bg-[#0b101b]/80 p-3">
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} />
                          Güç Skoru
                        </span>
                        <p className="mt-1 text-xl font-bold text-emerald-300 font-[var(--font-mono)] tabular-nums">
                          {player.power}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#0b101b]/80 p-3">
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Shirt className="h-3.5 w-3.5 text-indigo-300" strokeWidth={1.5} />
                          Stil Puanı
                        </span>
                        <p className="mt-1 text-xl font-bold text-indigo-200 font-[var(--font-mono)] tabular-nums">
                          {styleScore}
                        </p>
                      </div>
                    </div>

                    {/* Rarity breakdown */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-300 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Sparkles className="h-3 w-3 text-amber-300" strokeWidth={1.5} />
                          Yerleştirilen Eşya ({placedCount})
                        </span>
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['common', 'rare', 'epic', 'legendary'] as const).map((r) => (
                          <div
                            key={r}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-1 text-[11px] ${RARITY_META[r].className}`}
                          >
                            <span>{RARITY_META[r].labelTr}</span>
                            <span className="font-[var(--font-mono)] font-bold">{rarities[r]}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Outfit list */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-300">Kıyafetler</p>
                      <div className="flex flex-wrap gap-1.5">
                        {outfitItems.map((item) =>
                          item ? (
                            <span
                              key={item.id}
                              className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${RARITY_META[item.rarity].className}`}
                            >
                              {item.nameTr}
                            </span>
                          ) : null,
                        )}
                      </div>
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
