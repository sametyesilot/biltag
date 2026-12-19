import { ListChecks, MessageCircle } from 'lucide-react'
import type { CameraMode } from '@/three'
import { STATUS_TR, firstName, initials, seatColor } from './seat'
import type { RoomMember } from './seat'

const VIEWS: { id: CameraMode; label: string }[] = [
  { id: '1P', label: 'Masam' },
  { id: '3P', label: 'Karakterim' },
  { id: 'room', label: 'Oda' },
]

interface Props {
  players: RoomMember[]
  mySeat: number
  selectedSeat: number | null
  mode: CameraMode
  unread: number
  chatOpen: boolean
  tasksOpen: boolean
  onSeat: (seat: number) => void
  onView: (mode: CameraMode) => void
  onToggleChat: () => void
  onToggleTasks: () => void
}

const side = (active: boolean) =>
  `relative flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium ${
    active ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`

/** The five seats of the room. Choosing a person looks at them and opens their card. */
export function RoomDock({
  players,
  mySeat,
  selectedSeat,
  mode,
  unread,
  chatOpen,
  tasksOpen,
  onSeat,
  onView,
  onToggleChat,
  onToggleTasks,
}: Props) {
  return (
    <nav
      aria-label="Oda"
      className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3"
      style={{ zIndex: 'var(--z-hud)' }}
    >
      <div className="room-surface pointer-events-auto flex max-w-full items-center gap-1 rounded-xl p-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onToggleChat}
          aria-pressed={chatOpen}
          aria-label={unread > 0 ? `Sohbet, ${unread} yeni mesaj` : 'Sohbet'}
          className={side(chatOpen)}
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
          <span className="hidden md:inline">Sohbet</span>
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-gold px-1 text-center text-xs font-bold leading-5 text-ink">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        <ul className="flex items-center gap-0.5 sm:gap-1">
          {[0, 1, 2, 3, 4].map((seat) => {
            const player = players.find((p) => p.seat === seat)
            if (!player) {
              return (
                <li key={seat} className="flex w-8 justify-center sm:w-10">
                  <span className="size-6 rounded-full border border-dashed border-white/30" />
                  <span className="sr-only">Boş yer</span>
                </li>
              )
            }
            const me = seat === mySeat
            const selected = me ? mode !== 'room' : selectedSeat === seat
            return (
              <li key={seat}>
                <button
                  type="button"
                  onClick={() => onSeat(seat)}
                  aria-pressed={selected}
                  aria-label={me ? 'Sen' : `${player.displayName}, ${STATUS_TR[player.status]}`}
                  className={`flex w-10 cursor-pointer flex-col items-center gap-0 rounded-lg py-0.5 text-[10px] transition-colors sm:w-12 ${
                    selected ? 'bg-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span
                    className="flex size-6 items-center justify-center rounded-full text-sm font-semibold text-ink"
                    style={{ backgroundColor: seatColor(seat) }}
                  >
                    {initials(player.displayName)}
                  </span>
                  <span className="max-w-full truncate px-1">{me ? 'Sen' : firstName(player.displayName)}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <div role="group" aria-label="Bakış" className="hidden rounded-lg bg-white/8 p-1 sm:flex">
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => onView(id)}
              className={`h-7 cursor-pointer rounded-md px-2.5 text-[13px] transition-colors ${
                mode === id ? 'bg-white font-semibold text-ink' : 'text-white/80 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleTasks}
          aria-pressed={tasksOpen}
          aria-label="Görevler"
          className={side(tasksOpen)}
        >
          <ListChecks className="h-4 w-4" strokeWidth={1.75} />
          <span className="hidden md:inline">Görevler</span>
        </button>
      </div>
    </nav>
  )
}
