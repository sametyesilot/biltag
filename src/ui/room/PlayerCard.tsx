import { useState } from 'react'
import { Ban, Heart, Lightbulb, Scale, Swords, X } from 'lucide-react'
import { STATUS_TR, initials, seatColor } from './seat'
import type { RoomMember } from './seat'

const EMOJIS = ['👏', '🔥', '⭐', '💪', '🎉'] as const

interface Props {
  player: RoomMember
  likes: number
  liked: boolean
  blocked: boolean
  /** Why a duel is not possible now; undefined when it is. */
  duelBlockedBy?: string
  canHint: boolean
  onDuel?: () => void
  onCompare: () => void
  onLike: () => void
  onReact: (emoji: string) => void
  onBlock?: () => void
  onHint: (text: string) => Promise<boolean>
  onClose: () => void
}

export function PlayerCard(props: Props) {
  const { player, likes, liked, blocked, duelBlockedBy, canHint } = props
  const [hint, setHint] = useState('')

  return (
    <section
      aria-label={player.displayName}
      className="room-surface pointer-events-auto w-full max-w-[25rem] rounded-[1.25rem] p-4"
    >
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold text-[#1d1730]"
          style={{ backgroundColor: seatColor(player.seat) }}
        >
          {initials(player.displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold leading-tight tracking-tight">{player.displayName}</h2>
          <p className="text-sm text-white/70">
            {STATUS_TR[player.status]}, {player.power} güç
          </p>
        </div>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Kartı kapat"
          className="-mr-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>

      {props.onDuel && (
        <>
          <button
            type="button"
            disabled={Boolean(duelBlockedBy)}
            onClick={props.onDuel}
            className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white font-semibold text-[#1d1730] hover:bg-white/85 disabled:cursor-default disabled:opacity-45"
          >
            <Swords className="h-5 w-5" strokeWidth={1.75} />
            Düelloya çağır
          </button>
          {duelBlockedBy && <p className="mt-2 text-sm text-white/70">{duelBlockedBy}</p>}
        </>
      )}

      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={props.onCompare}
          className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-medium hover:bg-white/20"
        >
          <Scale className="h-4 w-4" strokeWidth={1.75} />
          Odaları kıyasla
        </button>
        <button
          type="button"
          onClick={props.onLike}
          aria-pressed={liked}
          className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-medium tabular-nums hover:bg-white/20"
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-[#ff9bb0] text-[#ff9bb0]' : ''}`} strokeWidth={1.75} />
          {liked ? 'Beğendin' : 'Odasını beğen'}
          {likes > 0 && <span className="text-white/70">{likes}</span>}
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => props.onReact(emoji)}
              aria-label={`${emoji} gönder`}
              className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-xl text-xl hover:bg-white/10 active:scale-110"
            >
              {emoji}
            </button>
          ))}
        </div>
        {props.onBlock && (
          <button
            type="button"
            onClick={props.onBlock}
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Ban className="h-4 w-4" strokeWidth={1.75} />
            {blocked ? 'Engeli kaldır' : 'Engelle'}
          </button>
        )}
      </div>

      {canHint && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void props.onHint(hint).then((ok) => ok && setHint(''))
          }}
        >
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-black/25 px-3">
            <Lightbulb className="h-4 w-4 shrink-0 text-[#ffd479]" strokeWidth={1.75} />
            <input
              value={hint}
              maxLength={200}
              onChange={(e) => setHint(e.target.value)}
              aria-label="İpucu"
              placeholder="İpucu yaz, 2 coin kazan"
              className="w-full bg-transparent text-sm placeholder:text-white/60 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={!hint.trim()}
            className="h-11 cursor-pointer rounded-xl bg-white/15 px-3 text-sm font-semibold hover:bg-white/25 disabled:opacity-45"
          >
            Gönder
          </button>
        </form>
      )}
    </section>
  )
}
