import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Menu, ShoppingBag, WifiOff } from 'lucide-react'
import { ICON } from './kit'

export interface RoomMenuItem {
  label: string
  icon: ReactNode
  onSelect: () => void
  /** Set for on/off entries. */
  checked?: boolean
  phoneOnly?: boolean
}

interface Props {
  areaName: string
  coin: number
  tokens: number
  tokenName: string
  streak: number
  online: boolean
  menu: RoomMenuItem[]
  onBack: () => void
  onOpenShop: () => void
}

/** Where am I, what do I have, and everything used once in a while behind one menu. */
export function RoomTopBar({ areaName, coin, tokens, tokenName, streak, online, menu, onBack, onOpenShop }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 flex items-center justify-between gap-2 p-3 sm:p-4"
      style={{ zIndex: open ? 'var(--z-modal)' : 'var(--z-hud)' }}
    >
      <button
        type="button"
        onClick={onBack}
        aria-label={`${areaName} odasından çık`}
        className="room-surface pointer-events-auto flex h-12 min-w-0 cursor-pointer items-center gap-2.5 rounded-2xl pl-3 pr-4 hover:bg-[#25262b]"
      >
        <ArrowLeft className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <h1 className="truncate text-base font-semibold">{areaName}</h1>
      </button>

      <div className="pointer-events-auto flex items-center gap-2">
        {!online && (
          <span role="status" className="room-surface flex h-12 items-center gap-2 rounded-2xl px-3 text-sm text-bad">
            <WifiOff className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Bağlantı yok</span>
          </span>
        )}
        <div className="room-surface flex items-center rounded-2xl pr-0.5">
        <button
          type="button"
          onClick={onOpenShop}
          aria-label={`Mağazayı aç. ${coin} coin, ${tokens} ${tokenName}`}
          className="group flex h-12 cursor-pointer items-center gap-3 rounded-l-2xl pl-4 pr-1"
        >
          <span className="text-base font-semibold tabular-nums text-gold">
            {coin}
            <span className="ml-1 text-sm font-normal text-white/70">coin</span>
          </span>
          <span className="hidden text-base font-semibold tabular-nums lg:inline">
            {tokens}
            <span className="ml-1 text-sm font-normal text-white/70">{tokenName}</span>
          </span>
          <span className="flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-ink transition-colors group-hover:bg-white/85">
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Mağaza</span>
          </span>
        </button>

        <div ref={ref} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menü"
            className={ICON}
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
          {open && (
            <div className="room-surface absolute -right-0.5 top-14 w-64 rounded-2xl p-1.5">
              <p className="px-3 pb-2 pt-1.5 text-sm text-white/65">
                {streak > 0 ? `${streak} gündür her gün çalışıyorsun` : 'Bugün bir görev çöz, serin başlasın'}
              </p>
              {menu.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={item.checked}
                  onClick={() => {
                    item.onSelect()
                    if (item.checked === undefined) setOpen(false)
                  }}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-start text-sm hover:bg-white/10 ${item.phoneOnly ? 'sm:hidden' : ''}`}
                >
                  {item.icon}
                  <span className="flex-1">{item.label}</span>
                  {item.checked !== undefined && (
                    <span className={item.checked ? 'font-semibold text-good' : 'text-white/60'}>
                      {item.checked ? 'Açık' : 'Kapalı'}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        </div>
      </div>
    </header>
  )
}
