import { useState } from 'react'
import { Paintbrush } from 'lucide-react'
import { PAINTS, RIMS, chooseCarOption, useCarStyle, type CarOption } from '@/ui/carStyle'

/** Araba mekânında boya ve jant satın alma / seçme paneli. */
export function CarGarage({ coin }: { coin: number }) {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const style = useCarStyle()

  const row = (kind: 'paint' | 'rim', list: CarOption[]) => (
    <div className="flex flex-wrap gap-2">
      {list.map((o) => {
        const owned = style.owned.includes(`${kind}:${o.id}`)
        const active = style[kind] === o.id
        return (
          <button
            key={o.id}
            type="button"
            title={o.name}
            onClick={() => setMsg(chooseCarOption(kind, o, coin) === 'ok' ? `${o.name} seçildi` : 'Coin yetmiyor')}
            className={`flex w-[4.5rem] flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] text-slate-200 ${active ? 'border-sky-400 bg-sky-500/15' : 'border-white/10 hover:border-white/30'}`}
          >
            <span className="size-7 rounded-full border border-white/30" style={{ background: o.color }} />
            <span className="leading-tight">{o.name}</span>
            <span className={owned ? 'text-emerald-300' : 'text-amber-300'}>{owned ? (active ? 'Takılı' : 'Sende') : `${o.price} coin`}</span>
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2" style={{ zIndex: 'var(--z-panel)' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="room-surface flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white"
      >
        <Paintbrush className="size-4" /> Garaj: boya ve jant
      </button>
      {open && (
        <div className="room-surface mt-2 w-[22rem] space-y-3 rounded-2xl p-3 text-white">
          <p className="text-xs font-semibold">Boya</p>
          {row('paint', PAINTS)}
          <p className="text-xs font-semibold">Jant</p>
          {row('rim', RIMS)}
          {msg && <p className="text-[11px] text-slate-300" aria-live="polite">{msg}</p>}
        </div>
      )}
    </div>
  )
}
