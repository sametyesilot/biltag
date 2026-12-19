import type { AreaDef, RoomPlayer } from '@/types'
import { RARITY_META } from '@/styles/tailwind-theme'
import { computeWardrobeStyleScore } from '../appStore'
import { getWardrobeItems } from '../contentLoader'
import { Panel } from './kit'
import { firstName } from './seat'

const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const

interface Props {
  areaDef: AreaDef
  selfPlayer: RoomPlayer
  neighbor: RoomPlayer
  onClose: () => void
}

export function ComparePanel({ areaDef, selfPlayer, neighbor, onClose }: Props) {
  const items = new Map(areaDef.items.map((item) => [item.id, item]))
  const wardrobe = new Map(getWardrobeItems().map((item) => [item.id, item]))
  const countOf = (player: RoomPlayer, rarity: (typeof RARITIES)[number]) =>
    Object.values(player.placed).filter((id) => items.get(id)?.rarity === rarity).length
  const outfitOf = (player: RoomPlayer) =>
    [player.avatar.hair, ...player.avatar.outfitIds]
      .flatMap((id) => wardrobe.get(id)?.nameTr ?? [])
      .join(', ') || 'Henüz yok'

  const other = firstName(neighbor.displayName)
  const diff = selfPlayer.power - neighbor.power
  const rows: { label: string; color?: string; mine: number; theirs: number }[] = [
    { label: 'Güç', mine: selfPlayer.power, theirs: neighbor.power },
    { label: 'Stil puanı', mine: computeWardrobeStyleScore(selfPlayer.avatar), theirs: computeWardrobeStyleScore(neighbor.avatar) },
    { label: 'Odadaki eşya', mine: Object.keys(selfPlayer.placed).length, theirs: Object.keys(neighbor.placed).length },
    ...RARITIES.map((rarity) => ({
      label: RARITY_META[rarity].labelTr,
      color: RARITY_META[rarity].color,
      mine: countOf(selfPlayer, rarity),
      theirs: countOf(neighbor, rarity),
    })),
  ]
  const number = (value: number, rival: number) => (
    <td className={`py-2.5 text-right text-base tabular-nums ${value > rival ? 'font-semibold text-white' : 'text-white/65'}`}>
      {value}
    </td>
  )

  return (
    <Panel title="Odaları kıyasla" subtitle={areaDef.name} closeLabel="Kıyaslamayı kapat" onClose={onClose}>
      <p className="text-base font-medium">
        {diff > 0
          ? `${diff} güç öndesin.`
          : diff < 0
            ? `${other} ${-diff} güç önde. Yeni eşyayla yakalayabilirsin.`
            : 'Gücünüz eşit.'}
      </p>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-white/65">
            <th scope="col"><span className="sr-only">Özellik</span></th>
            <th scope="col" className="w-20 py-2 text-right font-medium">Sen</th>
            <th scope="col" className="w-24 max-w-24 truncate py-2 pl-2 text-right font-medium">{other}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10 border-t border-white/10">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="py-2.5 text-left font-normal">
                {row.color && (
                  <span aria-hidden className="mr-2 inline-block size-2 rounded-full" style={{ backgroundColor: row.color }} />
                )}
                {row.label}
              </th>
              {number(row.mine, row.theirs)}
              {number(row.theirs, row.mine)}
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-4 space-y-3 text-sm">
        {[['Senin kıyafetin', selfPlayer], [`${other}, kıyafeti`, neighbor]].map(([label, player]) => (
          <div key={label as string}>
            <dt className="text-white/65">{label as string}</dt>
            <dd className="mt-0.5">{outfitOf(player as RoomPlayer)}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
